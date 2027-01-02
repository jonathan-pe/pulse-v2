import { cn } from "@/lib/utils"
import { useMyPicksAnalytics } from "@/hooks/usePicks"
import { formatPercent, formatPoints } from "@/lib/picks-format"
import type { PicksStats } from "@pulse/schemas"
import type { MyPicksSearch } from "@/lib/picks-search"
import { SpikeLine } from "./spike-line"

const PULSE_COUNT = 24

function formatStreak({ type, count }: PicksStats["streak"]): string {
  if (type === null) return "—"
  const noun = type === "won" ? (count === 1 ? "win" : "wins") : count === 1 ? "loss" : "losses"
  return `${count} ${noun}`
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn("text-2xl leading-tight font-bold tracking-tight tabular-nums sm:text-3xl", className)}>{value}</dd>
    </div>
  )
}

export function PicksHero({ stats, search }: { stats: PicksStats; search: MyPicksSearch }) {
  const { data } = useMyPicksAnalytics(search)
  const points = (data?.pointsOverTime ?? []).slice(-PULSE_COUNT).map((p) => p.points)
  const hasSettled = stats.won + stats.lost > 0

  return (
    <section aria-label="Your results" className="mb-10">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        <div>
          <h1 className="my-0 text-base font-semibold tracking-normal! text-muted-foreground">My Picks</h1>
          <p
            className={cn(
              "text-6xl leading-none font-extrabold tracking-tight tabular-nums sm:text-8xl",
              stats.totalPoints > 0 && "text-win",
              stats.totalPoints < 0 && "text-loss",
            )}
          >
            {hasSettled ? formatPoints(stats.totalPoints) : "0.0"}
            <span className="ml-2 text-lg font-semibold tracking-normal text-muted-foreground sm:text-2xl">pts</span>
          </p>
        </div>
        <dl className="my-0 flex flex-wrap gap-x-8 gap-y-4 sm:gap-x-11">
          <Stat label="Record" value={hasSettled ? `${stats.won}–${stats.lost}` : "—"} />
          <Stat label="Win rate" value={stats.winRate === null ? "—" : formatPercent(stats.winRate)} />
          <Stat
            label="Current streak"
            value={formatStreak(stats.streak)}
            className={stats.streak.type === "won" ? "text-win" : stats.streak.type === "lost" ? "text-loss" : undefined}
          />
        </dl>
      </div>
      {points.length > 0 ? (
        <>
          <SpikeLine points={points} slotCount={PULSE_COUNT} className="mt-6 h-24 sm:h-32" />
          <p className="pt-2 text-sm text-muted-foreground">
            {points.length === 1 ? "Your last settled pick." : `Your last ${points.length} settled picks.`} Up is a win, down is a
            loss, and taller means more points.
          </p>
        </>
      ) : null}
    </section>
  )
}
