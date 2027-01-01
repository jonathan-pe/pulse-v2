import { buildSides, formatGameTime, type Outcome } from "@/lib/event-sides"
import { findLeague } from "@/lib/sports"
import type { EventWithMarkets } from "@/lib/api"
import { FaceOffButton, PriceCell } from "./price-cell"

export function FeaturedGame({ data }: { data: EventWithMarkets }) {
  const sides = buildSides(data)
  const [left, right] = sides
  if (!left.outcomes.moneyline || !right.outcomes.moneyline) return null

  const isToday = new Date(data.event.startTime).toDateString() === new Date().toDateString()
  const extras = [
    ...sides.map(({ outcomes }) => outcomes.spreads && { ...outcomes.spreads, topLabel: outcomes.spreads.label }),
    ...sides.map(({ outcomes }) => outcomes.totals),
  ].filter((outcome): outcome is Outcome => outcome !== undefined)

  return (
    <section className="mb-8">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <h1 className="my-0 text-2xl font-bold tracking-tight sm:text-3xl">
          {isToday ? "Today's biggest game" : "Biggest game coming up"}
        </h1>
        <span className="text-sm text-muted-foreground">
          {findLeague(data.event.leagueId)?.label} · {data.event.isLive ? "Live" : formatGameTime(data.event.startTime, true)}
        </span>
      </div>
      <div className="flex gap-1.5">
        <FaceOffButton outcome={left.outcomes.moneyline} record={left.team.record} align="left" />
        <FaceOffButton outcome={right.outcomes.moneyline} record={right.team.record} align="right" />
      </div>
      {extras.length > 0 ? (
        <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {extras.map((outcome) => (
            <PriceCell key={`${outcome.market.id}-${outcome.outcomeIndex}`} outcome={outcome} />
          ))}
        </div>
      ) : null}
    </section>
  )
}
