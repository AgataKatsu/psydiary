import { useCallback, useState } from 'react'
import { findUser, login as doLogin, register as doRegister } from '../lib/auth.js'
import { clearSession, loadSession, saveSession } from '../lib/storage.js'

// Текущий пользователь из сессии. Сессия без существующего пользователя игнорируется.
export function useAuth() {
  const [user, setUser] = useState(() => {
    const session = loadSession()
    const found = session ? findUser(session.userId) : null
    if (session && !found) clearSession()
    return found
  })

  const finish = (result) => {
    if (!result.user) return result.error
    if (!saveSession(result.user.id)) return 'Не удалось сохранить вход: браузер не разрешает сохранять данные'
    setUser(result.user)
    return null
  }

  // Возвращают текст ошибки или null.
  const login = useCallback(async (email, password) => finish(await doLogin(email, password)), [])
  const register = useCallback(async (email, password, repeat) => finish(await doRegister(email, password, repeat)), [])
  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  return { user, login, register, logout }
}
