// Имитация входа: пароль хранится хешем с солью (PBKDF2, Web Crypto), но пользователи и записи
// лежат в localStorage открыто. Это не защита данных. Обращения к localStorage только через storage.js.
import { makeId } from './entries.js'
import { loadUsers, saveUsers } from './storage.js'

export const MIN_PASSWORD_LENGTH = 8
const PBKDF2_ITERATIONS = 100000

export const ERRORS = {
  empty: 'Введите email и пароль',
  email: 'Проверьте email',
  short: `Пароль не короче ${MIN_PASSWORD_LENGTH} знаков`,
  mismatch: 'Пароли не совпадают',
  taken: 'Этот email уже зарегистрирован. Войдите',
  wrong: 'Неверный email или пароль',
  noCrypto: 'Вход недоступен: браузер не поддерживает шифрование (откройте страницу через localhost или https)',
  name: 'Введите имя',
  network: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз',
  rate: 'Слишком много попыток. Подождите минуту',
  unknown: 'Не удалось выполнить действие. Попробуйте ещё раз',
  profile: 'Не удалось загрузить профиль. Попробуйте ещё раз',
  noSession: 'Регистрация прошла, но войти не удалось. Попробуйте войти',
  noStorage: 'Браузер не разрешает сохранять данные (возможно, приватный режим). Войти не получится',
}

export const isEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
export const normalizeEmail = (email) => String(email ?? '').trim().toLowerCase()

const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const fromHex = (hex) => Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16))

async function hashPassword(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: PBKDF2_ITERATIONS },
    key,
    256,
  )
  return toHex(new Uint8Array(bits))
}

const hasCrypto = () => typeof crypto !== 'undefined' && !!crypto.subtle

// Результат: { user } или { error }. Пользователь без пароля и соли.
const publicUser = (u) => ({ id: u.id, email: u.email })

export async function register(emailRaw, password, repeat) {
  const email = normalizeEmail(emailRaw)
  if (!email || !password) return { error: ERRORS.empty }
  if (!isEmail(email)) return { error: ERRORS.email }
  if (password.length < MIN_PASSWORD_LENGTH) return { error: ERRORS.short }
  if (password !== repeat) return { error: ERRORS.mismatch }
  const users = loadUsers()
  if (users.some((u) => u.email === email)) return { error: ERRORS.taken }
  if (!hasCrypto()) return { error: ERRORS.noCrypto }
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)))
  const user = {
    id: makeId('u'),
    email,
    salt,
    passwordHash: await hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  }
  if (!saveUsers([...users, user])) return { error: ERRORS.noStorage }
  return { user: publicUser(user) }
}

export async function login(emailRaw, password) {
  const email = normalizeEmail(emailRaw)
  if (!email || !password) return { error: ERRORS.empty }
  if (!isEmail(email)) return { error: ERRORS.email }
  if (!hasCrypto()) return { error: ERRORS.noCrypto }
  const user = loadUsers().find((u) => u.email === email)
  if (!user || !user.salt) return { error: ERRORS.wrong }
  const hash = await hashPassword(password, user.salt)
  return hash === user.passwordHash ? { user: publicUser(user) } : { error: ERRORS.wrong }
}

// Пользователь по id сессии (или null, если сессия битая или чужая).
export function findUser(userId) {
  const u = loadUsers().find((x) => x.id === userId)
  return u ? publicUser(u) : null
}
