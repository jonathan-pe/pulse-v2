import { createFileRoute } from '@tanstack/react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { EventList } from '@/components/picks/event-row'
import { FeaturedGame } from '@/components/picks/featured-game'
import { PulseLine } from '@/components/picks/pulse-line'
import { PickSlip } from '@/components/picks/pick-slip'
import { StagingProvider } from '@/hooks/usePicksStaging'
import { useMarkets } from '@/hooks/usePicks'
import type { EventWithMarkets } from '@/lib/api'

export const Route = createFileRoute('/')({
  component: HomeComponent,
})

const POPULAR_LIMIT = 6

function popularEvents(events: EventWithMarkets[]): EventWithMarkets[] {
  return [...events].sort((a, b) => Number(b.event.volume) - Number(a.event.volume)).slice(0, POPULAR_LIMIT)
}

function HomeComponent() {
  const { data: marketsData, isPending: isMarketsPending, isError: isMarketsError } = useMarkets()

  const events = marketsData?.events ?? []
  const popular = popularEvents(events)
  const hasFeatured = popular[0]?.markets.some((m) => m.marketType === 'moneyline') ?? false
  const listed = hasFeatured ? popular.slice(1) : popular

  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 py-8">
      <PulseLine />

      {isMarketsPending || isMarketsError || events.length === 0 ? (
        <div className="mb-2.5 text-xs font-bold tracking-wide text-muted-foreground uppercase">Popular</div>
      ) : null}
      {isMarketsPending ? (
        <div className="mb-10 flex flex-col gap-2.5">
          {Array.from({ length: POPULAR_LIMIT }, (_, i) => (
            <div key={i} className="flex items-center gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
              <Skeleton className="h-4 w-12 shrink-0" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-7 w-24 shrink-0" />
              <Skeleton className="h-7 w-24 shrink-0" />
              <Skeleton className="h-7 w-24 shrink-0" />
            </div>
          ))}
        </div>
      ) : null}
      {isMarketsError ? <p className="mb-10 text-sm text-destructive">Couldn't load markets. Try refreshing.</p> : null}
      {!isMarketsPending && !isMarketsError && events.length === 0 ? (
        <p className="mb-10 text-sm text-muted-foreground">No open games right now. Check back closer to game time.</p>
      ) : null}
      {events.length > 0 ? (
        <StagingProvider>
          <div className="mb-12 grid grid-cols-[minmax(0,1fr)_380px] items-start gap-5 max-lg:grid-cols-[minmax(0,1fr)]">
            <div>
              {hasFeatured ? <FeaturedGame data={popular[0]!} /> : null}
              {listed.length > 0 ? (
                <EventList groups={[{ label: hasFeatured ? 'More popular games' : 'Popular', events: listed }]} showDay />
              ) : null}
            </div>
            <PickSlip />
          </div>
        </StagingProvider>
      ) : null}
    </div>
  )
}
