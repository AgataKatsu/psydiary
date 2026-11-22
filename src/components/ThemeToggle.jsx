import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const OPTIONS = [
  ['light', 'Светлая', 'Светлая тема'],
  ['dark', 'Тёмная', 'Тёмная тема'],
  ['system', 'Авто', 'Как в системе'],
]

export default function ThemeToggle({ value, onChange, className }) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => next && onChange(next)} // повторный клик по выбранному пункту выбор не снимает
      aria-label="Тема оформления"
      className={className}
    >
      {OPTIONS.map(([key, label, hint]) => (
        <ToggleGroupItem key={key} value={key} title={hint}>
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
