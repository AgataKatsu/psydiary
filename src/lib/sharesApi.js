// Доступ психолога к дневнику клиента: код приглашения, список доступов, отзыв. Запись в shares только функциями базы.
import { supabase } from './supabase.js'

// Тексты ошибок функций базы (исключения raise exception 'код').
const SHARE_ERRORS = {
  invalid_code: 'Код не подходит: проверьте его или попросите клиента создать новый',
  already_shared: 'Этот клиент уже открыл вам доступ',
  not_client: 'Код приглашения создаёт только клиент',
  not_therapist: 'Код приглашения вводит только психолог',
  share_not_found: 'Доступ не найден или уже отозван',
  too_many_attempts: 'Слишком много неверных кодов. Попробуйте через 15 минут',
}
export function shareErrorText(error) {
  const msg = String(error?.message ?? '')
  for (const [code, text] of Object.entries(SHARE_ERRORS)) if (msg.includes(code)) return text
  if (error?.status === 0 || msg.toLowerCase().includes('fetch')) return 'Нет связи с сервером. Попробуйте ещё раз'
  return 'Не получилось. Попробуйте ещё раз'
}

// Клиент: новый код (виден один раз, в базе только хеш). { code, expiresAt } или { error }.
export async function createShareCode() {
  const { data, error } = await supabase.rpc('create_share_code')
  if (error) return { error: shareErrorText(error) }
  return { code: data.code, expiresAt: data.expires_at }
}

// Психолог вводит код. { clientId, name } или { error }.
export async function redeemShare(code) {
  const { data, error } = await supabase.rpc('redeem_share', { p_code: code })
  if (error) return { error: shareErrorText(error) }
  if (data.error) return { error: shareErrorText({ message: data.error }) } // неверный код или лимит попыток
  return { clientId: data.client_id, name: data.display_name }
}

// Клиент отзывает доступ или неиспользованный код. null при успехе, иначе текст ошибки.
export async function revokeShare(shareId) {
  const { error } = await supabase.rpc('revoke_share', { p_share_id: shareId })
  return error ? shareErrorText(error) : null
}

const mapShare = (r) => ({
  id: r.id,
  clientId: r.client_id,
  therapistId: r.therapist_id,
  status: r.status,
  expiresAt: r.expires_at,
  createdAt: r.created_at,
})

// Имена по id профилей (RLS отдаёт только свой профиль и тех, с кем доступ активен).
async function loadNames(ids) {
  if (!ids.length) return new Map()
  const { data, error } = await supabase.from('profiles').select('id, display_name').in('id', ids)
  if (error) throw error
  return new Map(data.map((p) => [p.id, p.display_name]))
}

// Клиент: ждущие коды и активные доступы (с именем психолога). Бросает ошибку при сбое.
export async function listClientShares() {
  const { data, error } = await supabase
    .from('shares')
    .select('id, client_id, therapist_id, status, expires_at, created_at')
    .in('status', ['pending', 'active'])
    .order('created_at', { ascending: false })
  if (error) throw error
  const shares = data.map(mapShare)
  const names = await loadNames(shares.filter((s) => s.therapistId).map((s) => s.therapistId))
  return shares.map((s) => ({ ...s, therapistName: names.get(s.therapistId) ?? '' }))
}

// Психолог: клиенты с активным доступом. Бросает ошибку при сбое.
export async function listTherapistClients() {
  const { data, error } = await supabase
    .from('shares')
    .select('id, client_id, therapist_id, status, expires_at, created_at')
    .eq('status', 'active')
    .order('created_at')
  if (error) throw error
  const shares = data.map(mapShare)
  const names = await loadNames(shares.map((s) => s.clientId))
  return shares.map((s) => ({ shareId: s.id, clientId: s.clientId, name: names.get(s.clientId) || 'Клиент' }))
}
