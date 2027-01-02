import { useMyPicksAnalytics } from '@/hooks/usePicks'
import { Skeleton } from '@/components/ui/skeleton'
import { PointsOverTimeChart } from './points-over-time-chart'
import { BreakdownChart } from './breakdown-chart'
import { leagueInsight, marketInsight } from '@/lib/picks-insights'
import { cn } from '@/lib/utils'
import type { MyPicksSearch } from '@/lib/picks-search'

const MARKET_TYPE_LABEL: Record<string, string> = { moneyline: 'Moneylines', spreads: 'Spreads', totals: 'Totals' }

function ChartCard({
  title,
  caption,
  className,
  children,
}: {
  title: string
  caption: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn('min-w-0 rounded-2xl bg-card px-5 py-5 shadow-sm sm:px-6', className)}>
      <h2 className="my-0 text-xl leading-tight font-bold tracking-tight">{title}</h2>
      <p className="pt-1 pb-5 text-sm text-muted-foreground">{caption}</p>
      {children}
    </section>
  )
}

export function PicksAnalyticsSection({ search }: { search: MyPicksSearch }) {
  const { data, isPending, isError } = useMyPicksAnalytics(search)

  if (isPending) {
    return (
      <div className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-56 rounded-2xl md:last:col-span-2" />
        ))}
      </div>
    )
  }

  if (isError || !data) return null

  if (data.pointsOverTime.length === 0) {
    return <p className="pb-10 text-sm text-muted-foreground">Charts appear once your first pick settles.</p>
  }

  const byMarketType = data.byMarketType.map((group) => ({ ...group, label: MARKET_TYPE_LABEL[group.key] ?? group.label }))

  return (
    <div className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-2">
      <ChartCard title={leagueInsight(data.byLeague) ?? 'Win rate by league'} caption="Win rate by league. The line marks 50%.">
        <BreakdownChart data={data.byLeague} />
      </ChartCard>

      <ChartCard title={marketInsight(byMarketType) ?? 'Win rate by bet type'} caption="Win rate by bet type. The line marks 50%.">
        <BreakdownChart data={byMarketType} />
      </ChartCard>

      <ChartCard title="Points over time" caption="Your running total, by game date." className="md:col-span-2">
        <PointsOverTimeChart data={data.pointsOverTime} />
      </ChartCard>
    </div>
  )
}
