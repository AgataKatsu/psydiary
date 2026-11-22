// Клиент Supabase. Только публичный (publishable) ключ из .env.local; ключи secret и service_role сюда не кладём.
import { createClient } from '@supabase/supabase-js'
import { supabaseSessionStorage } from './storage.js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// Без ключей приложение работает в режиме mock (localStorage).
export const isSupabaseConfigured = Boolean(url && key)

export const supabase = isSupabaseConfigured
  ? createClient(url, key, {
      auth: {
        storage: supabaseSessionStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null

export const supabaseConfig = { url, key }

// Токен держим в памяти: при закрытии вкладки запрос с keepalive нельзя ждать, а getSession асинхронный.
let cachedToken = null
if (supabase) {
  supabase.auth.onAuthStateChange((_event, session) => {
    cachedToken = session?.access_token ?? null
  })
}
export const getCachedToken = () => cachedToken
