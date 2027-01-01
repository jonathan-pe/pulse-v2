import { Check } from "lucide-react"
import { matchupFills } from "@/lib/color"
import { cn } from "@/lib/utils"
import type { Outcome, Side } from "@/lib/event-sides"
import { useOutcome } from "./price-cell"

const TOTALS_FILL = "#5a4a94"

function SpreadButton({
  outcome,
  moneyline,
  fill,
  align,
  featured,
}: {
  outcome: Outcome
  moneyline: Outcome | undefined
  fill: string
  align: "left" | "right"
  featured: boolean
}) {
  const { confirmed, isStaged, percent, winPoints, buttonProps } = useOutcome(outcome)
  const picked = confirmed || isStaged
  const panelWidth = moneyline
    ? Number(moneyline.outcomeIndex === 0 ? moneyline.market.outcomeAPrice : moneyline.market.outcomeBPrice)
    : 1

  return (
    <button
      {...buttonProps}
      style={{ flexGrow: panelWidth, backgroundColor: picked ? fill : `color-mix(in oklab, ${fill} 62%, black)` }}
      className={cn(
        "flex min-w-[42%] basis-0 flex-col rounded-b-xl border-3 px-2.5 pt-5 pb-2 text-white tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring",
        featured ? "sm:min-w-56 sm:px-5" : "@max-xs:min-w-[46%] @lg:min-w-[32%] @lg:px-3.5",
        align === "left" ? "items-start text-left" : "items-end text-right",
        picked ? "border-foreground" : "border-transparent hover:border-foreground/25",
      )}
    >
      <span className="flex items-center gap-1.5 text-xl leading-tight font-extrabold">
        {confirmed ? <Check className="size-4 shrink-0" strokeWidth={3} /> : null}
        {outcome.topLabel}
        <span className="text-sm font-semibold">spread</span>
      </span>
      <span className="text-sm font-semibold">
        {percent} · {winPoints}
        <span className="@max-xs:hidden"> pts</span>
      </span>
    </button>
  )
}

function TotalButton({ outcome, align }: { outcome: Outcome; align: "left" | "right" }) {
  const { confirmed, isStaged, percent, winPoints, buttonProps } = useOutcome(outcome)
  const picked = confirmed || isStaged

  return (
    <button
      {...buttonProps}
      style={{ backgroundColor: picked ? TOTALS_FILL : "var(--card)" }}
      className={cn(
        "flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 rounded-xl border-3 px-2.5 py-2 tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring @lg:px-3.5",
        align === "right" && "flex-row-reverse",
        picked ? "border-foreground text-white" : "border-transparent hover:border-foreground/25",
      )}
    >
      <span className="flex items-center gap-1.5 text-lg leading-tight font-extrabold">
        {confirmed ? <Check className="size-4 shrink-0" strokeWidth={3} /> : null}
        {outcome.topLabel}
      </span>
      <span className="text-sm font-semibold">
        {percent} · {winPoints} pts
      </span>
    </button>
  )
}

export function BetRows({ sides: [left, right], featured = false }: { sides: [Side, Side]; featured?: boolean }) {
  const fills = matchupFills(left.team.color, right.team.color)
  const { moneyline: leftMoneyline, spreads: leftSpread, totals: over } = left.outcomes
  const { moneyline: rightMoneyline, spreads: rightSpread, totals: under } = right.outcomes

  return (
    <>
      {leftSpread && rightSpread ? (
        <div role="group" aria-label="Spread" className="-mt-3 flex gap-1.5">
          <SpreadButton outcome={leftSpread} moneyline={leftMoneyline} fill={fills[0]} align="left" featured={featured} />
          <SpreadButton outcome={rightSpread} moneyline={rightMoneyline} fill={fills[1]} align="right" featured={featured} />
        </div>
      ) : null}
      {over && under ? (
        <div role="group" aria-label="Total" className="mt-1.5 grid grid-cols-2 gap-1.5">
          <TotalButton outcome={over} align="left" />
          <TotalButton outcome={under} align="right" />
        </div>
      ) : null}
    </>
  )
}
