import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { contrastTextColor } from "@/lib/color"
import { useStaging } from "@/hooks/usePicksStaging"
import type { MarketWithPick } from "@/lib/api"

export function PriceCell({
  market,
  outcomeIndex,
  eventId,
  eventTitle,
  topLabel,
  outcomeLabel,
  accentColor,
  teamLogoUrl,
  tone,
}: {
  market: MarketWithPick
  outcomeIndex: 0 | 1
  eventId: string
  eventTitle: string
  topLabel?: string
  outcomeLabel?: string
  accentColor?: string | null
  teamLogoUrl?: string | null
  tone?: "win" | "destructive"
}) {
  const { staged, stage } = useStaging()
  const confirmed = market.yourPick?.outcomeIndex === outcomeIndex
  const isStaged = staged.get(market.id)?.outcomeIndex === outcomeIndex
  const outcomeName = outcomeIndex === 0 ? market.outcomeAName : market.outcomeBName
  const price = outcomeIndex === 0 ? market.outcomeAPrice : market.outcomeBPrice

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
      type="button"
      variant="ghost"
      onClick={() => {
        if (confirmed) return
        stage({
          marketId: market.id,
          outcomeIndex,
          eventId,
          eventTitle,
          marketType: market.marketType,
          line: market.line,
          outcomeName: outcomeLabel ?? outcomeName,
          price,
          teamLogoUrl,
          teamColor: accentColor,
          tone,
        })
      }}
      style={accentStyle}
      className={cn(
        "h-12 w-full flex-col justify-center gap-1 rounded-md border text-center shadow-sm transition-colors",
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
      {topLabel ? <span className="font-mono text-xs font-semibold opacity-70">{topLabel}</span> : null}
      <span className="font-mono text-base font-bold tabular-nums">{(Number(price) * 100).toFixed(1)}%</span>
    </Button>
  )
}

export function EmptyCell() {
  return (
    <div className="flex h-12 items-center justify-center rounded-md border border-dashed border-border text-center">
      <span className="font-mono text-base text-muted-foreground/50">—</span>
    </div>
  )
}
