import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { createEntry, createGratitude } from '../lib/entries.js'
import { buildDemoData } from '../lib/demoData.js'
import { todayISO } from '../lib/dates.js'
import { emptyData, isStorageAvailable, loadData, saveData } from '../lib/storage.js'

const SAVE_DELAY_MS = 500

export function reducer(state, action) {
  if (action.type === 'set_data') return action.data
  switch (action.type) {
    case 'add_entry':
      return { ...state, entries: [...state.entries, action.entry] }
    case 'update_entry':
      return {
        ...state,
        entries: state.entries.map((e) =>
          e.id === action.id ? { ...e, ...action.patch, updatedAt: new Date().toISOString() } : e,
        ),
      }
    case 'delete_entry':
      return { ...state, entries: state.entries.filter((e) => e.id !== action.id) }
    case 'add_gratitude':
      return { ...state, gratitudes: [...state.gratitudes, action.gratitude] }
    case 'delete_gratitude':
      return { ...state, gratitudes: state.gratitudes.filter((g) => g.id !== action.id) }
    case 'load_demo':
      return { ...state, entries: [...state.entries, ...action.data.entries], gratitudes: [...state.gratitudes, ...action.data.gratitudes] }
    case 'clear_all':
      return emptyData()
    default:
      return state
  }
}

// Режим mock: дневник в localStorage (документом).
export function useLocalDiary(userId) {
  const [storageOk] = useState(isStorageAvailable)
  const [state, dispatch] = useReducer(reducer, userId, loadData)
  const [saveStatus, setSaveStatus] = useState('saved') // 'saved' | 'saving' | 'error'

  const latest = useRef(state)
  const dirty = useRef(false)
  const firstRun = useRef(true)

  // При сбое запись остаётся «несохранённой»: её повторит следующее изменение, закрытие вкладки или кнопка «Повторить».
  const flush = useCallback(() => {
    if (!dirty.current) return
    const ok = saveData(userId, latest.current)
    dirty.current = !ok
    setSaveStatus(ok ? 'saved' : 'error')
  }, [userId])

  const retrySave = useCallback(() => {
    dirty.current = true
    flush()
  }, [flush])

  // Автосохранение: через 500 мс после последнего изменения.
  useEffect(() => {
    latest.current = state
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    dirty.current = true
    setSaveStatus('saving')
    const timer = setTimeout(flush, SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [state, flush])

  // Сохраняем сразу, если вкладку закрывают или сворачивают.
  useEffect(() => {
    const onHide = () => flush()
    const onVisibility = () => document.visibilityState === 'hidden' && flush()
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [flush])

  // Выход или смена пользователя размонтирует дневник: несохранённое пишем сразу, не ждём таймер.
  useEffect(() => flush, [flush])

  const actions = useMemo(
    () => ({
      addEntry: (date) => {
        const entry = createEntry(userId, date)
        dispatch({ type: 'add_entry', entry })
        return entry.id
      },
      updateEntry: (id, patch) => dispatch({ type: 'update_entry', id, patch }),
      deleteEntry: (id) => dispatch({ type: 'delete_entry', id }),
      addGratitude: (date, text) => dispatch({ type: 'add_gratitude', gratitude: createGratitude(userId, date, text) }),
      deleteGratitude: (id) => dispatch({ type: 'delete_gratitude', id }),
      loadDemo: () => dispatch({ type: 'load_demo', data: buildDemoData(userId, todayISO()) }),
      clearAll: () => dispatch({ type: 'clear_all' }),
    }),
    [userId],
  )

  return {
    entries: state.entries,
    gratitudes: state.gratitudes,
    saveStatus,
    storageOk,
    retrySave,
    loading: false,
    loadError: false,
    retryLoad: () => {},
    flushNow: async () => flush(),
    ...actions,
  }
}
