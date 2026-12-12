// Smoke-тест опубликованной версии: вход тестовым аккаунтом, запись доходит до сервера и читается
// после перезагрузки, затем тест удаляет только свою запись.
import { test, expect } from '@playwright/test'

const { SMOKE_URL, SMOKE_TEST_EMAIL, SMOKE_TEST_PASSWORD } = process.env

const saved = (page, method) =>
  page.waitForResponse((r) => r.url().includes('/rest/v1/entries') && r.request().method() === method && r.ok())

test('вход, сохранение записи на сервере, удаление', async ({ page }) => {
  expect(Boolean(SMOKE_URL && SMOKE_TEST_EMAIL && SMOKE_TEST_PASSWORD), 'не заданы SMOKE_URL, SMOKE_TEST_EMAIL, SMOKE_TEST_PASSWORD').toBe(true)
  const marker = `smoke-проверка ${Date.now()}`

  await test.step('вход', async () => {
    await page.goto('/')
    await page.getByLabel('Email').fill(SMOKE_TEST_EMAIL)
    await page.getByLabel('Пароль', { exact: true }).fill(SMOKE_TEST_PASSWORD)
    await page.getByRole('button', { name: 'Войти' }).click()
    await expect(page.getByRole('button', { name: '+ Новая запись' })).toBeVisible()
  })

  await test.step('новая запись доходит до сервера', async () => {
    await page.getByRole('button', { name: '+ Новая запись' }).click()
    const sent = page.waitForResponse(
      (r) => r.url().includes('/rest/v1/entries') && r.ok() && (r.request().postData() ?? '').includes(marker),
    )
    await page.getByLabel('Ситуация').fill(marker)
    await sent
  })

  const card = page.getByRole('article').filter({ hasText: marker })

  await test.step('запись на месте после перезагрузки', async () => {
    await page.reload()
    await expect(card).toBeVisible()
  })

  await test.step('удаление своей записи', async () => {
    await card.getByRole('button', { name: 'Удалить' }).click()
    const deleted = saved(page, 'DELETE')
    await card.getByRole('alertdialog').getByRole('button', { name: 'Удалить' }).click()
    await deleted
    await page.reload()
    await expect(page.getByRole('button', { name: '+ Новая запись' })).toBeVisible()
    await expect(card).toHaveCount(0)
  })
})
