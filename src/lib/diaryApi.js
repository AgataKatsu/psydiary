// Дневник клиента в базе Supabase: перевод полей приложения (camelCase) в столбцы (snake_case) и запросы.
// Идентификаторы uuid создаются в браузере, записи отправляются целиком и повторно безопасно (upsert).
import { getCachedToken, supabase, supabaseConfig } from './supabase.js'

const iso = (v) => (v ? new Date(v).toISOString() : new Date().toISOString())

export function entryToRow(e) {
  return {
    id: e.id,
    user_id: e.userId,
    date: e.date,
    time: e.time,
    situation: e.situation,
    thoughts: e.thoughts,
    feelings: e.feelings,
    body_sensations: e.bodySensations,
    urge: e.urge,
    actions: e.actions,
    notes: e.notes,
    status_override: e.statusOverride ?? null,
    created_at: e.createdAt,
  }
}

export const entryFromRow = (r) => ({
  id: r.id,
  userId: r.user_id,
  date: r.date,
  time: r.time,
  situation: r.situation,
  thoughts: r.thoughts,
  feelings: r.feelings,
  bodySensations: r.body_sensations,
  urge: r.urge,
  actions: r.actions,
  notes: r.notes,
  statusOverride: r.status_override,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
})

export const gratitudeToRow = (g) => ({ id: g.id, user_id: g.userId, date: g.date, text: g.text, created_at: g.createdAt })
export const gratitudeFromRow = (r) => ({ id: r.id, userId: r.user_id, date: r.date, text: r.text, createdAt: iso(r.created_at) })

// Весь дневник пользователя (RLS отдаёт только его строки). Бросает ошибку при сбое.
export async function loadDiary() {
  const [entries, gratitudes] = await Promise.all([
    supabase.from('entries').select('*').order('created_at').limit(5000),
    supabase.from('gratitudes').select('*').order('created_at').limit(5000),
  ])
  if (entries.error) throw entries.error
  if (gratitudes.error) throw gratitudes.error
  return { entries: entries.data.map(entryFromRow), gratitudes: gratitudes.data.map(gratitudeFromRow) }
}

const chunks = (ids, size = 50) => Array.from({ length: Math.ceil(ids.length / size) }, (_, i) => ids.slice(i * size, i * size + size))

// Отправка пачки { upserts: { entries: [строки приложения], gratitudes }, deletes: { entries: [id], gratitudes: [id] } }.
// Возвращает true при успехе. Благодарности только вставляются (прав на изменение у клиента нет), повтор не создаёт дубль.
export async function sendBatch(batch) {
  try {
    const { entries, gratitudes } = batch.upserts
    if (entries.length) {
      const { error } = await supabase.from('entries').upsert(entries.map(entryToRow), { onConflict: 'id' })
      if (error) return false
    }
    if (gratitudes.length) {
      const { error } = await supabase
        .from('gratitudes')
        .upsert(gratitudes.map(gratitudeToRow), { onConflict: 'id', ignoreDuplicates: true })
      if (error) return false
    }
    for (const table of ['entries', 'gratitudes']) {
      for (const part of chunks(batch.deletes[table])) {
        const { error } = await supabase.from(table).delete().in('id', part)
        if (error) return false
      }
    }
    return true
  } catch {
    return false
  }
}

// При закрытии вкладки: запрос с keepalive переживает страницу. Результат неизвестен, поэтому очередь
// остаётся в localStorage (storage.js) и при следующем входе сверяется с сервером. Ответа не ждём.
const KEEPALIVE_LIMIT = 60000 // браузеры ограничивают keepalive-запросы примерно 64 КБ
export function sendBatchKeepalive(batch) {
  const token = getCachedToken()
  if (!token) return
  const base = `${supabaseConfig.url}/rest/v1`
  const headers = { apikey: supabaseConfig.key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
  const fire = (url, init) => {
    try {
      fetch(url, { ...init, keepalive: true }).catch(() => {})
    } catch {
      /* не критично: очередь в localStorage */
    }
  }
  const post = (table, rows, prefer) => {
    if (!rows.length) return
    const body = JSON.stringify(rows)
    if (body.length > KEEPALIVE_LIMIT) return
    fire(`${base}/${table}?on_conflict=id`, { method: 'POST', headers: { ...headers, Prefer: `${prefer},return=minimal` }, body })
  }
  post('entries', batch.upserts.entries.map(entryToRow), 'resolution=merge-duplicates')
  post('gratitudes', batch.upserts.gratitudes.map(gratitudeToRow), 'resolution=ignore-duplicates')
  for (const table of ['entries', 'gratitudes']) {
    for (const part of chunks(batch.deletes[table], 20)) {
      fire(`${base}/${table}?id=in.(${part.join(',')})`, { method: 'DELETE', headers })
    }
  }
}

// Психолог: дневник одного клиента (только чтение; RLS пускает при активном доступе).
export async function loadClientDiary(clientId) {
  const [entries, gratitudes] = await Promise.all([
    supabase.from('entries').select('*').eq('user_id', clientId).order('created_at').limit(5000),
    supabase.from('gratitudes').select('*').eq('user_id', clientId).order('created_at').limit(5000),
  ])
  if (entries.error) throw entries.error
  if (gratitudes.error) throw gratitudes.error
  return { entries: entries.data.map(entryFromRow), gratitudes: gratitudes.data.map(gratitudeFromRow) }
}
