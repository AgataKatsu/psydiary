import { describe, it, expect, vi, beforeEach } from 'vitest'

// Боевую базу не трогаем: клиент Supabase заменён заглушкой, которая запоминает запросы.
const calls = []
let reply
vi.mock('./supabase.js', () => ({
  getCachedToken: () => null,
  supabaseConfig: {},
  supabase: {
    from: (table) => ({
      upsert: async (rows, options) => {
        calls.push({ table, rows, options })
        return reply()
      },
      delete: () => ({
        in: async (column, ids) => {
          calls.push({ table, deleted: ids })
          return reply()
        },
      }),
    }),
  },
}))

const { sendBatch, entryToRow, entryFromRow } = await import('./diaryApi.js')
const { createEntry } = await import('./entries.js')

const entry = createEntry('u1', '2026-11-11', { id: 'e1', situation: 'Спор о сроках', bodySensations: 'Ком в горле' })
const batch = (over = {}) => ({
  upserts: { entries: [entry], gratitudes: [], ...over.upserts },
  deletes: { entries: [], gratitudes: [], ...over.deletes },
})

beforeEach(() => {
  calls.length = 0
  reply = () => ({ error: null })
})

describe('сохранение записи на сервер', () => {
  it('запись уходит в таблицу entries с владельцем и текстом', async () => {
    expect(await sendBatch(batch())).toBe(true)
    expect(calls).toHaveLength(1)
    expect(calls[0].table).toBe('entries')
    expect(calls[0].rows[0]).toMatchObject({ id: 'e1', user_id: 'u1', situation: 'Спор о сроках', body_sensations: 'Ком в горле' })
  })

  it('после чтения из базы поля записи те же', () => {
    const back = entryFromRow({ ...entryToRow(entry), updated_at: entry.updatedAt })
    expect(back).toMatchObject({ id: 'e1', userId: 'u1', situation: 'Спор о сроках', bodySensations: 'Ком в горле' })
  })

  it('ошибка сервера: false, чтобы интерфейс не показал «Сохранено»', async () => {
    reply = () => ({ error: { message: 'row-level security' } })
    expect(await sendBatch(batch())).toBe(false)
  })

  it('обрыв сети: false, а не исключение', async () => {
    reply = () => Promise.reject(new TypeError('Failed to fetch'))
    expect(await sendBatch(batch())).toBe(false)
  })

  it('благодарности только вставляются, повтор не создаёт дубль', async () => {
    const gratitude = { id: 'g1', userId: 'u1', date: '2026-11-11', text: 'Чай', createdAt: entry.createdAt }
    await sendBatch(batch({ upserts: { entries: [], gratitudes: [gratitude] } }))
    expect(calls[0].options).toMatchObject({ onConflict: 'id', ignoreDuplicates: true })
  })

  it('много удалений отправляются порциями по 50', async () => {
    const ids = Array.from({ length: 120 }, (_, i) => `e${i}`)
    await sendBatch(batch({ upserts: { entries: [], gratitudes: [] }, deletes: { entries: ids, gratitudes: [] } }))
    expect(calls.map((c) => c.deleted.length)).toEqual([50, 50, 20])
  })
})
