import { nowTime } from './dates.js'

// 7 текстовых полей (время — отдельно, оно проставляется само)
export const TEXT_FIELDS = [
  { key: 'situation', label: 'Ситуация' },
  { key: 'thoughts', label: 'Мысли' },
  { key: 'feelings', label: 'Чувства' },
  { key: 'bodySensations', label: 'Ощущения в теле' },
  { key: 'urge', label: 'Побуждение' },
  { key: 'actions', label: 'Действия' },
  { key: 'notes', label: 'Заметки' },
]

export const STATUS_LABEL = {
  empty: 'пустой',
  progress: 'в процессе',
  done: 'заполнен',
}

export function makeId(prefix) {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${prefix}_${rand}`
}

// Идентификатор для сервера (uuid), создаётся в браузере: повторная отправка не создаёт дубль.
export function uuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 3) | 8).toString(16)
  })
}

export function createEntry(userId, date, overrides = {}) {
  const now = new Date().toISOString()
  return {
    id: makeId('e'),
    userId,
    date,
    time: nowTime(),
    situation: '',
    thoughts: '',
    feelings: '',
    bodySensations: '',
    urge: '',
    actions: '',
    notes: '',
    statusOverride: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

export function createGratitude(userId, date, text, overrides = {}) {
  return {
    id: makeId('g'),
    userId,
    date,
    text,
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

// Статус не хранится, а вычисляется по полям и ручной отметке.
// statusOverride: null (считать автоматически) | 'done' (отмечена заполненной) | 'not_done' (отмечена незаполненной).
// Старое поле markedDone: true из ранних записей читаем как 'done'.
export function getStatus(entry) {
  const override = entry.statusOverride ?? (entry.markedDone ? 'done' : null)
  if (override === 'done') return 'done'
  const filled = TEXT_FIELDS.filter((f) => entry[f.key].trim() !== '').length
  if (filled === 0) return 'empty'
  if (override === 'not_done') return 'progress'
  if (filled === TEXT_FIELDS.length) return 'done'
  return 'progress'
}

export function compareEntries(a, b) {
  if (a.time !== b.time) return a.time < b.time ? -1 : 1
  return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0
}
