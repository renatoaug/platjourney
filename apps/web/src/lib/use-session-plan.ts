/** The active session route on one PSN list, refreshed after each sync; null when there is none
 * (or for a game outside the library, which has no list). */
import { useEffect, useState } from 'react'
import { useApp } from '../app/app-state'
import type { SessionPlan } from '../components/plan'
import { api } from './api'

export function useSessionPlan(np: string) {
  const { syncedAt } = useApp()
  const [plan, setPlan] = useState<SessionPlan | null>(null)
  const synced = syncedAt?.getTime()
  // biome-ignore lint/correctness/useExhaustiveDependencies: `synced` is the trigger, not an input
  useEffect(() => {
    if (!np) return
    let live = true
    api<{ plan: SessionPlan | null }>(`/api/plan?np=${encodeURIComponent(np)}`)
      .then((r) => live && setPlan(r.plan?.status === 'active' ? r.plan : null))
      .catch(() => live && setPlan(null))
    return () => {
      live = false
    }
  }, [np, synced])
  return plan
}
