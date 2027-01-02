import { EventList } from "@/components/picks/event-row"
import { WithPickSlip } from "@/components/picks/pick-slip"
import { useMarkets } from "@/hooks/usePicks"
import { StagingProvider } from "@/hooks/usePicksStaging"
import type { EventWithMarkets } from "@/lib/api"

function groupByDate(events: EventWithMarkets[]): { label: string; events: EventWithMarkets[] }[] {
  const groups = new Map<string, EventWithMarkets[]>()
  for (const e of events) {
    const label = new Date(e.event.startTime).toLocaleDateString(undefined, {
      weekday: "short",
      month: "long",
      day: "numeric",
    })
    const list = groups.get(label) ?? []
    list.push(e)
    groups.set(label, list)
  }
  return [...groups.entries()].map(([label, events]) => ({ label, events }))
}

export function SportView({
  title,
  leagueIds,
}: {
  title: string
  leagueIds: readonly string[]
}) {
  const { data, isPending, isError } = useMarkets()

  const events = (data?.events ?? []).filter((e) => leagueIds.includes(e.event.leagueId))
  const groups = groupByDate(events)

  return (
    <StagingProvider>
      <div className="mx-auto w-full max-w-[90rem] px-4 py-8">
        <h1 className="mt-0 mb-6 text-2xl font-medium">{title}</h1>
        <WithPickSlip>
          {isPending ? <p className="text-sm text-muted-foreground">Loading markets…</p> : null}
          {isError ? <p className="text-sm text-destructive">Couldn't load markets. Try refreshing.</p> : null}
          {!isPending && !isError && events.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open games right now. Check back closer to game time.</p>
          ) : null}
          {groups.length > 0 ? <EventList groups={groups} /> : null}
        </WithPickSlip>
      </div>
    </StagingProvider>
  )
}
