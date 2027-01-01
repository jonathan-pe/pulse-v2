import { matchupFills } from "@/lib/color"
import type { Side } from "@/lib/event-sides"
import { BetButton } from "./price-cell"

const TOTALS_FILL = "#5a4a94"

export function BetRows({ sides: [left, right] }: { sides: [Side, Side] }) {
  const rows = [
    { label: "Spread", id: "spreads", fills: matchupFills(left.team.color, right.team.color) },
    { label: "Total", id: "totals", fills: [TOTALS_FILL, TOTALS_FILL] },
  ] as const

  return rows.map(({ label, id, fills }) => {
    const leftOutcome = left.outcomes[id]
    const rightOutcome = right.outcomes[id]
    if (!leftOutcome || !rightOutcome) return null

    return (
      <div
        key={id}
        role="group"
        aria-label={label}
        className="mt-1.5 grid grid-cols-[minmax(0,1fr)_3.25rem_minmax(0,1fr)] items-center @lg:grid-cols-[minmax(0,1fr)_4.5rem_minmax(0,1fr)]"
      >
        <BetButton outcome={leftOutcome} fill={fills[0]} align="left" />
        <span className="text-center text-xs font-semibold text-muted-foreground @lg:text-sm">{label}</span>
        <BetButton outcome={rightOutcome} fill={fills[1]} align="right" />
      </div>
    )
  })
}
