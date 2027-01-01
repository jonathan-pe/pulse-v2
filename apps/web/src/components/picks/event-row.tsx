import { useState } from "react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { matchupFills } from "@/lib/color"
import { timeAgo } from "@/lib/format"
import { buildSides, formatGameTime, sideBets, type MarketType, type Side } from "@/lib/event-sides"
import type { EventWithMarkets } from "@/lib/api"
import { EmptyMatchup, MatchupButton, PriceCell } from "./price-cell"

const MARKET_TABS: { id: MarketType; label: string }[] = [
  { id: "moneyline", label: "Moneyline" },
  { id: "spreads", label: "Spread" },
  { id: "totals", label: "Total" },
]

const TOTALS_FILL = "#5a4a94"

function MarketTabs({ value, onChange }: { value: MarketType; onChange: (value: MarketType) => void }) {
  return (
    <div role="group" aria-label="Market type" className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-card p-1 @lg:hidden">
      {MARKET_TABS.map(({ id, label }) => (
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

function Matchup({ sides, marketType, className }: { sides: [Side, Side]; marketType: MarketType; className: string }) {
  const fills = marketType === "totals" ? [TOTALS_FILL, TOTALS_FILL] : matchupFills(sides[0].team.color, sides[1].team.color)

  return (
    <div className={cn("flex gap-1.5 p-1.5 pt-0.5", className)}>
      {sides.map(({ team, outcomes }, i) => {
        const outcome = outcomes[marketType]
        const align = i === 0 ? "left" : "right"
        return outcome ? (
          <MatchupButton key={i} outcome={outcome} team={marketType === "totals" ? null : team} fill={fills[i]!} align={align} />
        ) : (
          <EmptyMatchup key={i} name={marketType === "totals" ? null : team.name} align={align} />
        )
      })}
    </div>
  )
}

function EventRow({ data, marketType, showDay }: { data: EventWithMarkets; marketType: MarketType; showDay: boolean }) {
  const sides = buildSides(data)
  const bets = sideBets(sides)

  return (
    <Card className="mb-2 gap-0 overflow-hidden py-0">
      {data.event.isLive ? (
        <div className="flex items-center gap-1.5 bg-ember/5 px-3 py-1 text-xs font-bold tracking-wide text-ember uppercase">
          <span className="size-1.5 shrink-0 rounded-full bg-ember motion-safe:animate-[pulse-dot_1.4s_ease-in-out_infinite]" />
          Live
          <span className="font-mono font-normal normal-case text-ember/70">· updated {timeAgo(data.event.lastSyncedAt)}</span>
        </div>
      ) : (
        <div className="px-3 py-1 text-xs font-normal text-muted-foreground">{formatGameTime(data.event.startTime, showDay)}</div>
      )}

      <Matchup sides={sides} marketType={marketType} className="@lg:hidden" />
      <Matchup sides={sides} marketType="moneyline" className="@max-lg:hidden" />
      {bets.length > 0 ? (
        <div className="grid grid-cols-4 gap-1.5 px-1.5 pb-1.5 @max-lg:hidden">
          {bets.map((outcome) => (
            <PriceCell key={`${outcome.market.id}-${outcome.outcomeIndex}`} outcome={outcome} />
          ))}
        </div>
      ) : null}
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
          <div className="pb-2 text-sm font-bold tracking-wide uppercase">{group.label}</div>
          {group.events.map((e) => (
            <EventRow key={e.event.id} data={e} marketType={marketType} showDay={showDay} />
          ))}
        </div>
      ))}
    </div>
  )
}
