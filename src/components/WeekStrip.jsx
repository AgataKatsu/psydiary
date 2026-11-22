import { WEEKDAYS_SHORT, dayNumber, formatWeekRange, weekDays } from '../lib/dates.js'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

export default function WeekStrip({ selected, today, onSelect, onPrevWeek, onNextWeek, onToday }) {
  const days = weekDays(selected)

  return (
    <section className="week" aria-label="Неделя">
      <div className="week-nav">
        <Button variant="outline" onClick={onPrevWeek} aria-label="Предыдущая неделя">←</Button>
        <span className="week-label">{formatWeekRange(days)}</span>
        <Button variant="outline" onClick={onNextWeek} aria-label="Следующая неделя">→</Button>
        <Button variant="outline" className="week-today" onClick={onToday}>Сегодня</Button>
      </div>
      <Tabs value={selected} onValueChange={onSelect}>
        <TabsList aria-label="Дни недели">
          {days.map((iso, i) => (
            <TabsTrigger
              key={iso}
              value={iso}
              aria-controls="day-panel" // содержимое дня лежит ниже, в <main id="day-panel">
              aria-current={iso === today ? 'date' : undefined}
              className={iso === today ? 'border-2 border-primary' : undefined}
            >
              <span className="day-name">{WEEKDAYS_SHORT[i]}</span>
              <span className="day-num">{dayNumber(iso)}</span>
              {iso === today && <span className="day-flag">сегодня</span>}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </section>
  )
}
