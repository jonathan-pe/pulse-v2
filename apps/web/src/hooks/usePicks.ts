import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch, type EventWithMarkets, type ListMyPicksResponse, type PicksAnalytics, type PicksStats } from '@/lib/api'
import { RECENT_FORM_COUNT, myPicksAnalyticsSearchToQueryString, myPicksSearchToQueryString, type MyPicksSearch } from '@/lib/picks-search'

export const marketsQueryKey = ['markets'] as const

export function useMarkets(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: marketsQueryKey,
    queryFn: () => apiFetch<{ events: EventWithMarkets[] }>('/markets'),
    enabled: options.enabled,
  })
}

export function useMyPicks(search: MyPicksSearch) {
  return useQuery({
    queryKey: ['my-picks', search],
    queryFn: () => apiFetch<ListMyPicksResponse>(`/picks?${myPicksSearchToQueryString(search)}`),
    placeholderData: keepPreviousData,
  })
}

export function useMyPicksAnalytics(search: MyPicksSearch) {
  const { league, marketType, from, to } = search
  return useQuery({
    queryKey: ['my-picks-analytics', { league, marketType, from, to }],
    queryFn: () => apiFetch<PicksAnalytics>(`/picks/analytics?${myPicksAnalyticsSearchToQueryString(search)}`),
    placeholderData: keepPreviousData,
  })
}

export function useRecentForm(): { stats: PicksStats; points: number[] } | null {
  const { user } = useAuth()
  const { data } = useQuery({
    queryKey: ['recent-form', user?.id],
    queryFn: () => apiFetch<ListMyPicksResponse>(`/picks?status=won,lost&sort=date:desc&limit=${RECENT_FORM_COUNT}`),
    enabled: !!user,
  })
  if (!user || !data) return null
  return { stats: data.stats, points: data.picks.map((p) => p.points ?? 0).reverse() }
}
