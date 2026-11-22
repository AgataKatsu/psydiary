import { useState } from 'react'
import { useShares } from '../hooks/useShares.js'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

const fmt = (iso) =>
  new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

function ShareBody() {
  const s = useShares()
  const [confirmId, setConfirmId] = useState(null)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(s.newCode.code)
      setCopied(true)
    } catch {
      setCopied(false) // код виден на экране, можно скопировать вручную
    }
  }

  return (
    <div className="share-body">
      <p className="share-note">
        Психолог видит ваши записи и благодарности только для чтения, пока вы не отзовёте доступ. Создайте код и передайте его психологу: он действует 48 часов и подходит один раз.
      </p>

      {s.newCode ? (
        <div className="share-code-box">
          <Input readOnly value={s.newCode.code} aria-label="Код приглашения" className="share-code" onFocus={(e) => e.target.select()} />
          <Button variant="outline" onClick={copy}>{copied ? 'Скопировано' : 'Копировать'}</Button>
          <span className="share-hint">Действует до {fmt(s.newCode.expiresAt)}. Код показан один раз: после закрытия окна его не увидеть, придётся создать новый.</span>
        </div>
      ) : (
        <Button onClick={() => { setCopied(false); s.create() }} disabled={s.busy}>Создать код</Button>
      )}

      {s.actionError && <Alert variant="destructive">{s.actionError}</Alert>}

      <h3 className="share-sub">Доступы</h3>
      {s.loadError ? (
        <Alert variant="destructive">
          <span>Не удалось загрузить</span>
          <Button variant="outline" onClick={s.retry}>Повторить</Button>
        </Alert>
      ) : s.loading ? (
        <p className="share-hint">Загрузка…</p>
      ) : s.shares.length === 0 ? (
        <p className="empty">Доступ никому не выдан</p>
      ) : (
        <ul className="share-list">
          {s.shares.map((sh) => {
            const expired = sh.status === 'pending' && new Date(sh.expiresAt) < new Date()
            return (
              <li key={sh.id} className="share-row">
                <span className="share-name">
                  {sh.status === 'active' ? sh.therapistName || 'Психолог' : expired ? 'Код истёк' : `Код ждёт ввода до ${fmt(sh.expiresAt)}`}
                </span>
                <Badge variant={sh.status === 'active' ? 'done' : 'empty'}>{sh.status === 'active' ? 'активен' : expired ? 'истёк' : 'ждёт ввода'}</Badge>
                {confirmId === sh.id ? (
                  <span className="confirm" role="alertdialog" aria-label="Подтверждение отзыва">
                    {sh.status === 'active' ? 'Отозвать доступ?' : 'Отозвать код?'}
                    <Button variant="destructive" onClick={() => { setConfirmId(null); s.revoke(sh.id) }}>Отозвать</Button>
                    <Button variant="outline" onClick={() => setConfirmId(null)}>Отмена</Button>
                  </span>
                ) : (
                  <Button variant="ghost" size="link" onClick={() => setConfirmId(sh.id)}>
                    {sh.status === 'active' ? 'Отозвать доступ' : 'Отозвать'}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default function ShareDialog({ open, onClose }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader className="mb-3">
          <DialogTitle>Поделиться дневником</DialogTitle>
          <DialogClose asChild>
            <Button variant="outline" aria-label="Закрыть">✕</Button>
          </DialogClose>
        </DialogHeader>
        {open && <ShareBody />}
      </DialogContent>
    </Dialog>
  )
}
