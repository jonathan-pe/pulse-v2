import { createContext, useContext, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { cannotHoldBoth } from '@pulse/shared'
import { apiFetch } from '@/lib/api'
import { marketsQueryKey } from '@/hooks/usePicks'

// Self-contained: locked markets drop out of GET /api/markets, so the slip can't look them back up.
export interface StagedPick {
  marketId: string
  outcomeIndex: 0 | 1
  eventId: string
  eventTitle: string
  marketType: 'moneyline' | 'spreads' | 'totals'
  line: string | null
  outcomeName: string
  price: string
  teamLogoUrl?: string | null
  teamColor?: string | null
  tone?: 'win' | 'destructive'
}

interface StagingContextValue {
  staged: Map<string, StagedPick>
  errors: Map<string, string>
  lockedIn: StagedPick[]
  isConfirming: boolean
  stage: (pick: StagedPick) => void
  unstage: (marketId: string) => void
  clearStaged: () => void
  dismissLockedIn: () => void
  confirmAll: () => Promise<void>
}

const StagingContext = createContext<StagingContextValue | null>(null)

export function StagingProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [staged, setStaged] = useState<Map<string, StagedPick>>(new Map())
  const [errors, setErrors] = useState<Map<string, string>>(new Map())
  const [lockedIn, setLockedIn] = useState<StagedPick[]>([])
  const [isConfirming, setIsConfirming] = useState(false)

  function stage(entry: StagedPick) {
    setLockedIn([])
    const rivals = [...staged.values()].filter((other) => cannotHoldBoth(other, entry)).map((other) => other.marketId)
    setErrors((prev) => {
      const next = new Map(prev)
      for (const id of [entry.marketId, ...rivals]) next.delete(id)
      return next
    })
    setStaged((prev) => {
      const next = new Map(prev)
      for (const id of rivals) next.delete(id)
      if (next.get(entry.marketId)?.outcomeIndex === entry.outcomeIndex) {
        next.delete(entry.marketId)
      } else {
        next.set(entry.marketId, entry)
      }
      return next
    })
  }

  function unstage(marketId: string) {
    setStaged((prev) => {
      if (!prev.has(marketId)) return prev
      const next = new Map(prev)
      next.delete(marketId)
      return next
    })
    setErrors((prev) => {
      if (!prev.has(marketId)) return prev
      const next = new Map(prev)
      next.delete(marketId)
      return next
    })
  }

  function clearStaged() {
    setStaged(new Map())
    setErrors(new Map())
  }

  function dismissLockedIn() {
    setLockedIn([])
  }

  // A leg can fail on its own (e.g. its market locked mid-confirm) without blocking the rest.
  async function confirmAll() {
    const entries = [...staged.entries()]
    if (entries.length === 0) return
    setIsConfirming(true)
    const results = await Promise.allSettled(
      entries.map(([marketId, entry]) =>
        apiFetch<{ pick: { priceAtPick: string } }>('/picks', { method: 'POST', body: JSON.stringify({ marketId, outcomeIndex: entry.outcomeIndex }) }),
      ),
    )
    const succeededIds = new Set<string>()
    const confirmed: StagedPick[] = []
    const failedById = new Map<string, string>()
    results.forEach((result, i) => {
      const [marketId, entry] = entries[i]
      if (result.status === 'fulfilled') {
        succeededIds.add(marketId)
        confirmed.push({ ...entry, price: result.value.pick.priceAtPick })
      } else {
        failedById.set(marketId, result.reason instanceof Error ? result.reason.message : 'Could not confirm this pick.')
      }
    })
    // Functional updates so picks staged while this confirm is in flight aren't clobbered.
    setStaged((prev) => {
      if (succeededIds.size === 0) return prev
      const next = new Map(prev)
      for (const id of succeededIds) next.delete(id)
      return next
    })
    setErrors((prev) => {
      const next = new Map(prev)
      for (const id of succeededIds) next.delete(id)
      for (const [id, message] of failedById) next.set(id, message)
      return next
    })
    setLockedIn(confirmed)
    setIsConfirming(false)
    void queryClient.invalidateQueries({ queryKey: marketsQueryKey })
  }

  return (
    <StagingContext.Provider value={{ staged, errors, lockedIn, isConfirming, stage, unstage, clearStaged, dismissLockedIn, confirmAll }}>
      {children}
    </StagingContext.Provider>
  )
}

export function useStaging() {
  const ctx = useContext(StagingContext)
  if (!ctx) throw new Error('useStaging must be used within a StagingProvider')
  return ctx
}
