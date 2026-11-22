// Вход и регистрация через Supabase Auth. Результат: { user } или { error } (текст для экрана).
import { ERRORS, MIN_PASSWORD_LENGTH, isEmail, normalizeEmail } from './auth.js'
import { supabase } from './supabase.js'

// Перевод ошибок Supabase в понятные тексты.
function mapError(error) {
  const code = error?.code ?? ''
  const msg = String(error?.message ?? '').toLowerCase()
  if (code === 'invalid_credentials' || msg.includes('invalid login')) return ERRORS.wrong
  if (code === 'user_already_exists' || msg.includes('already registered')) return ERRORS.taken
  if (code === 'weak_password') return `Пароль не короче ${MIN_PASSWORD_LENGTH} знаков`
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || error?.status === 429) return ERRORS.rate
  if (error?.status === 0 || error?.name === 'AuthRetryableFetchError' || msg.includes('fetch')) return ERRORS.network
  return ERRORS.unknown
}

// Профиль (роль и имя) создаёт триггер базы при регистрации.
export async function loadProfileUser(authUser) {
  const { data, error } = await supabase
    .from('profiles')
    .select('role, display_name')
    .eq('id', authUser.id)
    .single()
  if (error || !data) return null
  return { id: authUser.id, email: authUser.email ?? '', role: data.role, displayName: data.display_name }
}

export async function signIn(emailRaw, password) {
  const email = normalizeEmail(emailRaw)
  if (!email || !password) return { error: ERRORS.empty }
  if (!isEmail(email)) return { error: ERRORS.email }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: mapError(error) }
  const user = await loadProfileUser(data.user)
  return user ? { user } : { error: ERRORS.profile }
}

export async function signUp(emailRaw, password, repeat, extra = {}) {
  const email = normalizeEmail(emailRaw)
  const name = String(extra.name ?? '').trim()
  const role = extra.role === 'therapist' ? 'therapist' : 'client'
  if (!email || !password) return { error: ERRORS.empty }
  if (!isEmail(email)) return { error: ERRORS.email }
  if (!name) return { error: ERRORS.name }
  if (password.length < MIN_PASSWORD_LENGTH) return { error: ERRORS.short }
  if (password !== repeat) return { error: ERRORS.mismatch }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { role, display_name: name.slice(0, 100) } },
  })
  if (error) return { error: mapError(error) }
  if (!data.session) return { error: ERRORS.noSession } // подтверждение email должно быть выключено
  const user = await loadProfileUser(data.user)
  return user ? { user } : { error: ERRORS.profile }
}

export const signOut = () => supabase.auth.signOut()
