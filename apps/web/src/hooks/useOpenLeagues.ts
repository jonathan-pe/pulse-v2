import { useMarkets } from "@/hooks/usePicks"
import { LEAGUES, type League } from "@/lib/sports"

export function useOpenLeagues(): League[] {
  const { data } = useMarkets()
  const openIds = new Set(data?.events.map((e) => e.event.leagueId))
  return LEAGUES.filter((l) => openIds.has(l.id))
}
