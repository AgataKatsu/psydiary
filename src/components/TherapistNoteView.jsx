import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

// Клиент: открытые заметки психолога под записью, только чтение. Пустого блока нет.
export default function TherapistNoteView({ texts }) {
  if (!texts.length) return null
  return (
    <div className="notes-block">
      {texts.map((text, i) => (
        <Label key={i}>
          <span>Заметка психолога</span>
          <Textarea rows={2} readOnly value={text} />
        </Label>
      ))}
    </div>
  )
}
