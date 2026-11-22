import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

export default function GratitudeList({ items, onAdd, onDelete, readOnly = false }) {
  const [text, setText] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const value = text.trim()
    if (!value) return
    onAdd(value)
    setText('')
  }

  return (
    <Card asChild className="block mb-4 p-6">
      <section aria-labelledby="gratitude-title">
        <h2 id="gratitude-title">Благодарности</h2>
        {items.length === 0 ? (
          <p className="empty">Пока нет благодарностей</p>
        ) : (
          <ul className="gratitude-list">
            {items.map((g) => (
              <li key={g.id}>
                <span>{g.text}</span>
                {!readOnly && (
                  <Button
                    variant="ghost"
                    size="link"
                    onClick={() => onDelete(g.id)}
                    aria-label={`Удалить благодарность: ${g.text}`}
                  >
                    ✕
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {!readOnly && <form className="gratitude-form" onSubmit={submit}>
          <Input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Что было приятного сегодня?"
            aria-label="Новая благодарность"
          />
          <Button type="submit" variant="outline" disabled={text.trim() === ''}>Добавить</Button>
        </form>}
      </section>
    </Card>
  )
}
