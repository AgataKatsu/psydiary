// Очередь прошлого закрытия: запись возвращается в дневник и в очередь, только если она новее серверной
// (время правки в браузере против времени записи на сервере). Так отправленное keepalive и чужие более свежие правки не затираются.
export function applyOutbox(data, outbox, userId, q) {
  if (!outbox) return data
  let entries = data.entries
  let gratitudes = data.gratitudes
  const serverEntry = new Map(entries.map((e) => [e.id, e]))
  const serverGratitude = new Set(gratitudes.map((g) => g.id))
  for (const row of outbox.upserts?.entries ?? []) {
    if (row.userId !== userId) continue
    const srv = serverEntry.get(row.id)
    if (!srv || row.updatedAt > srv.updatedAt) {
      entries = entries.filter((e) => e.id !== row.id).concat(row)
      q.entries.add(row.id)
    }
  }
  for (const row of outbox.upserts?.gratitudes ?? []) {
    if (row.userId !== userId || serverGratitude.has(row.id)) continue
    gratitudes = [...gratitudes, row]
    q.gratitudes.add(row.id)
  }
  for (const id of outbox.deletes?.entries ?? []) {
    if (!serverEntry.has(id)) continue
    entries = entries.filter((e) => e.id !== id)
    q.entries.delete(id)
    q.delEntries.add(id)
  }
  for (const id of outbox.deletes?.gratitudes ?? []) {
    if (!serverGratitude.has(id)) continue
    gratitudes = gratitudes.filter((g) => g.id !== id)
    q.gratitudes.delete(id)
    q.delGratitudes.add(id)
  }
  return { version: 1, entries, gratitudes }
}
