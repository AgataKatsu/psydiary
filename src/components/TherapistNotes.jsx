import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'

const FIELDS = [
  { visible: true, label: 'Для клиента', hint: 'клиент видит текст сразу' },
  { visible: false, label: 'Только мне', hint: 'клиент не видит' },
]
const STATUS_TEXT = { saved: 'Сохранено', saving: 'Сохранение…', error: 'Не сохранено', denied: 'Не сохранено: доступ закрыт' }

// Психолог: два поля заметок к записи клиента (DESIGN.md, «Заметки психолога»). Сохраняются сами; видимость передана подписями.
export default function TherapistNotes({ entryId, notes }) {
  return (
    <div className="notes-block">
      <h3 className="notes-title">Заметки психолога</h3>
      {FIELDS.map((f) => {
        const st = notes.statusOf(entryId, f.visible)
        return (
          <Label key={f.label}>
            <span>
              {f.label} <span className="notes-hint">({f.hint})</span>
            </span>
            <Textarea
              rows={2}
              value={notes.textOf(entryId, f.visible)}
              onChange={(e) => notes.setText(entryId, f.visible, e.target.value)}
              onBlur={notes.flush}
            />
            <span className="notes-state">
              <span className={`save-state${st === 'error' || st === 'denied' ? ' save-error' : ''}`} role="status">{STATUS_TEXT[st]}</span>
              {st === 'error' && <Button variant="outline" onClick={notes.retry}>Повторить</Button>}
            </span>
          </Label>
        )
      })}
    </div>
  )
}
