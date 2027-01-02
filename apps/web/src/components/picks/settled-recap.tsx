import { useState } from "react"
import { cn } from "@/lib/utils"
import { useRecentlySettled } from "@/hooks/usePicks"
import { recordVisit } from "@/lib/last-visit"
import { MARKET_LABEL, describeOutcome, formatFinalScore, formatOdds, formatPoints, pointsColor } from "@/lib/picks-format"
import type { PickResult } from "@pulse/schemas"

const MAX_TICKETS = 6
const FIRST_VISIT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

function SettledTicket({ result }: { result: PickResult }) {
  const won = result.status === "won"
  const score = formatFinalScore(result)
  const { event, market, pick } = result

  return (
    <li className="overflow-hidden rounded-2xl bg-card shadow-sm">
      <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-2">
        <div className="min-w-0">
          <div className="text-lg leading-tight font-bold">{describeOutcome(market, pick.outcomeIndex)}</div>
          <div className="mt-0.5 text-sm text-muted-foreground">
            {MARKET_LABEL[market.marketType]} at {formatOdds(pick.priceAtPick)}
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-sm font-bold",
            won ? "bg-win text-win-foreground" : "bg-loss text-loss-foreground",
          )}
        >
          {won ? "Won" : "Lost"}
        </span>
      </div>
      <div aria-hidden className="relative h-5">
        <span className="absolute top-0 -left-2.5 size-5 rounded-full bg-background" />
        <span className="absolute top-0 -right-2.5 size-5 rounded-full bg-background" />
        <span className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-border" />
      </div>
      <div className="flex items-end justify-between gap-3 px-5 pt-1 pb-4">
        <div className="min-w-0 text-sm text-muted-foreground">
          <div className="truncate">
            {event.teamA.name} vs. {event.teamB.name}
          </div>
          {score ? <div>{market.marketType === "totals" ? `Final total ${score}` : `Final ${score}`}</div> : null}
        </div>
        <span className={cn("shrink-0 text-3xl leading-none font-extrabold tracking-tight tabular-nums", won ? "text-win" : "text-loss")}>
          {formatPoints(result.points ?? 0)}
        </span>
      </div>
    </li>
  )
}

export function SettledRecap({ userId }: { userId: string }) {
  const [{ since, isFirstVisit }] = useState(() => {
    const previous = recordVisit(userId)
    return { since: previous ?? Date.now() - FIRST_VISIT_WINDOW_MS, isFirstVisit: previous === null }
  })
  const settled = useRecentlySettled(since)
  if (settled.length === 0) return null

  const won = settled.filter((r) => r.status === "won").length
  const total = settled.reduce((sum, r) => sum + (r.points ?? 0), 0)
  const hidden = settled.length - MAX_TICKETS

  return (
    <section aria-label="Recently settled picks" className="mb-10">
      <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="my-0 text-2xl font-bold tracking-tight">
          {isFirstVisit ? "Settled this week" : "Settled since your last visit"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {won} won, {settled.length - won} lost{" "}
          <strong className={cn("tabular-nums", pointsColor(total))}>{formatPoints(total)}</strong>
        </p>
      </div>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4 p-0">
        {settled.slice(0, MAX_TICKETS).map((result) => (
          <SettledTicket key={result.pick.id} result={result} />
        ))}
      </ul>
      {hidden > 0 ? <p className="pt-3 text-sm text-muted-foreground">And {hidden} more in the list below.</p> : null}
    </section>
  )
}
