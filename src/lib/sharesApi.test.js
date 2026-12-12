import { describe, it, expect, vi } from 'vitest'

let reply
vi.mock('./supabase.js', () => ({ supabase: { rpc: async () => reply } }))

const { redeemShare } = await import('./sharesApi.js')

describe('ввод кода приглашения', () => {
  it('верный код: id и имя клиента', async () => {
    reply = { data: { client_id: 'c1', display_name: 'Анна Тестова' }, error: null }
    expect(await redeemShare('AAAAA-BBBBB')).toEqual({ clientId: 'c1', name: 'Анна Тестова' })
  })

  it('неверный код: понятный текст, а не «подключён»', async () => {
    reply = { data: { error: 'invalid_code' }, error: null }
    expect((await redeemShare('00000-00000')).error).toContain('Код не подходит')
  })

  it('пограничный случай: превышен лимит попыток', async () => {
    reply = { data: { error: 'too_many_attempts' }, error: null }
    expect((await redeemShare('00000-00000')).error).toContain('через 15 минут')
  })
})
