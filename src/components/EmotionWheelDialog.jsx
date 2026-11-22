import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export default function EmotionWheelDialog({ open, onClose }) {
  const openerRef = useRef(null) // кнопка, из которой открыли окно: туда возвращаем фокус при закрытии

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        onOpenAutoFocus={() => { openerRef.current = document.activeElement }}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          openerRef.current?.focus?.()
        }}
      >
        <DialogHeader className="mb-3">
          <DialogTitle>Памятка эмоций и ощущений</DialogTitle>
          <DialogClose asChild>
            <Button variant="outline" aria-label="Закрыть">✕</Button>
          </DialogClose>
        </DialogHeader>
        <img
          src={`${import.meta.env.BASE_URL}emotion-wheel.png`}
          alt="Колесо эмоций"
          className="wheel-img"
        />
      </DialogContent>
    </Dialog>
  )
}
