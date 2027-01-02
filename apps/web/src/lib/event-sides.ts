import type { EventWithMarkets, MarketWithPick, TeamSummary } from "@pulse/schemas"
import type { MarketType } from "@pulse/shared"

const distanceFromEven = (market: MarketWithPick) => Math.abs(Number(market.outcomeAPrice) - 0.5)

// Polymarket opens every line at ~50% whatever its size, so even prices across a wide run of lines aren't real odds.
function hasPlaceholderPrices(lines: MarketWithPick[]): boolean {
  const evenSizes = lines.filter((m) => distanceFromEven(m) <= 0.02).map((m) => Math.abs(Number(m.line)))
  return Math.max(...evenSizes) - Math.min(...evenSizes) >= 3
}

function pickDefaultLine(lines: MarketWithPick[]): MarketWithPick | undefined {
  const picked = lines.find((m) => m.yourPick)
  if (picked || hasPlaceholderPrices(lines)) return picked
  return lines.toSorted(
    (a, b) => distanceFromEven(a) - distanceFromEven(b) || Number(b.volume) - Number(a.volume),
  )[0]
}

export interface Outcome {
  market: MarketWithPick
  outcomeIndex: 0 | 1
  eventId: string
  eventTitle: string
  teamColor: string | null
}

export interface Side {
  team: TeamSummary
  outcomes: Record<MarketType, Outcome | undefined>
}

export function buildSides({ event, markets }: EventWithMarkets): [Side, Side] {
  const moneyline = markets.find((m) => m.marketType === "moneyline")
  const spread = pickDefaultLine(markets.filter((m) => m.marketType === "spreads"))
  const total = pickDefaultLine(markets.filter((m) => m.marketType === "totals"))

  // Outcome order differs across market types, so outcomes are matched by name, never index.
  function findOutcome(market: MarketWithPick | undefined, name: string, teamColor: string | null): Outcome | undefined {
    if (!market || (market.outcomeAName !== name && market.outcomeBName !== name)) return undefined
    return { market, outcomeIndex: market.outcomeAName === name ? 0 : 1, eventId: event.id, eventTitle: event.title, teamColor }
  }

  function buildSide(team: TeamSummary, totalName: "Under" | "Over"): Side {
    return {
      team,
      outcomes: {
        moneyline: findOutcome(moneyline, team.name, team.color),
        spreads: findOutcome(spread, team.name, team.color),
        totals: findOutcome(total, totalName, null),
      },
    }
  }

  return [buildSide(event.teamA, "Under"), buildSide(event.teamB, "Over")]
}
