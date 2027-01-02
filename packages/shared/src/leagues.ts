const SPORTS = [
  { id: 'basketball', label: 'Basketball' },
  { id: 'football', label: 'Football' },
  { id: 'hockey', label: 'Hockey' },
  { id: 'baseball', label: 'Baseball' },
] as const

// `id` doubles as Polymarket's tag slug. A new league also needs seeding and a row in .github/workflows/ingest.yml.
export const LEAGUES = [
  { id: 'nba', label: 'NBA', sport: 'basketball' },
  { id: 'nfl', label: 'NFL', sport: 'football' },
  { id: 'nhl', label: 'NHL', sport: 'hockey' },
  { id: 'mlb', label: 'MLB', sport: 'baseball' },
  { id: 'wnba', label: 'WNBA', sport: 'basketball' },
] as const satisfies { id: string; label: string; sport: (typeof SPORTS)[number]['id'] }[]

export type League = (typeof LEAGUES)[number]

export function findSport(id: string) {
  return SPORTS.find((s) => s.id === id)
}

export function findLeague(id: string) {
  return LEAGUES.find((l) => l.id === id)
}
