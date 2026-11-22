// Всё обращение к localStorage — только здесь. Позже это место заменится запросами к серверу.

// Данные дневника лежат отдельным ключом на пользователя: psyDiary.v1.<userId>.
// Устаревший ключ psyDiary.v1 (записи до входа, userId "local") не читается, не переносится и не удаляется.
const DATA_KEY_PREFIX = 'psyDiary.v1.'
const USERS_KEY = 'psyDiary.users'
const SESSION_KEY = 'psyDiary.session'
const SELECTED_KEY = 'psyDiary.selectedDate'
const THEME_KEY = 'psyDiary.theme'

// Тема оформления: 'light' | 'dark' | 'system' (как в системе, по умолчанию).
export function loadTheme() {
  try {
    const v = localStorage.getItem(THEME_KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    /* не критично */
  }
}

export const emptyData = () => ({ version: 1, entries: [], gratitudes: [] })

export function isStorageAvailable() {
  try {
    const k = '__psyDiary_test__'
    localStorage.setItem(k, '1')
    localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
}

export function loadData(userId) {
  try {
    const raw = localStorage.getItem(DATA_KEY_PREFIX + userId)
    if (!raw) return emptyData()
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.entries) || !Array.isArray(parsed.gratitudes)) {
      return emptyData()
    }
    return { version: 1, entries: parsed.entries, gratitudes: parsed.gratitudes }
  } catch {
    return emptyData()
  }
}

export function saveData(userId, data) {
  try {
    localStorage.setItem(DATA_KEY_PREFIX + userId, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

// Пользователи (имитация входа): [{ id, email, salt, passwordHash, createdAt }]. Данные не защищены.
export function loadUsers() {
  try {
    const parsed = JSON.parse(localStorage.getItem(USERS_KEY))
    return Array.isArray(parsed) ? parsed.filter((u) => u && typeof u.id === 'string' && typeof u.email === 'string') : []
  } catch {
    return []
  }
}

export function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users))
    return true
  } catch {
    return false
  }
}

// Сессия: { userId } или null.
export function loadSession() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SESSION_KEY))
    return parsed && typeof parsed.userId === 'string' ? parsed : null
  } catch {
    return null
  }
}

export function saveSession(userId) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }))
    return true
  } catch {
    return false
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* не критично */
  }
}

// Выбранный день запоминаем только в пределах текущих суток: на следующий день открываемся на «сегодня».
export function loadSelectedDate(today) {
  try {
    const raw = localStorage.getItem(SELECTED_KEY)
    if (!raw) return today
    const { date, savedOn } = JSON.parse(raw)
    return savedOn === today && typeof date === 'string' ? date : today
  } catch {
    return today
  }
}

export function saveSelectedDate(date, today) {
  try {
    localStorage.setItem(SELECTED_KEY, JSON.stringify({ date, savedOn: today }))
  } catch {
    /* не критично */
  }
}

// Сессия Supabase: supabase-js получает этот адаптер, поэтому его ключ тоже живёт только здесь.
// Если localStorage недоступен, сессия держится в памяти до закрытия страницы.
const SB_PREFIX = 'psyDiary.sb.'
const memory = new Map()
export const supabaseSessionStorage = {
  getItem(key) {
    try {
      const v = localStorage.getItem(SB_PREFIX + key)
      return v ?? memory.get(key) ?? null
    } catch {
      return memory.get(key) ?? null
    }
  },
  setItem(key, value) {
    try {
      localStorage.setItem(SB_PREFIX + key, value)
      memory.delete(key)
    } catch {
      memory.set(key, value)
    }
  },
  removeItem(key) {
    memory.delete(key)
    try {
      localStorage.removeItem(SB_PREFIX + key)
    } catch {
      /* не критично */
    }
  },
}

// Очередь несохранённого на сервер (режим Supabase): psyDiary.outbox.<userId>.
// Формат: { savedAt, upserts: { entries: [...], gratitudes: [...] }, deletes: { entries: [id], gratitudes: [id] } }.
const OUTBOX_PREFIX = 'psyDiary.outbox.'

export function loadOutbox(userId) {
  try {
    const parsed = JSON.parse(localStorage.getItem(OUTBOX_PREFIX + userId))
    if (!parsed || !parsed.upserts || !parsed.deletes) return null
    return parsed
  } catch {
    return null
  }
}

export function saveOutbox(userId, batch) {
  try {
    localStorage.setItem(OUTBOX_PREFIX + userId, JSON.stringify({ ...batch, savedAt: new Date().toISOString() }))
    return true
  } catch {
    return false
  }
}

export function clearOutbox(userId) {
  try {
    localStorage.removeItem(OUTBOX_PREFIX + userId)
  } catch {
    /* не критично */
  }
}
