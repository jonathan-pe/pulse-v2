import type { ReactNode } from "react"
import type { EventWithMarkets } from "@pulse/schemas"
import { PickSlip } from "@/components/picks/pick-slip"
import { Skeleton } from "@/components/ui/skeleton"
import { useMarkets } from "@/hooks/usePicks"

function GamesSkeleton() {
  return (
    <div role="status" aria-label="Loading games" className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-44 rounded-xl" />
      ))}
    </div>
  )
}

/** The open games in the given leagues (every league by default), with the pick slip and the shared loading, error and empty states. */
export function OpenGames({
  leagueIds,
  children,
}: {
  leagueIds?: readonly string[]
  children: (events: EventWithMarkets[]) => ReactNode
}) {
  const { data, isPending } = useMarkets()
  const events = data?.events.filter((e) => !leagueIds || leagueIds.includes(e.event.leagueId))

  return (
    <>
      {isPending ? (
        <GamesSkeleton />
      ) : !events ? (
        <p className="text-sm text-destructive">Couldn't load markets. Try refreshing.</p>
      ) : events.length === 0 ? (
        <p className="text-sm text-muted-foreground">No open games right now. Check back closer to game time.</p>
      ) : (
        children(events)
      )}
      <PickSlip />
    </>
  )
}
