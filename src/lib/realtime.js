// Realtime Supabase: подписки только здесь. События уважают RLS (кроме удаления: оно приходит всем подписчикам таблицы и несёт только id).
import { supabase } from './supabase.js'
import { entryFromRow, gratitudeFromRow } from './diaryApi.js'
import { noteFromRow } from './notesApi.js'

let channelCounter = 0
const channelName = (base) => `${base}-${++channelCounter}`

// Любое изменение в shares (код введён, доступ отозван). onChange(payload), onStatus('live'|'connecting'|'offline').
export function subscribeShares(onChange, onStatus) {
  const channel = supabase
    .channel(channelName('shares'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'shares' }, onChange)
    .subscribe((status) => onStatus?.(toStatus(status)))
  return () => supabase.removeChannel(channel)
}

// Записи и благодарности без фильтра по клиенту: фильтр не работает для удаления, чужое отбрасывает вызывающий.
// onEvent({ kind: 'entry'|'gratitude', type: 'upsert'|'remove', item?, id?, userId? }).
export function subscribeDiary(onEvent, onStatus) {
  const handle = (kind, fromRow) => (payload) => {
    if (payload.eventType === 'DELETE') {
      onEvent({ kind, type: 'remove', id: payload.old?.id })
    } else {
      const item = fromRow(payload.new)
      onEvent({ kind, type: 'upsert', item, userId: item.userId })
    }
  }
  const channel = supabase
    .channel(channelName('diary'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'entries' }, handle('entry', entryFromRow))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'gratitudes' }, handle('gratitude', gratitudeFromRow))
    .subscribe((status) => onStatus?.(toStatus(status)))
  return () => supabase.removeChannel(channel)
}

// Заметки психолога без фильтра: удаление не фильтруется и несёт только id. RLS не присылает клиенту скрытые заметки.
// onEvent({ type: 'upsert', note } | { type: 'remove', id }).
export function subscribeNotes(onEvent, onStatus) {
  const channel = supabase
    .channel(channelName('notes'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'therapist_notes' }, (payload) => {
      if (payload.eventType === 'DELETE') onEvent({ type: 'remove', id: payload.old?.id })
      else onEvent({ type: 'upsert', note: noteFromRow(payload.new) })
    })
    .subscribe((status) => onStatus?.(toStatus(status)))
  return () => supabase.removeChannel(channel)
}

function toStatus(status) {
  if (status === 'SUBSCRIBED') return 'live'
  if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') return 'offline'
  return 'connecting'
}
