import { useEffect, useMemo, useState } from 'react'
import { useTherapistClients } from '../hooks/useTherapistClients.js'
import { useClientDiary } from '../hooks/useClientDiary.js'
import { useClientNotes } from '../hooks/useClientNotes.js'
import { useTheme } from '../hooks/useTheme.js'
import { addDays, formatDayTitle, todayISO } from '../lib/dates.js'
import { compareEntries } from '../lib/entries.js'
import WeekStrip from './WeekStrip.jsx'
import GratitudeList from './GratitudeList.jsx'
import EntryCard from './EntryCard.jsx'
import TherapistNotes from './TherapistNotes.jsx'
import SyncIndicator from './SyncIndicator.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

// Дневник одного клиента, только чтение, обновляется по Realtime.
function ClientDiaryView({ client, onBack }) {
  const diary = useClientDiary(client.clientId)
  const notes = useClientNotes(client.clientId)
  const sync = diary.sync === 'offline' || notes.sync === 'offline' ? 'offline' : diary.sync === 'live' && notes.sync === 'live' ? 'live' : 'connecting'
  const today = todayISO()
  const [selected, setSelected] = useState(today)
  const [openIds, setOpenIds] = useState(() => new Set())

  const dayEntries = useMemo(() => diary.entries.filter((e) => e.date === selected).sort(compareEntries), [diary.entries, selected])
  const dayGratitudes = useMemo(
    () => diary.gratitudes.filter((g) => g.date === selected).sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1)),
    [diary.gratitudes, selected],
  )
  const toggle = (id) =>
    setOpenIds((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  return (
    <>
      <div className="client-bar">
        <Button variant="outline" onClick={() => { notes.flush(); onBack() }}>← К списку клиентов</Button>
        <strong className="client-name">{client.name}</strong>
        <span className="readonly-label">Только чтение</span>
        <SyncIndicator status={sync} />
      </div>

      {notes.hasProblem && (
        <Alert variant="destructive" className="sticky top-2 z-10 mb-4">
          <span>Заметки не сохранены. Они сохранятся, когда связь появится.</span>
          <Button variant="outline" onClick={notes.retry}>Повторить</Button>
        </Alert>
      )}

      {diary.loadError && (
        <Alert variant="destructive" className="mb-4">
          <span>Не удалось загрузить</span>
          <Button variant="outline" onClick={diary.retry}>Повторить</Button>
        </Alert>
      )}

      <WeekStrip
        selected={selected}
        today={today}
        onSelect={setSelected}
        onPrevWeek={() => setSelected(addDays(selected, -7))}
        onNextWeek={() => setSelected(addDays(selected, 7))}
        onToday={() => setSelected(today)}
      />

      <main id="day-panel">
        <h2 className="day-title">{formatDayTitle(selected)}</h2>
        {diary.loading ? (
          <Card asChild className="block mb-4 p-6">
            <section><p className="text-muted-foreground text-[14px]">Загрузка дневника…</p></section>
          </Card>
        ) : (
          <>
            <GratitudeList items={dayGratitudes} readOnly />
            <Card asChild className="block mb-4 p-6">
              <section aria-labelledby="entries-title">
                <div className="block-head"><h2 id="entries-title">Записи дня</h2></div>
                {dayEntries.length === 0 ? (
                  <p className="empty">В этот день пока нет записей</p>
                ) : (
                  <div className="entries">
                    {dayEntries.map((entry) => (
                      <EntryCard key={entry.id} entry={entry} open={openIds.has(entry.id)} onToggle={() => { notes.flush(); toggle(entry.id) }} readOnly footer={<TherapistNotes entryId={entry.id} notes={notes} />} />
                    ))}
                  </div>
                )}
              </section>
            </Card>
          </>
        )}
      </main>
    </>
  )
}

export default function TherapistScreen({ user, onLogout }) {
  const [theme, setTheme] = useTheme()
  const t = useTherapistClients()
  const [openId, setOpenId] = useState(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('') // имя клиента, чей код только что подключён
  const [busy, setBusy] = useState(false)

  const openClient = t.clients.find((c) => c.clientId === openId) ?? null
  // Клиент отозвал доступ, пока дневник открыт: возвращаемся к списку, данные клиента из памяти уходят вместе с экраном.
  useEffect(() => {
    if (openId && !t.loading && !openClient) setOpenId(null)
  }, [openId, openClient, t.loading])

  // Сообщение об успехе пропадает при любом следующем клике или нажатии клавиши (в том числе ввод нового кода).
  useEffect(() => {
    if (!success) return undefined
    const hide = () => setSuccess('')
    document.addEventListener('pointerdown', hide)
    document.addEventListener('keydown', hide)
    return () => {
      document.removeEventListener('pointerdown', hide)
      document.removeEventListener('keydown', hide)
    }
  }, [success])

  const submit = async (e) => {
    e.preventDefault()
    if (!code.trim()) return
    setBusy(true)
    setError('')
    setSuccess('')
    const result = await t.redeem(code)
    setBusy(false)
    if (result.error) return setError(result.error)
    setCode('')
    setSuccess(result.name || 'Клиент')
  }

  return (
    <div className="app">
      <header className="app-header glass">
        <h1>Дневник</h1>
        <div className="app-header-actions">
          <ThemeToggle value={theme} onChange={setTheme} className="hdr-theme" />
          <span className="user-email" title={user.email}>{user.email}</span>
          <Button variant="outline" className="hdr-logout" onClick={onLogout}>Выйти</Button>
        </div>
      </header>

      {t.notices.map((n) => (
        <Alert key={n.clientId} className="mb-4">
          <span>Клиент «{n.name}» закрыл доступ</span>
          <Button variant="outline" onClick={() => t.dismissNotice(n.clientId)}>Понятно</Button>
        </Alert>
      ))}

      {openClient ? (
        <ClientDiaryView key={openClient.clientId} client={openClient} onBack={() => setOpenId(null)} />
      ) : (
        <>
          <Card asChild className="block mb-4 p-6">
            <section aria-labelledby="code-title">
              <h2 id="code-title">Код приглашения</h2>
              <form className="gratitude-form" onSubmit={submit}>
                <Input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Код от клиента, например 1A2B3-C4D5E"
                  aria-label="Код приглашения"
                  autoComplete="off"
                />
                <Button type="submit" disabled={busy || code.trim() === ''}>Подключить</Button>
              </form>
              {error && <Alert variant="destructive" className="mt-3">{error}</Alert>}
              {success && <Alert className="mt-3" role="status">Готово: клиент «{success}» подключён, дневник появился в списке ниже</Alert>}
            </section>
          </Card>

          <Card asChild className="block mb-4 p-6">
            <section aria-labelledby="clients-title">
              <h2 id="clients-title">Клиенты</h2>
              {t.loadError ? (
                <Alert variant="destructive">
                  <span>Не удалось загрузить</span>
                  <Button variant="outline" onClick={t.retry}>Повторить</Button>
                </Alert>
              ) : t.loading ? (
                <p className="text-muted-foreground text-[14px]">Загрузка…</p>
              ) : t.clients.length === 0 ? (
                <p className="empty">Пока никто не открыл вам доступ</p>
              ) : (
                <ul className="share-list">
                  {t.clients.map((c) => (
                    <li key={c.clientId} className="share-row">
                      <span className="share-name">{c.name}</span>
                      <Button variant="outline" onClick={() => setOpenId(c.clientId)}>Открыть</Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </Card>
        </>
      )}
    </div>
  )
}
