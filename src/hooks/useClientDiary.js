import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { loadClientDiary } from '../lib/diaryApi.js'
import { subscribeDiary } from '../lib/realtime.js'

const initial = { entries: [], gratitudes: [] }

function reducer(state, a) {
  switch (a.type) {
    case 'set':
      return a.data
    case 'upsert_entry': {
      const old = state.entries.find((e) => e.id === a.item.id)
      if (old && old.updatedAt > a.item.updatedAt) return state // пришло более старое
      return { ...state, entries: [...state.entries.filter((e) => e.id !== a.item.id), a.item] }
    }
    case 'remove_entry':
      return state.entries.some((e) => e.id === a.id) ? { ...state, entries: state.entries.filter((e) => e.id !== a.id) } : state
    case 'upsert_gratitude':
      return state.gratitudes.some((g) => g.id === a.item.id)
        ? state
        : { ...state, gratitudes: [...state.gratitudes, a.item] }
    case 'remove_gratitude':
      return state.gratitudes.some((g) => g.id === a.id)
        ? { ...state, gratitudes: state.gratitudes.filter((g) => g.id !== a.id) }
        : state
    default:
      return state
  }
}

// Психолог: дневник клиента только для чтения с обновлением по Realtime.
// Порядок: подписка, при каждом «подключено» снимок с сервера (покрывает пропущенное при обрыве), события применяются по id.
// sync: 'connecting' | 'live' | 'offline'.
export function useClientDiary(clientId) {
  const [state, dispatch] = useReducer(reducer, initial)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [sync, setSync] = useState('connecting')
  const alive = useRef(true)

  const snapshot = useCallback(async () => {
    try {
      const data = await loadClientDiary(clientId)
      if (!alive.current) return
      dispatch({ type: 'set', data })
      setLoadError(false)
    } catch {
      if (alive.current) setLoadError(true)
    } finally {
      if (alive.current) setLoading(false)
    }
  }, [clientId])

  useEffect(() => {
    alive.current = true
    setLoading(true)
    dispatch({ type: 'set', data: initial })
    const unsubscribe = subscribeDiary(
      (ev) => {
        if (ev.type === 'remove') dispatch({ type: `remove_${ev.kind}`, id: ev.id })
        else if (ev.userId === clientId) dispatch({ type: `upsert_${ev.kind}`, item: ev.item })
      },
      (status) => {
        if (!alive.current) return
        setSync(status)
        if (status === 'live') snapshot()
      },
    )
    const onVisible = () => document.visibilityState === 'visible' && snapshot()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive.current = false
      document.removeEventListener('visibilitychange', onVisible)
      unsubscribe()
    }
  }, [clientId, snapshot])

  return { entries: state.entries, gratitudes: state.gratitudes, loading, loadError, sync, retry: snapshot }
}
