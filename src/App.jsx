import { useEffect, useMemo, useState } from 'react'
import { useDiary } from './hooks/useDiary.js'
import { useMyNotes } from './hooks/useMyNotes.js'
import TherapistNoteView from './components/TherapistNoteView.jsx'
import { useSession } from './hooks/useSession.js'
import { isSupabaseConfigured } from './lib/supabase.js'
import { addDays, formatDayTitle, todayISO } from './lib/dates.js'
import { compareEntries } from './lib/entries.js'
import { buildExport, downloadExport } from './lib/exportData.js'
import { loadSelectedDate, saveSelectedDate } from './lib/storage.js'
import WeekStrip from './components/WeekStrip.jsx'
import GratitudeList from './components/GratitudeList.jsx'
import EntryCard from './components/EntryCard.jsx'
import EmotionWheelDialog from './components/EmotionWheelDialog.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import AuthScreen from './components/AuthScreen.jsx'
import TherapistScreen from './components/TherapistScreen.jsx'
import ShareDialog from './components/ShareDialog.jsx'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useTheme } from './hooks/useTheme.js'

// Шапка: общая для дневника клиента и заглушки психолога.
function AppHeader({ user, onLogout, theme, setTheme, onWheel, onShare }) {
  return (
    <header className="app-header glass">
      <h1>Дневник</h1>
      <div className="app-header-actions">
        <ThemeToggle value={theme} onChange={setTheme} className="hdr-theme" />
        {onShare && <Button variant="outline" className="hdr-act" onClick={onShare}>Поделиться</Button>}
        {onWheel && <Button variant="outline" className="hdr-act" onClick={onWheel}>Памятка эмоций</Button>}
        <span className="user-email" title={user.email}>{user.email}</span>
        <Button variant="outline" className="hdr-logout" onClick={onLogout}>Выйти</Button>
      </div>
    </header>
  )
}

function DiaryScreen({ user, onLogout }) {
  const diary = useDiary(user.id)
  const myNotes = useMyNotes()
  const [theme, setTheme] = useTheme()
  const today = todayISO()
  const [selected, setSelected] = useState(() => loadSelectedDate(today))
  const [openIds, setOpenIds] = useState(() => new Set())
  const [focusId, setFocusId] = useState(null)
  const [wheelOpen, setWheelOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)

  useEffect(() => saveSelectedDate(selected, today), [selected, today])

  const dayEntries = useMemo(
    () => diary.entries.filter((e) => e.date === selected).sort(compareEntries),
    [diary.entries, selected],
  )
  const dayGratitudes = useMemo(
    () =>
      diary.gratitudes
        .filter((g) => g.date === selected)
        .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1)),
    [diary.gratitudes, selected],
  )

  const addEntry = () => {
    const id = diary.addEntry(selected)
    setOpenIds((prev) => new Set(prev).add(id)) // новая запись сразу раскрыта
    setFocusId(id) // и курсор встаёт в «Ситуацию»
  }

  const toggle = (id) => {
    setFocusId(null)
    setOpenIds((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const isDiaryEmpty = diary.entries.length === 0 && diary.gratitudes.length === 0

  const clearAll = () => {
    if (window.confirm('Удалить все записи и благодарности? Это нельзя отменить.')) diary.clearAll()
  }

  // Экспорт: из того, что уже в памяти (включая ещё не отправленные правки), без запросов к серверу.
  const exportDiary = () =>
    downloadExport(
      buildExport({
        entries: diary.entries,
        gratitudes: diary.gratitudes,
        notes: myNotes.notes,
        source: isSupabaseConfigured ? 'supabase' : 'mock',
      }),
    )

  // Выход: сначала дождаться отправки на сервер; что не ушло, останется в очереди до следующего входа.
  const logout = async () => {
    await diary.flushNow()
    onLogout()
  }

  const header = (
    <AppHeader user={user} onLogout={logout} theme={theme} setTheme={setTheme} onWheel={() => setWheelOpen(true)}
      onShare={isSupabaseConfigured ? () => setShareOpen(true) : undefined} />
  )

  if (diary.loading || diary.loadError) {
    return (
      <div className="app">
        {header}
        {diary.loadError ? (
          <Alert variant="destructive" className="my-4">
            <span>Не удалось загрузить</span>
            <Button variant="outline" onClick={diary.retryLoad}>Повторить</Button>
          </Alert>
        ) : (
          <Card asChild className="block mb-4 p-6">
            <main><p className="text-muted-foreground text-[14px]">Загрузка дневника…</p></main>
          </Card>
        )}
      </div>
    )
  }

  return (
    <div className="app">
      {header}

      {!diary.storageOk && (
        <Alert variant="destructive" className="my-4">
          Браузер не разрешает сохранять данные (возможно, приватный режим). Записи пропадут после закрытия страницы.
        </Alert>
      )}

      {diary.storageOk && diary.saveStatus === 'error' && (
        <Alert variant="destructive" className="sticky top-2 z-10 mb-4">
          <span>
            {isSupabaseConfigured
              ? 'Нет связи с сервером. Изменения сохранятся, когда связь появится.'
              : 'Не удалось сохранить изменения: в браузере закончилось место. Всё, что набрано сейчас, пропадёт после закрытия страницы.'}
          </span>
          <Button variant="outline" onClick={diary.retrySave}>Повторить</Button>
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

        <GratitudeList
          items={dayGratitudes}
          onAdd={(text) => diary.addGratitude(selected, text)}
          onDelete={diary.deleteGratitude}
        />

        <Card asChild className="block mb-4 p-6">
          <section aria-labelledby="entries-title">
          <div className="block-head">
            <h2 id="entries-title">Записи дня</h2>
            <Button onClick={addEntry}>
              + Новая запись
            </Button>
          </div>
          {dayEntries.length === 0 ? (
            <p className="empty">В этот день пока нет записей</p>
          ) : (
            <div className="entries">
              {dayEntries.map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  open={openIds.has(entry.id)}
                  onToggle={() => toggle(entry.id)}
                  onChange={(patch) => diary.updateEntry(entry.id, patch)}
                  onDelete={() => diary.deleteEntry(entry.id)}
                  saveStatus={diary.saveStatus}
                  autoFocusSituation={entry.id === focusId}
                  noteMark={myNotes.notesFor(entry.id).length > 0}
                  footer={<TherapistNoteView texts={myNotes.notesFor(entry.id)} />}
                />
              ))}
            </div>
          )}
          </section>
        </Card>
      </main>

      <footer className="app-footer">
        <Button variant="outline" onClick={exportDiary} disabled={isDiaryEmpty}>Скачать копию (JSON)</Button>
        {isDiaryEmpty ? (
          <Button variant="outline" onClick={diary.loadDemo}>Загрузить демо-данные</Button>
        ) : (
          <Button variant="ghost" size="link" className="text-foreground enabled:hover:text-foreground enabled:hover:underline" onClick={clearAll}>Очистить всё</Button>
        )}
        <p className="app-footer-hint">Файл не зашифрован: храните его так же бережно, как сам дневник.</p>
      </footer>

      <EmotionWheelDialog open={wheelOpen} onClose={() => setWheelOpen(false)} />
      {isSupabaseConfigured && <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} />}
    </div>
  )
}

// Без входа дневник недоступен. key по id пользователя: состояние формы не переходит к другому пользователю.
export default function App() {
  const auth = useSession()
  if (auth.loading) return null // проверка сохранённого входа, мгновение
  if (!auth.user) return <AuthScreen onLogin={auth.login} onRegister={auth.register} />
  if (auth.user.role === 'therapist') return <TherapistScreen key={auth.user.id} user={auth.user} onLogout={auth.logout} />
  return <DiaryScreen key={auth.user.id} user={auth.user} onLogout={auth.logout} />
}
