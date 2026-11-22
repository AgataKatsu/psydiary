import { useEffect, useState } from 'react'
import { loadTheme, saveTheme } from '../lib/storage.js'

const DARK_QUERY = '(prefers-color-scheme: dark)'

// Ставит на <html> data-theme="light" или "dark"; выбор «system» берёт настройку системы.
export function applyTheme(choice) {
  const dark = choice === 'dark' || (choice === 'system' && window.matchMedia(DARK_QUERY).matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState(loadTheme)

  useEffect(() => {
    applyTheme(theme)
    saveTheme(theme)
    if (theme !== 'system') return undefined
    // При выборе «Авто» следим за сменой темы в системе.
    const mq = window.matchMedia(DARK_QUERY)
    const onChange = () => applyTheme('system')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme])

  return [theme, setTheme]
}
