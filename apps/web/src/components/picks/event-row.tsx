import { useState } from "react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { timeAgo } from "@/lib/format"
import type { EventWithMarkets, MarketWithPick, TeamSummary } from "@/lib/api"
import { EmptyCell, MatchupButton, PriceCell, type Outcome } from "./price-cell"
import { TeamBadge } from "./team-badge"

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

function formatTime(iso: string, showDay: boolean): string {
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

type MarketType = MarketWithPick["marketType"]

const MARKET_COLUMNS: { id: MarketType; label: string }[] = [
  { id: "moneyline", label: "Moneyline" },
  { id: "spreads", label: "Spread" },
  { id: "totals", label: "Total" },
]

interface Side {
  team: TeamSummary
  outcomes: Record<MarketType, Outcome | undefined>
}

function buildSides({ event, markets }: EventWithMarkets): [Side, Side] {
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

function TeamRow({ side }: { side: Side }) {
  return (
    <div className="flex items-center gap-3 px-3 py-2">
      <TeamBadge team={side.team} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold">{side.team.name}</div>
        {side.team.record ? <div className="font-mono text-xs text-muted-foreground">{side.team.record}</div> : null}
      </div>
      <div className="grid shrink-0 grid-cols-3 gap-1.5">
        {MARKET_COLUMNS.map(({ id }) => {
          const outcome = side.outcomes[id]
          return (
            <div key={id} className="w-29">
              {outcome ? <PriceCell outcome={outcome} /> : <EmptyCell />}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function MarketTabs({ value, onChange }: { value: MarketType; onChange: (value: MarketType) => void }) {
  return (
    <div role="group" aria-label="Market type" className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-card p-1 @lg:hidden">
      {MARKET_COLUMNS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={cn(
            "h-11 rounded-lg text-sm font-semibold transition-colors",
            value === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function ColumnHeaders({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 pb-2 @lg:px-3">
      <div className="min-w-0 flex-1 text-sm font-bold tracking-wide text-foreground uppercase">{label}</div>
      <div className="grid shrink-0 grid-cols-3 gap-1.5 text-center text-xs font-bold tracking-wide text-muted-foreground uppercase @max-lg:hidden">
        {MARKET_COLUMNS.map((column) => (
          <div key={column.id} className="w-29">
            {column.label}
          </div>
        ))}
      </div>
    </div>
  )
}

function EventRow({ data, marketType, showDay }: { data: EventWithMarkets; marketType: MarketType; showDay: boolean }) {
  const sides = buildSides(data)

  return (
    <Card className="mb-2 gap-0 overflow-hidden py-0">
      {data.event.isLive ? (
        <div className="flex items-center gap-1.5 bg-ember/5 px-3 py-1 text-xs font-bold tracking-wide text-ember uppercase">
          <span className="size-1.5 shrink-0 rounded-full bg-ember motion-safe:animate-[pulse-dot_1.4s_ease-in-out_infinite]" />
          Live
          <span className="font-mono font-normal normal-case text-ember/70">· updated {timeAgo(data.event.lastSyncedAt)}</span>
        </div>
      ) : (
        <div className="px-3 py-1 text-xs font-normal text-muted-foreground">{formatTime(data.event.startTime, showDay)}</div>
      )}

      <div className="@max-lg:hidden">
        {sides.map((side, i) => (
          <TeamRow key={i} side={side} />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5 p-1.5 pt-0.5 @lg:hidden">
        {sides.map((side, i) => {
          const outcome = side.outcomes[marketType]
          return outcome ? <MatchupButton key={i} outcome={outcome} /> : <EmptyCell key={i} className="h-24" />
        })}
      </div>
    </Card>
  )
}

export function EventList({
  groups,
  showDay = false,
}: {
  groups: { label: string; events: EventWithMarkets[] }[]
  showDay?: boolean
}) {
  const [marketType, setMarketType] = useState<MarketType>("moneyline")

  return (
    <div className="@container">
      <MarketTabs value={marketType} onChange={setMarketType} />
      {groups.map((group) => (
        <div key={group.label} className="mb-4">
          <ColumnHeaders label={group.label} />
          {group.events.map((e) => (
            <EventRow key={e.event.id} data={e} marketType={marketType} showDay={showDay} />
          ))}
        </div>
      ))}
    </div>
  )
}
