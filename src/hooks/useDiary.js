import { isSupabaseConfigured } from '../lib/supabase.js'
import { useLocalDiary } from './useLocalDiary.js'
import { useRemoteDiary } from './useRemoteDiary.js'

// Единственная точка доступа интерфейса к данным. Режим (сервер или mock) выбирается один раз при загрузке.
export const useDiary = isSupabaseConfigured ? useRemoteDiary : useLocalDiary
