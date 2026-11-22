// Экспорт дневника клиента в файл JSON (резервная копия). Данные берутся из памяти приложения (хуков),
// новых запросов к серверу нет; в файл попадают и ещё не отправленные правки.
// В файле нет userId и email. Скрытые заметки психолога сюда попасть не могут: клиент их не получает.
import { compareEntries } from './entries.js'
import { todayISO } from './dates.js'

export const EXPORT_FORMAT_VERSION = 1

// notes: [{ entryId, text, updatedAt }] — открытые заметки психолога (в mock пусто).
export function buildExport({ entries, gratitudes, notes = [], source }) {
  const byDateTime = (a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : compareEntries(a, b))
  return {
    app: 'psy-diary',
    formatVersion: EXPORT_FORMAT_VERSION,
    source,
    exportedAt: new Date().toISOString(),
    entries: [...entries].sort(byDateTime).map((e) => ({
      id: e.id,
      date: e.date,
      time: e.time,
      situation: e.situation,
      thoughts: e.thoughts,
      feelings: e.feelings,
      bodySensations: e.bodySensations,
      urge: e.urge,
      actions: e.actions,
      notes: e.notes,
      statusOverride: e.statusOverride ?? (e.markedDone ? 'done' : null),
      createdAt: e.createdAt,
      updatedAt: e.updatedAt,
    })),
    gratitudes: [...gratitudes]
      .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.createdAt < b.createdAt ? -1 : 1))
      .map((g) => ({ id: g.id, date: g.date, text: g.text, createdAt: g.createdAt })),
    therapistNotes: notes
      .filter((n) => n.text.trim() !== '')
      .map((n) => ({ entryId: n.entryId, text: n.text, updatedAt: n.updatedAt })),
  }
}

export const exportFileName = () => `diary-${todayISO()}.json`

// Скачивание файла: Blob и временная ссылка (работает без зависимостей, в том числе в Safari).
export function downloadExport(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = exportFileName()
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
