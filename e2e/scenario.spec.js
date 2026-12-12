// Основной сценарий в режиме mock: вход, новая запись, сохранение, перезагрузка. Данные вымышленные.
import { test, expect } from '@playwright/test'

const PASSWORD = 'demo-password-1'

async function register(page, email) {
  await page.goto('/')
  await page.getByRole('tab', { name: 'Регистрация' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(PASSWORD)
  await page.getByLabel('Повторите пароль').fill(PASSWORD)
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click()
}

test('новая запись сохраняется и остаётся после перезагрузки', async ({ page }) => {
  await register(page, 'demo@example.com')
  await page.getByRole('button', { name: '+ Новая запись' }).click()
  await page.getByLabel('Ситуация').fill('Спор с коллегой Мариной про сроки проекта')
  await expect(page.getByRole('status').filter({ hasText: 'Сохранено' })).toBeVisible()
  await page.reload()

  const card = page.getByRole('article')
  await expect(card).toContainText('Спор с коллегой Мариной')
  await expect(card).toContainText('в процессе')
})

test('второй пользователь не видит записи первого', async ({ page }) => {
  await register(page, 'first@example.com')
  await page.getByRole('button', { name: '+ Новая запись' }).click()
  await page.getByLabel('Ситуация').fill('Личная запись первого')
  await page.getByRole('button', { name: 'Выйти' }).click()

  await register(page, 'second@example.com')
  await expect(page.getByText('В этот день пока нет записей')).toBeVisible()
  await expect(page.getByText('Личная запись первого')).toHaveCount(0)
})

test('ошибка входа: неверный пароль не открывает дневник', async ({ page }) => {
  await register(page, 'demo@example.com')
  await page.getByRole('button', { name: 'Выйти' }).click()
  await page.getByLabel('Email').fill('demo@example.com')
  await page.getByLabel('Пароль', { exact: true }).fill('wrong-password')
  await page.getByRole('button', { name: 'Войти' }).click()

  await expect(page.getByText('Неверный email или пароль')).toBeVisible()
  await expect(page.getByRole('button', { name: '+ Новая запись' })).toHaveCount(0)
})
