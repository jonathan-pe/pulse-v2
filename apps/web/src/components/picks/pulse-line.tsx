import { Link } from "@tanstack/react-router"
import { useRecentForm } from "@/hooks/usePicks"
import { RECENT_FORM_COUNT } from "@/lib/picks-search"
import { formatPoints } from "@/lib/picks-summary"
import { SpikeLine } from "./spike-line"

export function PulseLine() {
  const form = useRecentForm()
  if (!form || form.points.length === 0) return null

  const { stats, points } = form

  return (
    <section aria-label="Your recent form" className="mb-8 flex flex-wrap items-center gap-x-8 gap-y-3">
      <Link to="/picks" className="rounded-md transition-opacity hover:opacity-80">
        <span className="block text-sm text-muted-foreground">Your record</span>
        <span className="block text-xl font-bold tracking-tight tabular-nums">
          {stats.won}–{stats.lost}{" "}
          <span className={stats.totalPoints >= 0 ? "text-win" : "text-loss"}>{formatPoints(stats.totalPoints)}</span>
        </span>
      </Link>
      <div className="min-w-0 flex-[1_1_20rem]">
        <SpikeLine points={points} slotCount={RECENT_FORM_COUNT} className="h-14" />
        <p className="mt-1 text-right text-xs text-muted-foreground">
          Last {points.length === 1 ? "pick" : `${points.length} picks`}
        </p>
      </div>
    </section>
  )
}
