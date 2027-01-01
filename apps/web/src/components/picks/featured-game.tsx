import { matchupFills } from "@/lib/color"
import { buildSides, formatGameTime, sideBets } from "@/lib/event-sides"
import { findLeague } from "@/lib/sports"
import type { EventWithMarkets } from "@/lib/api"
import { FaceOffButton, PriceCell } from "./price-cell"

export function FeaturedGame({ data }: { data: EventWithMarkets }) {
  const sides = buildSides(data)
  const [left, right] = sides
  if (!left.outcomes.moneyline || !right.outcomes.moneyline) return null

  const isToday = new Date(data.event.startTime).toDateString() === new Date().toDateString()
  const fills = matchupFills(left.team.color, right.team.color)
  const bets = sideBets(sides)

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
        <FaceOffButton outcome={left.outcomes.moneyline} team={left.team} fill={fills[0]} align="left" />
        <FaceOffButton outcome={right.outcomes.moneyline} team={right.team} fill={fills[1]} align="right" />
      </div>
      {bets.length > 0 ? (
        <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {bets.map((outcome) => (
            <PriceCell key={`${outcome.market.id}-${outcome.outcomeIndex}`} outcome={outcome} />
          ))}
        </div>
      ) : null}
    </section>
  )
}
