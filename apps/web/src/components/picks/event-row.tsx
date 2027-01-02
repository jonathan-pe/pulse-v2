import { matchupFills } from "@/lib/color"
import { cn } from "@/lib/utils"
import { timeAgo } from "@/lib/format"
import { buildSides, formatGameTime } from "@/lib/event-sides"
import type { EventWithMarkets } from "@/lib/api"
import { BetRows } from "./bet-rows"
import { EmptyMatchup, MatchupButton } from "./price-cell"
import { useSlipDesign } from "./slip-design"

function EventRow({ data, showDay }: { data: EventWithMarkets; showDay: boolean }) {
  const sides = buildSides(data)
  const fills = matchupFills(sides[0].team.color, sides[1].team.color)

  return (
    <article aria-label={data.event.title} className="@container">
      {data.event.isLive ? (
        <div className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-ember">
          <span className="size-1.5 shrink-0 rounded-full bg-ember motion-safe:animate-[pulse-dot_1.4s_ease-in-out_infinite]" />
          LIVE
          <span className="font-normal text-muted-foreground">updated {timeAgo(data.event.lastSyncedAt)}</span>
        </div>
      ) : (
        <div className="mb-1.5 text-sm text-muted-foreground">{formatGameTime(data.event.startTime, showDay)}</div>
      )}

      <div className="relative z-10 flex gap-1.5">
        {sides.map(({ team, outcomes }, i) => {
          const align = i === 0 ? "left" : "right"
          return outcomes.moneyline ? (
            <MatchupButton key={i} outcome={outcomes.moneyline} team={team} fill={fills[i]!} align={align} />
          ) : (
            <EmptyMatchup key={i} name={team.name} align={align} />
          )
        })}
      </div>
      <BetRows sides={sides} />
    </article>
  )
}

export function EventList({
  groups,
  showDay = false,
}: {
  groups: { label: string; events: EventWithMarkets[] }[]
  showDay?: boolean
}) {
  const isWide = useSlipDesign() === "c"
  return (
    <div className="flex flex-col gap-10">
      {groups.map((group) => (
        <section key={group.label}>
          <h2 className="mt-0 mb-4 text-lg font-bold">{group.label}</h2>
          <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-8", isWide && "lg:grid-cols-[repeat(2,minmax(0,1fr))]")}>
            {group.events.map((e) => (
              <EventRow key={e.event.id} data={e} showDay={showDay} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
