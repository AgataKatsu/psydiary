// Smoke-тест опубликованной версии. Нужны SMOKE_URL, SMOKE_TEST_EMAIL, SMOKE_TEST_PASSWORD
// (отдельный тестовый аккаунт клиента с вымышленными данными). Значения в код и журнал не пишем.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  testMatch: 'smoke.spec.js',
  reporter: [['list']], // без HTML-отчёта и трассировки: в них попали бы пароль и токен
  retries: 1,
  use: { baseURL: process.env.SMOKE_URL, locale: 'ru-RU', trace: 'off', screenshot: 'off', video: 'off' },
})
