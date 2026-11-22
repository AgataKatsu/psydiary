// Заметки психолога к записям клиента (таблица therapist_notes). Два поля на запись: «для клиента» (visible_to_client = true)
// и «только мне». Видимость строки не меняется (у психолога право на обновление только столбца text), поэтому
// сохранение «найти и обновить, иначе вставить», а не upsert. Клиенту RLS отдаёт только открытые заметки.
import { getCachedToken, supabase, supabaseConfig } from './supabase.js'
import { uuid } from './entries.js'

const iso = (v) => (v ? new Date(v).toISOString() : new Date().toISOString())

export const noteFromRow = (r) => ({
  id: r.id,
  entryId: r.entry_id,
  clientId: r.client_id,
  therapistId: r.therapist_id,
  text: r.text,
  visibleToClient: r.visible_to_client,
  updatedAt: iso(r.updated_at),
})

// Психолог: все его заметки к записям клиента (RLS отдаёт только его строки при активном доступе). Бросает ошибку при сбое.
export async function loadTherapistNotes(clientId) {
  const { data, error } = await supabase.from('therapist_notes').select('*').eq('client_id', clientId).limit(5000)
  if (error) throw error
  return data.map(noteFromRow)
}

// Клиент: открытые заметки к его записям (скрытые RLS не отдаёт; фильтр дублирует это явно). Бросает ошибку при сбое.
export async function loadMyNotes() {
  const { data, error } = await supabase.from('therapist_notes').select('*').eq('visible_to_client', true).limit(5000)
  if (error) throw error
  return data.map(noteFromRow)
}

const isAccessError = (error) => error?.code === '42501' || error?.status === 401 || error?.status === 403

// Сохранить текст заметки. Если id известен, обновляем его; иначе ищем по паре (запись, видимость), обновляем или вставляем.
// Если параллельно вставили то же (нарушение уникальности 23505), повторяем поиск и обновляем.
// Возвращает { note } или { error: 'access' | 'failed' }.
export async function saveNote({ entryId, visible, text, knownId }) {
  const update = async (id) => {
    const { data, error } = await supabase.from('therapist_notes').update({ text }).eq('id', id).select('*')
    if (error) return { error: isAccessError(error) ? 'access' : 'failed' }
    // 0 строк: заметка исчезла (запись удалена клиентом) или доступ закрыт
    return data.length ? { note: noteFromRow(data[0]) } : { error: 'access' }
  }
  try {
    if (knownId) return await update(knownId)
    for (let attempt = 0; attempt < 2; attempt++) {
      const found = await supabase
        .from('therapist_notes')
        .select('id')
        .eq('entry_id', entryId)
        .eq('visible_to_client', visible)
        .limit(1)
      if (found.error) return { error: isAccessError(found.error) ? 'access' : 'failed' }
      if (found.data.length) return await update(found.data[0].id)
      const { data, error } = await supabase
        .from('therapist_notes')
        .insert({ id: uuid(), entry_id: entryId, visible_to_client: visible, text })
        .select('*')
      if (!error) return { note: noteFromRow(data[0]) }
      if (error.code !== '23505') return { error: isAccessError(error) ? 'access' : 'failed' }
    }
    return { error: 'failed' }
  } catch {
    return { error: 'failed' }
  }
}

// При закрытии вкладки: запрос с keepalive переживает страницу (результат не ждём, очереди нет, решение Р4).
// Известный id: PATCH только text. Неизвестный: вставка с id из браузера (повтор при гонке даст 409 и безвреден).
export function saveNoteKeepalive({ entryId, visible, text, knownId }) {
  const token = getCachedToken()
  if (!token) return
  const base = `${supabaseConfig.url}/rest/v1/therapist_notes`
  const headers = { apikey: supabaseConfig.key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
  try {
    const req = knownId
      ? fetch(`${base}?id=eq.${knownId}`, { method: 'PATCH', headers, body: JSON.stringify({ text }), keepalive: true })
      : fetch(base, { method: 'POST', headers, body: JSON.stringify({ id: uuid(), entry_id: entryId, visible_to_client: visible, text }), keepalive: true })
    req.catch(() => {})
  } catch {
    /* не критично */
  }
}
