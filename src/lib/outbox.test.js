import { describe, it, expect } from 'vitest'
import { applyOutbox } from './outbox.js'

// Что происходит после закрытия вкладки: очередь из браузера сверяется с тем, что лежит на сервере.
const entry = (id, updatedAt, situation, userId = 'u1') => ({ id, userId, updatedAt, situation })
const queue = () => ({ entries: new Set(), gratitudes: new Set(), delEntries: new Set(), delGratitudes: new Set() })
const server = () => ({
  entries: [entry('e1', '2026-11-11T10:00:00.000Z', 'на сервере')],
  gratitudes: [{ id: 'g1', userId: 'u1', text: 'Чай' }],
})
const box = (upserts = {}, deletes = {}) => ({
  upserts: { entries: [], gratitudes: [], ...upserts },
  deletes: { entries: [], gratitudes: [], ...deletes },
})

describe('applyOutbox', () => {
  it('неотправленная правка новее серверной: возвращается и снова встаёт в очередь', () => {
    const q = queue()
    const out = applyOutbox(server(), box({ entries: [entry('e1', '2026-11-11T11:00:00.000Z', 'из браузера')] }), 'u1', q)
    expect(out.entries.map((e) => e.situation)).toEqual(['из браузера'])
    expect([...q.entries]).toEqual(['e1'])
  })

  it('пограничный случай: старая правка из браузера не затирает более свежую на сервере', () => {
    const q = queue()
    const out = applyOutbox(server(), box({ entries: [entry('e1', '2026-11-11T09:00:00.000Z', 'старое')] }), 'u1', q)
    expect(out.entries.map((e) => e.situation)).toEqual(['на сервере'])
    expect(q.entries.size).toBe(0)
  })

  it('запись, не дошедшая до сервера, не теряется', () => {
    const q = queue()
    const out = applyOutbox(server(), box({ entries: [entry('e2', '2026-11-11T12:00:00.000Z', 'новая')] }), 'u1', q)
    expect(out.entries.map((e) => e.id)).toEqual(['e1', 'e2'])
    expect([...q.entries]).toEqual(['e2'])
  })

  it('очередь другого пользователя не подмешивается', () => {
    const q = queue()
    const out = applyOutbox(server(), box({ entries: [entry('e9', '2026-11-11T12:00:00.000Z', 'чужая', 'u2')] }), 'u1', q)
    expect(out.entries.map((e) => e.id)).toEqual(['e1'])
    expect(q.entries.size).toBe(0)
  })

  it('неотправленное удаление повторяется', () => {
    const q = queue()
    const out = applyOutbox(server(), box({}, { entries: ['e1'], gratitudes: ['g1'] }), 'u1', q)
    expect(out.entries).toEqual([])
    expect(out.gratitudes).toEqual([])
    expect([...q.delEntries]).toEqual(['e1'])
    expect([...q.delGratitudes]).toEqual(['g1'])
  })
})
