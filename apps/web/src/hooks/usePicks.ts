import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiFetch, type EventWithMarkets, type ListMyPicksResponse, type PicksAnalytics } from '@/lib/api'
import { myPicksAnalyticsSearchToQueryString, myPicksSearchToQueryString, type MyPicksSearch } from '@/lib/picks-search'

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
