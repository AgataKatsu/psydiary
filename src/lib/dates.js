// Даты хранятся строкой «ГГГГ-ММ-ДД» (локальное время). Недели не хранятся: считаются от понедельника.

const pad = (n) => String(n).padStart(2, '0')

export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const WEEKDAYS_FULL = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье']
const MONTHS_GEN = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

export function toISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function fromISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function isValidISO(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  return toISO(fromISO(value)) === value
}

export const todayISO = () => toISO(new Date())

export function nowTime() {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function addDays(iso, n) {
  const d = fromISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

// Индекс дня недели: Пн = 0 … Вс = 6
const weekdayIndex = (date) => (date.getDay() + 6) % 7

export function startOfWeek(iso) {
  return addDays(iso, -weekdayIndex(fromISO(iso)))
}

export function weekDays(iso) {
  const start = startOfWeek(iso)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function dayNumber(iso) {
  return fromISO(iso).getDate()
}

export function formatWeekRange(days) {
  const a = fromISO(days[0])
  const b = fromISO(days[6])
  const sameYear = a.getFullYear() === b.getFullYear()
  const sameMonth = sameYear && a.getMonth() === b.getMonth()
  if (sameMonth) {
    return `${a.getDate()}–${b.getDate()} ${MONTHS_GEN[b.getMonth()]} ${b.getFullYear()}`
  }
  if (sameYear) {
    return `${a.getDate()} ${MONTHS_GEN[a.getMonth()]} – ${b.getDate()} ${MONTHS_GEN[b.getMonth()]} ${b.getFullYear()}`
  }
  return `${a.getDate()} ${MONTHS_GEN[a.getMonth()]} ${a.getFullYear()} – ${b.getDate()} ${MONTHS_GEN[b.getMonth()]} ${b.getFullYear()}`
}

export function formatDayTitle(iso) {
  const d = fromISO(iso)
  return `${WEEKDAYS_FULL[weekdayIndex(d)]}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`
}
