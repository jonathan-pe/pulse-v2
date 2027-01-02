import { Link } from "@tanstack/react-router"
import { useRecentForm } from "@/hooks/usePicks"
import { RECENT_FORM_COUNT } from "@/lib/picks-search"
import { formatPoints } from "@/lib/picks-summary"

const STEP = 60
const HEIGHT = 64
const MID = HEIGHT / 2
const MAX_SPIKE = MID - 4
const MIN_SPIKE = 6

function beatPaths(points: number[]) {
  const slots = [...Array<null>(Math.max(0, RECENT_FORM_COUNT - points.length)).fill(null), ...points]
  const largest = Math.max(1, ...points.map(Math.abs))
  let baseline = ""
  let wins = ""
  let losses = ""
  slots.forEach((value, i) => {
    const x = i * STEP
    if (value === null) {
      baseline += `M${x} ${MID}h${STEP}`
      return
    }
    const size = Math.max(MIN_SPIKE, (Math.abs(value) / largest) * MAX_SPIKE)
    const spike = `M${x + STEP * 0.3} ${MID}L${x + STEP / 2} ${value > 0 ? MID - size : MID + size}L${x + STEP * 0.7} ${MID}`
    baseline += `M${x} ${MID}h${STEP * 0.3}M${x + STEP * 0.7} ${MID}h${STEP * 0.3}`
    if (value > 0) wins += spike
    else losses += spike
  })
  return { baseline, wins, losses, width: slots.length * STEP }
}

export function PulseLine() {
  const form = useRecentForm()
  if (!form || form.points.length === 0) return null

  const { stats, points } = form
  const { baseline, wins, losses, width } = beatPaths(points)
  const recentWins = points.filter((p) => p > 0).length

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
        <svg
          viewBox={`0 0 ${width} ${HEIGHT}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`${recentWins} won and ${points.length - recentWins} lost, oldest first. Wins spike up, losses dip down, and taller spikes mean more points.`}
          className="block h-14 w-full motion-safe:animate-[pulse-reveal_0.9s_ease-out]"
          fill="none"
          strokeWidth={2.5}
          strokeLinejoin="round"
        >
          <path d={baseline} vectorEffect="non-scaling-stroke" className="stroke-muted-foreground/40" />
          <path d={wins} vectorEffect="non-scaling-stroke" className="stroke-win" />
          <path d={losses} vectorEffect="non-scaling-stroke" className="stroke-loss" />
        </svg>
        <p className="mt-1 text-right text-xs text-muted-foreground">
          Last {points.length === 1 ? "pick" : `${points.length} picks`}
        </p>
      </div>
    </section>
  )
}
