import { Check } from "lucide-react"
import { calculateWinPoints } from "@pulse/shared"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { contrastTextColor } from "@/lib/color"
import { formatPoints } from "@/lib/picks-summary"
import { useStaging } from "@/hooks/usePicksStaging"
import type { TeamSummary } from "@/lib/api"
import type { Outcome } from "@/lib/event-sides"
import { TeamBadge } from "./team-badge"

function useOutcome({ market, outcomeIndex, eventId, eventTitle, label, accentColor, teamLogoUrl, tone }: Outcome) {
  const { staged, stage } = useStaging()
  const price = outcomeIndex === 0 ? market.outcomeAPrice : market.outcomeBPrice
  const confirmed = market.yourPick?.outcomeIndex === outcomeIndex
  const isStaged = staged.get(market.id)?.outcomeIndex === outcomeIndex
  const percent = `${(Number(price) * 100).toFixed(1)}%`
  const winPoints = formatPoints(calculateWinPoints(Number(price)))

  return {
    chance: Number(price),
    confirmed,
    isStaged,
    percent,
    winPoints,
    buttonProps: {
      type: "button" as const,
      "aria-pressed": confirmed || isStaged,
      "aria-label": `${label}, ${percent} chance, ${winPoints} points if it hits${confirmed ? ", your pick" : ""}`,
      onClick: () => {
        if (confirmed) return
        stage({
          marketId: market.id,
          outcomeIndex,
          eventId,
          eventTitle,
          marketType: market.marketType,
          line: market.line,
          outcomeName: label,
          price,
          teamLogoUrl,
          teamColor: accentColor,
          tone,
        })
      },
    },
  }
}

export function PriceCell({ outcome }: { outcome: Outcome }) {
  const { teamName, topLabel, accentColor, tone } = outcome
  const { confirmed, isStaged, percent, winPoints, buttonProps } = useOutcome(outcome)

  // Staged text stays foreground: light team colors (e.g. Steelers gold) are illegible on a faint tint.
  const accentStyle =
    accentColor && confirmed
      ? { backgroundColor: accentColor, borderColor: accentColor, color: contrastTextColor(accentColor) }
      : accentColor && isStaged
        ? {
            backgroundColor: `color-mix(in oklch, ${accentColor}, transparent 88%)`,
            borderColor: `color-mix(in oklch, ${accentColor}, transparent 40%)`,
          }
        : undefined

  return (
    <Button
      {...buttonProps}
      variant="ghost"
      style={accentStyle}
      className={cn(
        "h-14 w-full flex-col items-stretch justify-center gap-0.5 rounded-md border px-2 shadow-sm transition-colors",
        tone === "win"
          ? confirmed
            ? "border-win bg-win text-win-foreground hover:bg-win"
            : isStaged
              ? "border-win bg-win/10 text-foreground hover:bg-win/10"
              : "border-border bg-muted/40 hover:bg-muted"
          : tone === "destructive"
            ? confirmed
              ? "border-destructive bg-destructive text-destructive-foreground hover:bg-destructive"
              : isStaged
                ? "border-destructive bg-destructive/10 text-foreground hover:bg-destructive/10"
                : "border-border bg-muted/40 hover:bg-muted"
            : confirmed
              ? "border-primary bg-primary text-primary-foreground hover:bg-primary"
              : isStaged
                ? cn("border-primary bg-primary/10 hover:bg-primary/10", accentColor ? "text-foreground" : "text-primary")
                : "border-border bg-muted/40 hover:bg-muted",
      )}
    >
      {topLabel ? (
        <span className="flex gap-1 font-mono text-xs font-semibold opacity-70">
          {teamName ? <span className="truncate">{teamName}</span> : null}
          <span className="shrink-0">{topLabel}</span>
        </span>
      ) : null}
      <span className="flex items-baseline justify-between gap-1 font-mono tabular-nums">
        <span className="text-base font-bold">{percent}</span>
        <span className={cn("text-xs font-bold", !confirmed && "text-primary")}>{winPoints}</span>
      </span>
    </Button>
  )
}

type Align = "left" | "right"

export function MatchupButton({
  outcome,
  team,
  fill,
  align,
}: {
  outcome: Outcome
  team: TeamSummary | null
  fill: string
  align: Align
}) {
  const { confirmed, isStaged, chance, percent, winPoints, buttonProps } = useOutcome(outcome)

  return (
    <button
      {...buttonProps}
      style={{ backgroundColor: fill, flexGrow: chance }}
      className={cn(
        "flex h-24 min-w-[42%] basis-0 flex-col justify-between rounded-lg border-3 p-2.5 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring @max-xs:min-w-[46%] @max-xs:p-2 @lg:h-30 @lg:min-w-[32%] @lg:px-3.5",
        align === "left" ? "text-left" : "text-right",
        confirmed || isStaged ? "border-foreground" : "border-white/10",
      )}
    >
      <span className={cn("flex items-start gap-2.5", align === "right" && "flex-row-reverse")}>
        {team?.logoUrl ? <TeamBadge team={team} className="bg-white @max-lg:hidden" /> : null}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm leading-tight font-bold @lg:text-base @2xl:text-lg @2xl:leading-tight">{outcome.label}</span>
          {team?.record ? <span className="block text-xs @max-lg:hidden">{team.record}</span> : null}
        </span>
        {confirmed ? (
          <span className="shrink-0 rounded-full bg-white p-0.5 text-black">
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        ) : null}
      </span>
      <span
        className={cn(
          "flex items-center justify-between gap-1 tabular-nums @lg:justify-start @lg:gap-2.5",
          align === "right" && "flex-row-reverse",
        )}
      >
        <span className="text-2xl leading-none font-extrabold tracking-tight @max-xs:text-xl @lg:text-3xl">{percent}</span>
        <span className="rounded-full bg-black/70 px-1.5 py-0.5 text-xs font-bold">{winPoints}</span>
      </span>
    </button>
  )
}

export function FaceOffButton({
  outcome,
  team,
  fill,
  align,
}: {
  outcome: Outcome
  team: TeamSummary
  fill: string
  align: Align
}) {
  const { confirmed, isStaged, chance, percent, winPoints, buttonProps } = useOutcome(outcome)

  return (
    <button
      {...buttonProps}
      style={{ backgroundColor: fill, flexGrow: chance }}
      className={cn(
        "flex min-h-44 min-w-[42%] basis-0 flex-col justify-between gap-4 rounded-2xl border-4 p-3.5 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring sm:min-h-52 sm:min-w-56 sm:p-5",
        align === "left" ? "items-start text-left" : "items-end text-right",
        confirmed || isStaged ? "border-foreground" : "border-white/10",
      )}
    >
      <span className={cn("flex max-w-full gap-3 max-sm:flex-col", align === "right" && "items-end sm:flex-row-reverse sm:items-start")}>
        {team.logoUrl ? <TeamBadge team={team} className="bg-white sm:size-14" /> : null}
        <span className="min-w-0">
        <span className="block text-xl leading-tight font-bold text-balance sm:text-3xl">{outcome.label}</span>
        {team.record ? <span className="mt-1 block text-sm">{team.record}</span> : null}
        </span>
      </span>
      <span className={cn("flex flex-col gap-2.5", align === "left" ? "items-start" : "items-end")}>
        <span className="text-3xl leading-none font-extrabold tracking-tight tabular-nums sm:text-5xl xl:text-6xl">{percent}</span>
        <span className="flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-sm font-bold whitespace-nowrap tabular-nums">
          {confirmed ? <Check className="size-3.5" strokeWidth={3} /> : null}
          {winPoints}
          <span className="max-sm:hidden">if they win</span>
        </span>
      </span>
    </button>
  )
}

export function EmptyMatchup({ name, align }: { name: string | null; align: Align }) {
  return (
    <div
      className={cn(
        "flex h-24 min-w-0 flex-1 flex-col justify-between rounded-lg border border-dashed border-border p-2.5 text-muted-foreground",
        align === "left" ? "items-start text-left" : "items-end text-right",
      )}
    >
      <span className="line-clamp-2 text-sm leading-tight font-bold">{name}</span>
      <span className="text-2xl leading-none">—</span>
    </div>
  )
}
