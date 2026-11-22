import { useCallback, useEffect, useRef, useState } from 'react'
import { createShareCode, listClientShares, revokeShare } from '../lib/sharesApi.js'
import { subscribeShares } from '../lib/realtime.js'

// Клиент: свои доступы (ждущие коды и активные), создание кода, отзыв. Обновляется по Realtime (психолог ввёл код, доступ отозван).
export function useShares() {
  const [shares, setShares] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [newCode, setNewCode] = useState(null) // { code, expiresAt }: виден один раз, пока окно открыто
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const alive = useRef(true)

  const reload = useCallback(async () => {
    try {
      const list = await listClientShares()
      if (!alive.current) return
      setShares(list)
      setLoadError(false)
    } catch {
      if (alive.current) setLoadError(true)
    } finally {
      if (alive.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    alive.current = true
    reload()
    const unsubscribe = subscribeShares(() => reload())
    return () => {
      alive.current = false
      unsubscribe()
    }
  }, [reload])

  const create = useCallback(async () => {
    setBusy(true)
    setActionError('')
    const result = await createShareCode()
    if (!alive.current) return
    setBusy(false)
    if (result.error) return setActionError(result.error)
    setNewCode(result)
    reload()
  }, [reload])

  const revoke = useCallback(
    async (id) => {
      setActionError('')
      const error = await revokeShare(id)
      if (!alive.current) return
      if (error) setActionError(error)
      else setNewCode(null)
      reload()
    },
    [reload],
  )

  return { shares, loading, loadError, newCode, actionError, busy, create, revoke, retry: reload }
}
