import { useState } from 'react'
import { STATUS_LABEL, TEXT_FIELDS, getStatus } from '../lib/entries.js'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const SAVE_LABEL = { saved: 'Сохранено', saving: 'Сохранение…', error: 'Не удалось сохранить' }

// Время нельзя оставить пустым: пока поле не дописано, держим черновик у себя, а в запись пишем только полное значение.
function TimeField({ value, onCommit }) {
  const [draft, setDraft] = useState(value)
  return (
    <Input
      type="time"
      className="w-auto"
      value={draft}
      required
      onChange={(e) => {
        setDraft(e.target.value)
        if (e.target.value) onCommit(e.target.value)
      }}
      onBlur={() => !draft && setDraft(value)}
    />
  )
}

export default function EntryCard({ entry, open, onToggle, onChange, onDelete, saveStatus, autoFocusSituation, readOnly = false, noteMark = false, footer = null }) {
  const [confirming, setConfirming] = useState(false)
  const status = getStatus(entry)
  const title = entry.situation.trim() || 'Без описания'

  return (
    <Collapsible asChild open={open} onOpenChange={onToggle}>
      <article className={`entry status-${status}${open ? ' is-open' : ''}`}>
        <header className="entry-head">
          <CollapsibleTrigger className="entry-toggle">
            <span className="entry-caret" aria-hidden="true">{open ? '▾' : '▸'}</span>
            <span className="entry-time">{entry.time || '—:—'}</span>
            <span className={`entry-title${entry.situation.trim() ? '' : ' is-muted'}`}>{title}</span>
          </CollapsibleTrigger>
          {noteMark && <span className="note-mark">Есть заметка психолога</span>}
          <Badge variant={status}>{STATUS_LABEL[status]}</Badge>
          <span
            className={`mark mark-${status === 'done' ? 'plus' : 'minus'}`}
            aria-label={status === 'done' ? 'Заполнена' : 'Не заполнена'}
            title={status === 'done' ? 'Заполнена' : 'Не заполнена'}
          >
            {status === 'done' ? '+' : '−'}
          </span>
          {readOnly ? null : confirming ? (
            <span className="confirm" role="alertdialog" aria-label="Подтверждение удаления">
              Удалить запись?
              <Button variant="destructive" onClick={onDelete}>Удалить</Button>
              <Button variant="outline" onClick={() => setConfirming(false)}>Отмена</Button>
            </span>
          ) : (
            <Button variant="ghost" size="link" onClick={() => setConfirming(true)}>
              Удалить
            </Button>
          )}
        </header>

        <CollapsibleContent className="entry-body">
          <Label>
            <span>Время</span>
            {readOnly ? <span className="entry-time">{entry.time}</span> : <TimeField value={entry.time} onCommit={(time) => onChange({ time })} />}
          </Label>
          {TEXT_FIELDS.map((f) => (
            <Label key={f.key}>
              <span>{f.label}</span>
              <Textarea
                rows={2}
                autoFocus={autoFocusSituation && f.key === 'situation'}
                value={entry[f.key]}
                readOnly={readOnly}
                onChange={readOnly ? undefined : (e) => onChange({ [f.key]: e.target.value })}
              />
            </Label>
          ))}
          {readOnly ? null : <div className="entry-actions">
            <Button
              variant="outline"
              onClick={() => onChange({ statusOverride: status === 'done' ? 'not_done' : 'done' })}
            >
              {status === 'done' ? 'Отметить незаполненной' : 'Отметить заполненной'}
            </Button>
            <span className={`save-state save-${saveStatus}`} role="status">{SAVE_LABEL[saveStatus]}</span>
          </div>}
          {footer}
        </CollapsibleContent>
      </article>
    </Collapsible>
  )
}
