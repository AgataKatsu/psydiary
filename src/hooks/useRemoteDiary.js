import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { createEntry, createGratitude, uuid } from '../lib/entries.js'
import { buildDemoData } from '../lib/demoData.js'
import { todayISO } from '../lib/dates.js'
import { clearOutbox, emptyData, loadOutbox, saveOutbox } from '../lib/storage.js'
import { loadDiary, sendBatch, sendBatchKeepalive } from '../lib/diaryApi.js'
import { reducer } from './useLocalDiary.js'

const SAVE_DELAY_MS = 500

// Что ждёт отправки: id изменённых строк и id удалённых. Сами строки берём из свежего состояния при отправке.
const emptyQueue = () => ({ entries: new Set(), gratitudes: new Set(), delEntries: new Set(), delGratitudes: new Set() })
const isEmptyQueue = (q) => !q.entries.size && !q.gratitudes.size && !q.delEntries.size && !q.delGratitudes.size

// Режим Supabase: дневник клиента в базе, по строкам. Контракт для интерфейса тот же, что у режима mock.
export function useRemoteDiary(userId) {
  const [state, dispatch] = useReducer(reducer, null, emptyData)
  const [loadState, setLoadState] = useState('loading') // 'loading' | 'ready' | 'error'
  const [reloadKey, setReloadKey] = useState(0)
  const [saveStatus, setSaveStatus] = useState('saved') // 'saved' | 'saving' | 'error'

  const latest = useRef(state)
  const queue = useRef(emptyQueue())
  const sending = useRef(null) // очередь, которая сейчас в пути
  const inFlight = useRef(null)
  const timer = useRef(null)
  const urgent = useRef(false)
  const ready = useRef(false)
  const flushRef = useRef(null)

  const schedule = useCallback((delay) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => flushRef.current(), delay)
  }, [])

  // Пачка для отправки из очередей (и того, что уже в пути), строки берём из свежего состояния.
  const peekBatch = useCallback(() => {
    const parts = [queue.current, sending.current].filter(Boolean)
    const union = (key) => new Set(parts.flatMap((q) => [...q[key]]))
    const entryIds = union('entries')
    const gratitudeIds = union('gratitudes')
    const st = latest.current
    return {
      upserts: {
        entries: st.entries.filter((e) => entryIds.has(e.id)),
        gratitudes: st.gratitudes.filter((g) => gratitudeIds.has(g.id)),
      },
      deletes: { entries: [...union('delEntries')], gratitudes: [...union('delGratitudes')] },
    }
  }, [])

  const flush = useCallback(() => {
    if (inFlight.current) return inFlight.current
    clearTimeout(timer.current)
    urgent.current = false
    if (!ready.current || isEmptyQueue(queue.current)) return Promise.resolve(true)
    const taken = queue.current
    const batch = peekBatch()
    queue.current = emptyQueue()
    sending.current = taken
    const run = (async () => {
      const ok = await sendBatch(batch)
      inFlight.current = null
      sending.current = null
      if (!ok) {
        // вернуть в очередь то, что не ушло (плюс то, что набрали за это время)
        const q = queue.current
        taken.entries.forEach((id) => q.entries.add(id))
        taken.gratitudes.forEach((id) => q.gratitudes.add(id))
        taken.delEntries.forEach((id) => q.delEntries.add(id))
        taken.delGratitudes.forEach((id) => q.delGratitudes.add(id))
        setSaveStatus('error')
        return false
      }
      if (isEmptyQueue(queue.current)) {
        clearOutbox(userId)
        setSaveStatus('saved')
      } else {
        setSaveStatus('saving')
        schedule(0)
      }
      return true
    })()
    inFlight.current = run
    return run
  }, [userId, peekBatch, schedule])
  flushRef.current = flush

  // Дождаться отправки (выход из аккаунта). Возвращает true, если всё сохранено.
  const flushNow = useCallback(async () => {
    for (let i = 0; i < 3; i++) {
      if (inFlight.current) await inFlight.current
      if (isEmptyQueue(queue.current)) return true
      if (!(await flush())) return false
    }
    return isEmptyQueue(queue.current)
  }, [flush])

  const retrySave = useCallback(() => {
    setSaveStatus('saving')
    flush()
  }, [flush])

  // Закрытие или сворачивание вкладки и выход: очередь сразу в localStorage (гарантия) и запрос с keepalive (быстрый путь).
  // При следующем входе очередь сверяется с сервером и не затирает более свежие данные.
  const persist = useCallback(() => {
    if (!ready.current) return
    if (isEmptyQueue(queue.current) && !sending.current) return
    const batch = peekBatch()
    saveOutbox(userId, batch)
    sendBatchKeepalive(batch)
  }, [userId, peekBatch])

  useEffect(() => {
    const onHide = () => persist()
    const onVisibility = () => document.visibilityState === 'hidden' && persist()
    const onOnline = () => flushRef.current()
    window.addEventListener('pagehide', onHide)
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [persist])
  useEffect(() => persist, [persist]) // размонтирование дневника

  // Состояние изменилось: если есть что отправлять, ставим таймер.
  useEffect(() => {
    latest.current = state
    if (!ready.current || isEmptyQueue(queue.current)) return
    setSaveStatus('saving')
    schedule(urgent.current ? 0 : SAVE_DELAY_MS)
  }, [state, schedule])

  // Загрузка с сервера и сверка с очередью, оставшейся от прошлого закрытия.
  useEffect(() => {
    let cancelled = false
    ready.current = false
    setLoadState('loading')
    loadDiary()
      .then((data) => {
        if (cancelled) return
        const merged = applyOutbox(data, loadOutbox(userId), userId, queue.current)
        if (isEmptyQueue(queue.current)) clearOutbox(userId) // сверять больше нечего
        latest.current = merged
        ready.current = true
        dispatch({ type: 'set_data', data: merged })
        setLoadState('ready')
      })
      .catch(() => !cancelled && setLoadState('error'))
    return () => {
      cancelled = true
    }
  }, [userId, reloadKey])

  const actions = useMemo(() => {
    const q = () => queue.current
    return {
      addEntry: (date) => {
        const entry = createEntry(userId, date, { id: uuid() })
        q().entries.add(entry.id)
        dispatch({ type: 'add_entry', entry })
        return entry.id
      },
      updateEntry: (id, patch) => {
        q().entries.add(id)
        dispatch({ type: 'update_entry', id, patch })
      },
      deleteEntry: (id) => {
        q().entries.delete(id)
        q().delEntries.add(id)
        urgent.current = true
        dispatch({ type: 'delete_entry', id })
      },
      addGratitude: (date, text) => {
        const gratitude = createGratitude(userId, date, text, { id: uuid() })
        q().gratitudes.add(gratitude.id)
        urgent.current = true
        dispatch({ type: 'add_gratitude', gratitude })
      },
      deleteGratitude: (id) => {
        q().gratitudes.delete(id)
        q().delGratitudes.add(id)
        urgent.current = true
        dispatch({ type: 'delete_gratitude', id })
      },
      loadDemo: () => {
        const demo = buildDemoData(userId, todayISO())
        const data = {
          entries: demo.entries.map((e) => ({ ...e, id: uuid() })),
          gratitudes: demo.gratitudes.map((g) => ({ ...g, id: uuid() })),
        }
        data.entries.forEach((e) => q().entries.add(e.id))
        data.gratitudes.forEach((g) => q().gratitudes.add(g.id))
        urgent.current = true
        dispatch({ type: 'load_demo', data })
      },
      clearAll: () => {
        const st = latest.current
        const cur = q()
        st.entries.forEach((e) => cur.delEntries.add(e.id))
        st.gratitudes.forEach((g) => cur.delGratitudes.add(g.id))
        cur.entries.clear()
        cur.gratitudes.clear()
        urgent.current = true
        dispatch({ type: 'clear_all' })
      },
    }
  }, [userId])

  return {
    entries: state.entries,
    gratitudes: state.gratitudes,
    saveStatus,
    storageOk: true,
    retrySave,
    loading: loadState === 'loading',
    loadError: loadState === 'error',
    retryLoad: () => setReloadKey((k) => k + 1),
    flushNow,
    ...actions,
  }
}

// Очередь прошлого закрытия: запись возвращается в дневник и в очередь, только если она новее серверной
// (время правки в браузере против времени записи на сервере). Так отправленное keepalive и чужие более свежие правки не затираются.
function applyOutbox(data, outbox, userId, q) {
  if (!outbox) return data
  let entries = data.entries
  let gratitudes = data.gratitudes
  const serverEntry = new Map(entries.map((e) => [e.id, e]))
  const serverGratitude = new Set(gratitudes.map((g) => g.id))
  for (const row of outbox.upserts?.entries ?? []) {
    if (row.userId !== userId) continue
    const srv = serverEntry.get(row.id)
    if (!srv || row.updatedAt > srv.updatedAt) {
      entries = entries.filter((e) => e.id !== row.id).concat(row)
      q.entries.add(row.id)
    }
  }
  for (const row of outbox.upserts?.gratitudes ?? []) {
    if (row.userId !== userId || serverGratitude.has(row.id)) continue
    gratitudes = [...gratitudes, row]
    q.gratitudes.add(row.id)
  }
  for (const id of outbox.deletes?.entries ?? []) {
    if (!serverEntry.has(id)) continue
    entries = entries.filter((e) => e.id !== id)
    q.entries.delete(id)
    q.delEntries.add(id)
  }
  for (const id of outbox.deletes?.gratitudes ?? []) {
    if (!serverGratitude.has(id)) continue
    gratitudes = gratitudes.filter((g) => g.id !== id)
    q.gratitudes.delete(id)
    q.delGratitudes.add(id)
  }
  return { version: 1, entries, gratitudes }
}
