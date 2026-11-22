import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { isSupabaseConfigured } from '../lib/supabase.js'
import { loadMyNotes } from '../lib/notesApi.js'
import { subscribeNotes } from '../lib/realtime.js'

function reducer(state, a) {
  switch (a.type) {
    case 'set':
      return a.notes
    case 'upsert': {
      const old = state.find((n) => n.id === a.note.id)
      if (old && old.updatedAt > a.note.updatedAt) return state
      return [...state.filter((n) => n.id !== a.note.id), a.note]
    }
    case 'remove':
      return state.some((n) => n.id === a.id) ? state.filter((n) => n.id !== a.id) : state
    default:
      return state
  }
}

// Клиент: открытые заметки психолога к своим записям, только чтение, обновление по Realtime.
// Скрытые заметки сюда не приходят (RLS), фильтр visibleToClient в обработчике только страховка.
// notesFor(entryId) -> массив непустых текстов. Только режим Supabase (в mock пусто).
export function useMyNotes() {
  const [notes, dispatch] = useReducer(reducer, [])
  const [, setSync] = useState('connecting')
  const alive = useRef(true)

  const snapshot = useCallback(async () => {
    try {
      const list = await loadMyNotes()
      if (alive.current) dispatch({ type: 'set', notes: list })
    } catch {
      /* заметки не критичны для дневника: повтор при следующем «подключено» или возврате на вкладку */
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    alive.current = true
    const unsubscribe = subscribeNotes(
      (ev) => {
        if (ev.type === 'remove') dispatch({ type: 'remove', id: ev.id })
        else if (ev.note.visibleToClient) dispatch({ type: 'upsert', note: ev.note })
      },
      (s) => {
        if (!alive.current) return
        setSync(s)
        if (s === 'live') snapshot()
      },
    )
    snapshot()
    const onVisible = () => document.visibilityState === 'visible' && snapshot()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive.current = false
      document.removeEventListener('visibilitychange', onVisible)
      unsubscribe()
    }
  }, [snapshot])

  const byEntry = useMemo(() => {
    const map = new Map()
    for (const n of [...notes].sort((a, b) => (a.updatedAt < b.updatedAt ? -1 : 1))) {
      if (!n.text.trim()) continue
      map.set(n.entryId, [...(map.get(n.entryId) ?? []), n.text])
    }
    return map
  }, [notes])

  // notes: открытые заметки списком (для экспорта в файл).
  return { notesFor: (entryId) => byEntry.get(entryId) ?? [], notes }
}
