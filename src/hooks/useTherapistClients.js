import { useCallback, useEffect, useRef, useState } from 'react'
import { listTherapistClients, redeemShare } from '../lib/sharesApi.js'
import { subscribeShares } from '../lib/realtime.js'

// Психолог: клиенты с активным доступом, ввод кода. Если клиент отозвал доступ, он пропадает из списка (по Realtime),
// а в notices появляется сообщение с именем, запомненным, пока доступ был активен (после отзыва имя уже не видно).
export function useTherapistClients() {
  const [clients, setClients] = useState([])
  const [notices, setNotices] = useState([]) // [{ clientId, name }]
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const alive = useRef(true)
  const known = useRef(new Map()) // clientId -> имя
  const current = useRef(new Set())

  const reload = useCallback(async () => {
    try {
      const list = await listTherapistClients()
      if (!alive.current) return
      const ids = new Set(list.map((c) => c.clientId))
      const gone = [...current.current].filter((id) => !ids.has(id))
      if (gone.length) {
        setNotices((prev) => [
          ...prev.filter((n) => !gone.includes(n.clientId)),
          ...gone.map((id) => ({ clientId: id, name: known.current.get(id) || 'Клиент' })),
        ])
      }
      list.forEach((c) => known.current.set(c.clientId, c.name))
      // клиент снова получил доступ: старое сообщение об отзыве не нужно
      setNotices((prev) => prev.filter((n) => !ids.has(n.clientId)))
      current.current = ids
      setClients(list)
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

  const redeem = useCallback(
    async (code) => {
      const result = await redeemShare(code)
      if (!result.error) await reload()
      return result
    },
    [reload],
  )

  const dismissNotice = useCallback((clientId) => setNotices((prev) => prev.filter((n) => n.clientId !== clientId)), [])

  return { clients, notices, loading, loadError, redeem, dismissNotice, retry: reload }
}
