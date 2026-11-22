const LABEL = {
  live: 'онлайн-обновление',
  connecting: 'подключаюсь…',
  offline: 'нет связи, переподключаюсь',
}

// Состояние Realtime: точка плюс подпись (цвет только усиливает).
export default function SyncIndicator({ status }) {
  return (
    <span className={`sync sync-${status}`} role="status">
      <span className="sync-dot" aria-hidden="true" />
      {LABEL[status]}
    </span>
  )
}
