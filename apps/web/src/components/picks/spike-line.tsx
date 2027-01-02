import { cn } from "@/lib/utils"

const STEP = 60
const HEIGHT = 64
const MID = HEIGHT / 2
const MAX_SPIKE = MID - 4
const MIN_SPIKE = 6

function spikePaths(points: number[], slotCount: number) {
  const slots = [...Array<null>(Math.max(0, slotCount - points.length)).fill(null), ...points]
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

export function SpikeLine({ points, slotCount, className }: { points: number[]; slotCount: number; className?: string }) {
  const { baseline, wins, losses, width } = spikePaths(points, slotCount)
  const won = points.filter((p) => p > 0).length

  return (
    <svg
      viewBox={`0 0 ${width} ${HEIGHT}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`${won} won and ${points.length - won} lost, oldest first. Wins spike up, losses dip down, and taller spikes mean more points.`}
      className={cn("block w-full motion-safe:animate-[pulse-reveal_0.9s_ease-out]", className)}
      fill="none"
      strokeWidth={2.5}
      strokeLinejoin="round"
    >
      <path d={baseline} vectorEffect="non-scaling-stroke" className="stroke-muted-foreground/40" />
      <path d={wins} vectorEffect="non-scaling-stroke" className="stroke-win" />
      <path d={losses} vectorEffect="non-scaling-stroke" className="stroke-loss" />
    </svg>
  )
}
