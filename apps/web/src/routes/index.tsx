import { createFileRoute, Link } from '@tanstack/react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { EventRow, MarketColumnHeaders } from '@/components/picks/event-row'
import { PickSlip } from '@/components/picks/pick-slip'
import { StagingProvider } from '@/hooks/usePicksStaging'
import { useMarkets } from '@/hooks/usePicks'
import { useLeagueDirectory, type LeagueDirectoryEntry, type SportGroup } from '@/hooks/useLeagueDirectory'
import { compactVolume } from '@/lib/format'
import type { EventWithMarkets } from '@/lib/api'

export const Route = createFileRoute('/')({
  component: HomeComponent,
})

const POPULAR_LIMIT = 6
const SPOTLIGHT_LIMIT = 6

function popularEvents(events: EventWithMarkets[]): EventWithMarkets[] {
  return [...events].sort((a, b) => Number(b.event.volume) - Number(a.event.volume)).slice(0, POPULAR_LIMIT)
}

function spotlightLeagues(sportGroups: SportGroup[]): LeagueDirectoryEntry[] {
  return sportGroups
    .flatMap((g) => g.leagues)
    .sort((a, b) => b.volume - a.volume)
    .slice(0, SPOTLIGHT_LIMIT)
}

function HomeComponent() {
  const { data: marketsData, isPending: isMarketsPending, isError: isMarketsError } = useMarkets()
  const sportGroups = useLeagueDirectory()

  const events = marketsData?.events ?? []
  const spotlight = spotlightLeagues(sportGroups)

  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 py-8">
      {spotlight.length > 0 ? (
        <div className="mb-10">
          <div className="mb-2.5 text-xs font-bold tracking-wide text-muted-foreground uppercase">What's moving</div>
          <div className="flex flex-wrap gap-2.5">
            {spotlight.map(({ league, volume }) => (
              <Link
                key={league.id}
                to="/sports/$sport/$league"
                params={{ sport: league.sport, league: league.id }}
                className="flex min-w-28 flex-col gap-0.5 rounded-xl bg-card px-3.5 py-2.5 shadow-sm ring-1 ring-foreground/10 transition-colors hover:ring-primary/40"
              >
                <span className="text-sm font-semibold">{league.label}</span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {compactVolume.format(volume)} vol
                </span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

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
          <div className="mb-12 grid grid-cols-[minmax(0,1fr)_380px] items-start gap-5 max-lg:grid-cols-1">
            <div>
              <MarketColumnHeaders label="Popular" />
              {popularEvents(events).map((e) => (
                <EventRow key={e.event.id} data={e} />
              ))}
            </div>
            <PickSlip />
          </div>
        </StagingProvider>
      ) : null}
    </div>
  )
}
