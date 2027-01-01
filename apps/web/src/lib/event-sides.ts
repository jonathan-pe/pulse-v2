import type { EventWithMarkets, MarketWithPick, TeamSummary } from "@/lib/api"

// Signed relative to outcome 0 of its own market; the paired outcome carries the opposite sign.
function formatSpreadTopLabel(market: MarketWithPick, outcomeIndex: 0 | 1): string {
  if (market.line === null) return ""
  const n = Number(market.line)
  const signed = outcomeIndex === 0 ? n : -n
  return signed > 0 ? `+${signed}` : `−${Math.abs(signed)}`
}

function formatTotalTopLabel(market: MarketWithPick, label: "Over" | "Under"): string {
  if (market.line === null) return label
  return `${label} ${market.line}`
}

export function formatGameTime(iso: string, showDay: boolean): string {
  const date = new Date(iso)
  const isToday = date.toDateString() === new Date().toDateString()
  return date.toLocaleString(undefined, {
    weekday: showDay && !isToday ? "short" : undefined,
    hour: "numeric",
    minute: "2-digit",
  })
}

function pickDefaultLine(lines: MarketWithPick[]): MarketWithPick | undefined {
  if (lines.length === 0) return undefined
  const sorted = [...lines].sort((a, b) => Number(b.volume) - Number(a.volume))
  return sorted.find((m) => m.yourPick) ?? sorted[0]
}

// Outcome order differs across market types, so prices are matched by outcome name, never index.
function findOutcomeIndex(market: MarketWithPick | undefined, name: string): 0 | 1 | undefined {
  if (!market) return undefined
  if (market.outcomeAName === name) return 0
  if (market.outcomeBName === name) return 1
  return undefined
}

export type MarketType = MarketWithPick["marketType"]

export interface Outcome {
  market: MarketWithPick
  outcomeIndex: 0 | 1
  eventId: string
  eventTitle: string
  label: string
  topLabel?: string
  teamName?: string
  accentColor?: string | null
  teamLogoUrl?: string | null
  tone?: "win" | "destructive"
}

export interface Side {
  team: TeamSummary
  outcomes: Record<MarketType, Outcome | undefined>
}

export function buildSides({ event, markets }: EventWithMarkets): [Side, Side] {
  const moneyline = markets.find((m) => m.marketType === "moneyline")
  const spread = pickDefaultLine(markets.filter((m) => m.marketType === "spreads"))
  const total = pickDefaultLine(markets.filter((m) => m.marketType === "totals"))

  // Totals outcomes are Over/Under, so they never carry team identity.
  const identitySource = moneyline ?? spread
  const teamNames = [
    identitySource?.outcomeAName ?? event.teamA.name,
    identitySource?.outcomeBName ?? event.teamB.name,
  ] as const

  function buildSide(row: 0 | 1): Side {
    const team = row === 0 ? event.teamA : event.teamB
    const teamName = teamNames[row]
    const totalName = row === 0 ? "Over" : "Under"
    const shared = { eventId: event.id, eventTitle: event.title }
    const teamIdentity = { accentColor: team.color, teamLogoUrl: team.logoUrl }

    const moneylineIndex = findOutcomeIndex(moneyline, teamName)
    const spreadIndex = findOutcomeIndex(spread, teamName)
    const totalIndex = findOutcomeIndex(total, totalName)
    const spreadLabel = spread && spreadIndex !== undefined ? formatSpreadTopLabel(spread, spreadIndex) : ""
    const totalLabel = total ? formatTotalTopLabel(total, totalName) : ""

    return {
      team,
      outcomes: {
        moneyline:
          moneyline && moneylineIndex !== undefined
            ? { ...shared, ...teamIdentity, market: moneyline, outcomeIndex: moneylineIndex, label: teamName }
            : undefined,
        spreads:
          spread && spreadIndex !== undefined
            ? {
                ...shared,
                ...teamIdentity,
                market: spread,
                outcomeIndex: spreadIndex,
                topLabel: spreadLabel,
                label: `${teamName} ${spreadLabel}`.trim(),
              }
            : undefined,
        totals:
          total && totalIndex !== undefined
            ? {
                ...shared,
                market: total,
                outcomeIndex: totalIndex,
                topLabel: totalLabel,
                label: totalLabel,
                tone: row === 0 ? "win" : "destructive",
              }
            : undefined,
      },
    }
  }

  return [buildSide(0), buildSide(1)]
}

export function sideBets(sides: [Side, Side]): Outcome[] {
  return [
    ...sides.map(({ team, outcomes }) => outcomes.spreads && { ...outcomes.spreads, teamName: team.name }),
    ...sides.map(({ outcomes }) => outcomes.totals),
  ].filter((outcome): outcome is Outcome => outcome !== undefined)
}
