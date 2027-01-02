import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { ListPicksResponse, MarketsResponse, PickResult, PicksAnalytics, PicksStats } from '@pulse/schemas'
import { LEAGUES, type League } from '@pulse/shared'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch } from '@/lib/api'
import { toQueryString, type MyPicksSearch } from '@/lib/picks-search'

export const RECENT_FORM_COUNT = 14
const MARKETS_REFRESH_MS = 5 * 60 * 1000

export const marketsQueryKey = ['markets'] as const

export function useMarkets() {
  return useQuery({
    queryKey: marketsQueryKey,
    queryFn: () => apiFetch<MarketsResponse>('/markets'),
    refetchInterval: MARKETS_REFRESH_MS,
  })
}

export function useOpenLeagues(): League[] {
  const { data } = useMarkets()
  const openIds = new Set(data?.events.map((e) => e.event.leagueId))
  return LEAGUES.filter((l) => openIds.has(l.id))
}

export function useMyPicks(search: MyPicksSearch) {
  return useQuery({
    queryKey: ['my-picks', search],
    queryFn: () => apiFetch<ListPicksResponse>(`/picks?${toQueryString(search)}`),
    placeholderData: keepPreviousData,
  })
}

// Keyed without the table-only params, so changing status, page or sort doesn't refetch.
export function useMyPicksAnalytics({ league, marketType, from, to }: MyPicksSearch) {
  const filter = { league, marketType, from, to }
  return useQuery({
    queryKey: ['my-picks-analytics', filter],
    queryFn: () => apiFetch<PicksAnalytics>(`/picks/analytics?${toQueryString(filter)}`),
    placeholderData: keepPreviousData,
  })
}

const fetchSettled = (limit: number) => apiFetch<ListPicksResponse>(`/picks?status=won,lost&limit=${limit}`)

export function useRecentForm(): { stats: PicksStats; points: number[] } | null {
  const { user } = useAuth()
  const { data } = useQuery({
    queryKey: ['recent-form', user?.id],
    queryFn: () => fetchSettled(RECENT_FORM_COUNT),
    enabled: !!user,
  })
  if (!user || !data || data.picks.length === 0) return null
  return { stats: data.stats, points: data.picks.map((p) => p.points ?? 0).reverse() }
}

export function useRecentlySettled(since: number): PickResult[] {
  const { data } = useQuery({
    queryKey: ['my-picks', 'recently-settled'],
    queryFn: () => fetchSettled(50),
  })
  return (data?.picks ?? []).filter(({ pick }) => pick.settledAt !== null && Date.parse(pick.settledAt) > since)
}
