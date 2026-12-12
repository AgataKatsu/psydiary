import { describe, it, expect } from 'vitest'
import {
  toISO, fromISO, isValidISO, addDays, startOfWeek, weekDays,
  formatWeekRange, formatDayTitle,
} from './dates.js'

describe('даты', () => {
  it('toISO и fromISO обратимы', () => {
    expect(toISO(fromISO('2026-11-09'))).toBe('2026-11-09')
  })

  it('isValidISO отклоняет несуществующие и неверные форматы', () => {
    expect(isValidISO('2026-11-09')).toBe(true)
    expect(isValidISO('2026-02-30')).toBe(false)
    expect(isValidISO('2026-2-3')).toBe(false)
    expect(isValidISO(null)).toBe(false)
  })

  it('addDays переходит через месяц и год', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('неделя начинается с понедельника (в том числе для воскресенья)', () => {
    expect(startOfWeek('2026-11-11')).toBe('2026-11-09') // среда
    expect(startOfWeek('2026-11-15')).toBe('2026-11-09') // воскресенье
    expect(startOfWeek('2026-11-09')).toBe('2026-11-09') // понедельник
  })

  it('weekDays даёт 7 дней Пн–Вс', () => {
    const days = weekDays('2026-11-11')
    expect(days).toHaveLength(7)
    expect(days[0]).toBe('2026-11-09')
    expect(days[6]).toBe('2026-11-15')
  })

  it('формат недели: один месяц, два месяца, два года', () => {
    expect(formatWeekRange(weekDays('2026-11-11'))).toBe('9–15 ноября 2026')
    expect(formatWeekRange(weekDays('2026-11-30'))).toBe('30 ноября – 6 декабря 2026')
    expect(formatWeekRange(weekDays('2026-12-30'))).toBe('28 декабря 2026 – 3 января 2027')
  })

  it('заголовок дня', () => {
    expect(formatDayTitle('2026-11-09')).toBe('Понедельник, 9 ноября')
  })
})
