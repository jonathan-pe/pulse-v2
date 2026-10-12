import { useMarkets } from "@/hooks/usePicks"
import { LEAGUES, SPORTS, type League, type Sport } from "@/lib/sports"

export interface LeagueDirectoryEntry {
  league: League
  volume: number
}

export interface SportGroup {
  sport: Sport
  leagues: LeagueDirectoryEntry[]
}

export function useLeagueDirectory(): SportGroup[] {
  const { data: marketsData } = useMarkets()
  const events = marketsData?.events ?? []

  const volumeByLeague = new Map<string, number>()
  const countByLeague = new Map<string, number>()
  for (const e of events) {
    volumeByLeague.set(e.event.leagueId, (volumeByLeague.get(e.event.leagueId) ?? 0) + Number(e.event.volume))
    countByLeague.set(e.event.leagueId, (countByLeague.get(e.event.leagueId) ?? 0) + 1)
  }

  return SPORTS.map((sport) => ({
    sport,
    leagues: LEAGUES.filter((l) => l.sport === sport.id && (countByLeague.get(l.id) ?? 0) > 0).map((league) => ({
      league,
      volume: volumeByLeague.get(league.id) ?? 0,
    })),
  })).filter((group): group is SportGroup => group.leagues.length > 0)
}
