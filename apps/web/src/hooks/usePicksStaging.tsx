import { createContext, useContext, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { CreatePickResponse } from '@pulse/schemas'
import { cannotHoldBoth, type MarketType } from '@pulse/shared'
import { marketsQueryKey } from '@/hooks/usePicks'
import { apiFetch } from '@/lib/api'

// Self-contained: locked markets drop out of GET /api/markets, so the slip can't look them back up.
export interface StagedPick {
  marketId: string
  outcomeIndex: 0 | 1
  eventId: string
  eventTitle: string
  marketType: MarketType
  outcomeName: string
  price: string
  teamColor: string | null
  error?: string
}

type Staged = ReadonlyMap<string, StagedPick>

interface StagingContextValue {
  staged: Staged
  lockedIn: StagedPick[]
  isConfirming: boolean
  stage: (pick: StagedPick) => void
  unstage: (marketId: string) => void
  clearStaged: () => void
  dismissLockedIn: () => void
  confirmAll: () => Promise<void>
}

const StagingContext = createContext<StagingContextValue | null>(null)

function toggle(staged: Staged, entry: StagedPick): Staged {
  const next = new Map([...staged].filter(([, other]) => !cannotHoldBoth(other, entry)))
  if (next.get(entry.marketId)?.outcomeIndex === entry.outcomeIndex) next.delete(entry.marketId)
  else next.set(entry.marketId, entry)
  return next
}

async function submitPick(entry: StagedPick): Promise<StagedPick> {
  const { marketId, outcomeIndex } = entry
  try {
    const { pick } = await apiFetch<CreatePickResponse>('/picks', { method: 'POST', body: JSON.stringify({ marketId, outcomeIndex }) })
    return { ...entry, price: pick.priceAtPick, error: undefined }
  } catch (error) {
    return { ...entry, error: error instanceof Error ? error.message : 'Could not confirm this pick.' }
  }
}

export function StagingProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [staged, setStaged] = useState<Staged>(new Map())
  const [lockedIn, setLockedIn] = useState<StagedPick[]>([])
  const [isConfirming, setIsConfirming] = useState(false)

  function stage(entry: StagedPick) {
    setLockedIn([])
    setStaged((prev) => toggle(prev, entry))
  }

  function unstage(marketId: string) {
    setStaged((prev) => new Map([...prev].filter(([id]) => id !== marketId)))
  }

  // A pick can fail on its own (e.g. its market locked mid-confirm) without blocking the rest.
  async function confirmAll() {
    setIsConfirming(true)
    const results = await Promise.all([...staged.values()].map(submitPick))
    // Updates the latest state, so picks staged while this confirm was in flight are kept.
    setStaged((prev) => {
      const next = new Map(prev)
      for (const result of results) {
        if (next.get(result.marketId)?.outcomeIndex !== result.outcomeIndex) continue
        if (result.error) next.set(result.marketId, result)
        else next.delete(result.marketId)
      }
      return next
    })
    setLockedIn(results.filter((result) => !result.error))
    setIsConfirming(false)
    void queryClient.invalidateQueries({ queryKey: marketsQueryKey })
  }

  return (
    <StagingContext.Provider
      value={{
        staged,
        lockedIn,
        isConfirming,
        stage,
        unstage,
        clearStaged: () => setStaged(new Map()),
        dismissLockedIn: () => setLockedIn([]),
        confirmAll,
      }}
    >
      {children}
    </StagingContext.Provider>
  )
}

export function useStaging() {
  const ctx = useContext(StagingContext)
  if (!ctx) throw new Error('useStaging must be used within a StagingProvider')
  return ctx
}
