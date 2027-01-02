import type { EventWithMarkets } from "@pulse/schemas"
import { findLeague } from "@pulse/shared"
import { formatGameTime, isToday } from "@/lib/format"
import { FaceOff } from "./face-off"

export function FeaturedGame({ data }: { data: EventWithMarkets }) {
  const { leagueId, startTime, isLive } = data.event

  return (
    <section className="@container mb-10">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <h1 className="my-0 text-2xl font-bold tracking-tight sm:text-3xl">
          {isToday(startTime) ? "Today's biggest game" : "Biggest game coming up"}
        </h1>
        <span className="text-sm text-muted-foreground">
          {findLeague(leagueId)?.label} · {isLive ? "Live" : formatGameTime(startTime, true)}
        </span>
      </div>
      <FaceOff data={data} featured />
    </section>
  )
}
