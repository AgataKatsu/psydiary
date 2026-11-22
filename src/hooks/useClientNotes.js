import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { loadTherapistNotes, saveNote, saveNoteKeepalive } from '../lib/notesApi.js'
import { subscribeNotes } from '../lib/realtime.js'

const SAVE_DELAY_MS = 500

// Ключ поля: запись + видимость (два поля на запись).
export const noteKey = (entryId, visible) => `${entryId}:${visible ? 'open' : 'private'}`

function reducer(state, a) {
  switch (a.type) {
    case 'set':
      return Object.fromEntries(a.notes.map((n) => [noteKey(n.entryId, n.visibleToClient), n]))
    case 'upsert': {
      const key = noteKey(a.note.entryId, a.note.visibleToClient)
      const old = state[key]
      if (old && old.updatedAt > a.note.updatedAt) return state // пришло более старое
      return { ...state, [key]: a.note }
    }
    case 'remove': {
      const key = Object.keys(state).find((k) => state[k].id === a.id)
      if (!key) return state
      const { [key]: _gone, ...rest } = state
      return rest
    }
    default:
      return state
  }
}

// Психолог: свои заметки к записям клиента (два поля на запись), сохранение сами, обновление по Realtime.
// Текст, который психолог набирает, держим в drafts: пока он не сохранён, эхо с сервера его не затирает.
// status по ключу: 'saved' | 'saving' | 'error' | 'denied' (доступ закрыт). sync: 'connecting' | 'live' | 'offline'.
export function useClientNotes(clientId) {
  const [notes, dispatch] = useReducer(reducer, {})
  const [drafts, setDrafts] = useState({})
  const [status, setStatus] = useState({})
  const [loadError, setLoadError] = useState(false)
  const [sync, setSync] = useState('connecting')
  const alive = useRef(true)
  const notesRef = useRef(notes)
  notesRef.current = notes
  const pending = useRef(new Map()) // key -> { entryId, visible, text }: набрано, но не ушло
  const timers = useRef(new Map())
  const inFlight = useRef(new Map()) // key -> Promise

  const setKeyStatus = useCallback((key, value) => alive.current && setStatus((s) => ({ ...s, [key]: value })), [])

  const run = useCallback(
    (key) => {
      if (inFlight.current.has(key)) return inFlight.current.get(key)
      clearTimeout(timers.current.get(key))
      const item = pending.current.get(key)
      if (!item) return Promise.resolve()
      pending.current.delete(key)
      const p = (async () => {
        const res = await saveNote({ ...item, knownId: notesRef.current[key]?.id })
        inFlight.current.delete(key)
        if (res.note) {
          if (alive.current) dispatch({ type: 'upsert', note: res.note })
          if (pending.current.has(key)) return run(key) // за это время набрали ещё
          if (alive.current) setDrafts((d) => (d[key] === item.text ? Object.fromEntries(Object.entries(d).filter(([k]) => k !== key)) : d))
          setKeyStatus(key, 'saved')
        } else {
          if (!pending.current.has(key)) pending.current.set(key, item) // вернуть, чтобы «Повторить» и закрытие вкладки его отправили
          setKeyStatus(key, res.error === 'access' ? 'denied' : 'error')
        }
      })()
      inFlight.current.set(key, p)
      return p
    },
    [setKeyStatus],
  )

  const setText = useCallback(
    (entryId, visible, text) => {
      const key = noteKey(entryId, visible)
      setDrafts((d) => ({ ...d, [key]: text }))
      pending.current.set(key, { entryId, visible, text })
      setKeyStatus(key, 'saving')
      clearTimeout(timers.current.get(key))
      timers.current.set(key, setTimeout(() => run(key), SAVE_DELAY_MS))
    },
    [run, setKeyStatus],
  )

  // Отправить всё несохранённое сейчас (уход из поля, сворачивание записи, возврат к списку).
  const flush = useCallback(() => Promise.all([...pending.current.keys()].map((k) => run(k))), [run])

  // Закрытие или сворачивание вкладки и размонтирование: быстрый путь keepalive для того, что не ушло.
  const persist = useCallback(() => {
    for (const [key, item] of pending.current) {
      clearTimeout(timers.current.get(key))
      saveNoteKeepalive({ ...item, knownId: notesRef.current[key]?.id })
    }
  }, [])

  const snapshot = useCallback(async () => {
    try {
      const list = await loadTherapistNotes(clientId)
      if (!alive.current) return
      dispatch({ type: 'set', notes: list })
      setLoadError(false)
    } catch {
      if (alive.current) setLoadError(true)
    }
  }, [clientId])

  useEffect(() => {
    alive.current = true
    const unsubscribe = subscribeNotes(
      (ev) => {
        if (ev.type === 'remove') dispatch({ type: 'remove', id: ev.id })
        else if (ev.note.clientId === clientId) dispatch({ type: 'upsert', note: ev.note })
      },
      (s) => {
        if (!alive.current) return
        setSync(s)
        if (s === 'live') snapshot()
      },
    )
    snapshot()
    const onHide = () => persist()
    const onVisibility = () => (document.visibilityState === 'hidden' ? persist() : snapshot())
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      persist()
      alive.current = false
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onVisibility)
      unsubscribe()
    }
  }, [clientId, snapshot, persist])

  // Текст поля: черновик (набрано, не сохранено) или то, что на сервере.
  const textOf = useCallback((entryId, visible) => {
    const key = noteKey(entryId, visible)
    return drafts[key] ?? notes[key]?.text ?? ''
  }, [drafts, notes])
  const statusOf = useCallback((entryId, visible) => status[noteKey(entryId, visible)] ?? 'saved', [status])
  const hasProblem = Object.values(status).some((v) => v === 'error' || v === 'denied')

  return { textOf, statusOf, setText, flush, retry: flush, loadError, sync, hasProblem, retryLoad: snapshot }
}
