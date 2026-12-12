// Сценарии на своём компьютере и в CI: приложение запускается в режиме mock (пустые ключи),
// боевая база не используется. Smoke-тест опубликованной версии: playwright.smoke.config.js.
import { defineConfig } from '@playwright/test'

const PORT = 5190

export default defineConfig({
  testDir: 'e2e',
  testMatch: 'scenario.spec.js',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: `http://localhost:${PORT}`, locale: 'ru-RU', trace: 'retain-on-failure' },
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' },
    reuseExistingServer: false,
  },
})
