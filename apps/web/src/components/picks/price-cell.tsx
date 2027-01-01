import { Check } from "lucide-react"
import { calculateWinPoints } from "@pulse/shared"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { contrastTextColor, whiteTextFill } from "@/lib/color"
import { formatPoints } from "@/lib/picks-summary"
import { useStaging } from "@/hooks/usePicksStaging"
import type { MarketWithPick } from "@/lib/api"

export interface Outcome {
  market: MarketWithPick
  outcomeIndex: 0 | 1
  eventId: string
  eventTitle: string
  label: string
  topLabel?: string
  accentColor?: string | null
  teamLogoUrl?: string | null
  tone?: "win" | "destructive"
}

const TOTALS_FILL = "#5a4a94"

function useOutcome({ market, outcomeIndex, eventId, eventTitle, label, accentColor, teamLogoUrl, tone }: Outcome) {
  const { staged, stage } = useStaging()
  const price = outcomeIndex === 0 ? market.outcomeAPrice : market.outcomeBPrice
  const confirmed = market.yourPick?.outcomeIndex === outcomeIndex
  const isStaged = staged.get(market.id)?.outcomeIndex === outcomeIndex
  const percent = `${(Number(price) * 100).toFixed(1)}%`
  const winPoints = formatPoints(calculateWinPoints(Number(price)))

  return {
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
  const { topLabel, accentColor, tone } = outcome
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
      {topLabel ? <span className="text-left font-mono text-xs font-semibold opacity-70">{topLabel}</span> : null}
      <span className="flex items-baseline justify-between gap-1 font-mono tabular-nums">
        <span className="text-base font-bold">{percent}</span>
        <span className={cn("text-xs font-bold", !confirmed && "text-primary")}>{winPoints}</span>
      </span>
    </Button>
  )
}

export function MatchupButton({ outcome }: { outcome: Outcome }) {
  const { confirmed, isStaged, percent, winPoints, buttonProps } = useOutcome(outcome)

  return (
    <button
      {...buttonProps}
      style={{ backgroundColor: whiteTextFill(outcome.accentColor ?? TOTALS_FILL) }}
      className={cn(
        "flex h-24 min-w-0 flex-col justify-between rounded-lg border-3 p-2.5 text-left text-white outline-none focus-visible:ring-3 focus-visible:ring-ring",
        confirmed || isStaged ? "border-foreground" : "border-white/10",
      )}
    >
      <span className="flex items-start justify-between gap-1">
        <span className="line-clamp-2 text-sm leading-tight font-bold">{outcome.label}</span>
        {confirmed ? (
          <span className="shrink-0 rounded-full bg-white p-0.5 text-black">
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        ) : null}
      </span>
      <span className="flex items-center justify-between gap-1 tabular-nums">
        <span className="text-2xl leading-none font-extrabold tracking-tight">{percent}</span>
        <span className="rounded-full bg-black/70 px-1.5 py-0.5 text-xs font-bold">{winPoints}</span>
      </span>
    </button>
  )
}

export function EmptyCell({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-14 items-center justify-center rounded-md border border-dashed border-border text-center",
        className,
      )}
    >
      <span className="font-mono text-base text-muted-foreground/50">—</span>
    </div>
  )
}
