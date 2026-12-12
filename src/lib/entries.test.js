import { describe, it, expect } from 'vitest'
import { createEntry, getStatus, compareEntries, TEXT_FIELDS } from './entries.js'

const full = () =>
  Object.fromEntries(TEXT_FIELDS.map((f) => [f.key, 'текст']))

describe('getStatus', () => {
  it('пустая запись: «пустой»', () => {
    expect(getStatus(createEntry('u', '2026-11-11'))).toBe('empty')
  })

  it('пробелы вместо текста не считаются заполнением', () => {
    expect(getStatus(createEntry('u', '2026-11-11', { situation: '   \n ' }))).toBe('empty')
  })

  it('заполнено 1–6 полей: «в процессе»', () => {
    expect(getStatus(createEntry('u', '2026-11-11', { situation: 'Спор' }))).toBe('progress')
    const six = { ...full(), notes: '' }
    expect(getStatus(createEntry('u', '2026-11-11', six))).toBe('progress')
  })

  it('заполнены все 7 полей: «заполнен»', () => {
    expect(getStatus(createEntry('u', '2026-11-11', full()))).toBe('done')
  })

  it('ручная отметка done перекрывает пустые поля', () => {
    expect(getStatus(createEntry('u', '2026-11-11', { statusOverride: 'done' }))).toBe('done')
  })

  it('not_done при заполненных полях даёт «в процессе», при пустых «пустой»', () => {
    expect(getStatus(createEntry('u', '2026-11-11', { ...full(), statusOverride: 'not_done' }))).toBe('progress')
    expect(getStatus(createEntry('u', '2026-11-11', { statusOverride: 'not_done' }))).toBe('empty')
  })

  it('старое markedDone: true читается как done', () => {
    expect(getStatus(createEntry('u', '2026-11-11', { markedDone: true }))).toBe('done')
  })

  it('время в подсчёте не участвует', () => {
    expect(getStatus(createEntry('u', '2026-11-11', { time: '14:30' }))).toBe('empty')
  })
})

describe('compareEntries', () => {
  const e = (time, createdAt) => ({ time, createdAt })

  it('сортирует по времени', () => {
    const list = [e('14:30', 'b'), e('09:10', 'a')].sort(compareEntries)
    expect(list.map((x) => x.time)).toEqual(['09:10', '14:30'])
  })

  it('при равном времени по createdAt', () => {
    const list = [e('09:10', '2026-11-11T10:00:02Z'), e('09:10', '2026-11-11T10:00:01Z')].sort(compareEntries)
    expect(list.map((x) => x.createdAt)).toEqual(['2026-11-11T10:00:01Z', '2026-11-11T10:00:02Z'])
  })
})
