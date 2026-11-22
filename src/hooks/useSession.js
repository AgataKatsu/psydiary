import { isSupabaseConfigured } from '../lib/supabase.js'
import { useAuth } from './useAuth.js'
import { useRemoteAuth } from './useRemoteAuth.js'

// Режим выбирается один раз при загрузке (есть ли ключи Supabase), поэтому порядок хуков постоянный.
function useMockSession() {
  return { ...useAuth(), loading: false }
}
export const useSession = isSupabaseConfigured ? useRemoteAuth : useMockSession
