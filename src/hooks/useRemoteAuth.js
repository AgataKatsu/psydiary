import { useCallback, useEffect, useState } from 'react'
import { loadProfileUser, signIn, signOut, signUp } from '../lib/authRemote.js'
import { supabase } from '../lib/supabase.js'

// Текущий пользователь из сессии Supabase. Возвращает те же login/register/logout, что и mock-хук, плюс loading.
export function useRemoteAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        const found = data.session ? await loadProfileUser(data.session.user) : null
        if (alive) setUser(found)
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false))
    // Внутри обработчика запросы к Supabase не делаем (может зависнуть): только реагируем на выход.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setUser(null)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const finish = (result) => {
    if (!result.user) return result.error
    setUser(result.user)
    return null
  }
  const login = useCallback(async (email, password) => finish(await signIn(email, password)), [])
  const register = useCallback(
    async (email, password, repeat, extra) => finish(await signUp(email, password, repeat, extra)),
    [],
  )
  const logout = useCallback(async () => {
    await signOut()
    setUser(null)
  }, [])

  return { user, loading, login, register, logout }
}
