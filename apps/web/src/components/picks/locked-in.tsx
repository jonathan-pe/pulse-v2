import { Link } from "@tanstack/react-router"
import { calculateWinPoints } from "@pulse/shared"
import { X } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { useStaging, type StagedPick } from "@/hooks/usePicksStaging"
import { teamFill } from "@/lib/color"
import { formatPoints } from "@/lib/picks-format"
import { cn } from "@/lib/utils"

export function LockedIn({ picks }: { picks: StagedPick[] }) {
  const { dismissLockedIn } = useStaging()
  const wins = picks.map((pick) => calculateWinPoints(Number(pick.price)))
  const total = formatPoints(wins.reduce((sum, points) => sum + points, 0))

  return (
    <div role="status" className="relative border-b border-dashed border-border px-4 pt-3.5 pb-3 last:border-b-0 motion-safe:animate-[lock-land_0.25s_ease-out]">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Dismiss"
        onClick={dismissLockedIn}
        className="absolute top-2 right-2 text-muted-foreground max-lg:size-11"
      >
        <X className="size-4" />
      </Button>
      <p className="text-3xl leading-tight font-extrabold tracking-tight text-win">Locked in</p>
      <svg
        aria-hidden
        viewBox="0 0 300 36"
        preserveAspectRatio="none"
        fill="none"
        strokeWidth={2.5}
        strokeLinejoin="round"
        className="my-1.5 block h-8 w-full stroke-win motion-safe:animate-[pulse-reveal_0.7s_ease-out]"
      >
        <path vectorEffect="non-scaling-stroke" d="M0 18H105L118 4L134 32L148 10L156 18H300" />
      </svg>
      <p className="text-sm text-muted-foreground">
        <strong className="text-foreground tabular-nums">{total} pts</strong> if {picks.length === 1 ? "it hits" : "they all hit"}. You can switch
        sides until {picks.length === 1 ? "the game starts" : "each game starts"}.
      </p>
      <ul className="mx-0 mt-3 mb-0 flex list-none flex-col gap-1.5 p-0 max-lg:max-h-40 max-lg:overflow-y-auto">
        {picks.map((pick, i) => (
          <li
            key={pick.marketId}
            className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-bold text-white"
            style={{ backgroundColor: teamFill(pick.teamColor) }}
          >
            <span className="min-w-0 truncate">{pick.outcomeName}</span>
            <span className="shrink-0 tabular-nums">{formatPoints(wins[i]!)}</span>
          </li>
        ))}
      </ul>
      <Link to="/picks" onClick={dismissLockedIn} className={cn(buttonVariants({ variant: "ghost" }), "mt-2 w-full max-lg:h-11")}>
        See all my picks
      </Link>
    </div>
  )
}
