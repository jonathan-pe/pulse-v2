import { calculateWinPoints, cannotHoldBoth } from "@pulse/shared"
import { useStaging } from "@/hooks/usePicksStaging"
import type { Outcome } from "@/lib/event-sides"
import { describeOutcome, formatOdds, formatPoints } from "@/lib/picks-format"

export function useOutcome({ market, outcomeIndex, eventId, eventTitle, teamColor }: Outcome) {
  const { staged, stage, unstage } = useStaging()
  const { id: marketId, marketType } = market
  const label = describeOutcome(market, outcomeIndex)
  const price = outcomeIndex === 0 ? market.outcomeAPrice : market.outcomeBPrice
  const confirmed = market.yourPick?.outcomeIndex === outcomeIndex
  const isStaged = staged.get(marketId)?.outcomeIndex === outcomeIndex
  const replacement = confirmed
    ? [...staged.values()].find((entry) => entry.marketId === marketId || cannotHoldBoth(entry, { eventId, marketId, marketType }))
    : undefined
  const picked = isStaged || (confirmed && !replacement)
  const percent = formatOdds(price)
  const winPoints = formatPoints(calculateWinPoints(Number(price)))

  function handleClick() {
    if (replacement) unstage(replacement.marketId)
    else if (!confirmed) stage({ marketId, outcomeIndex, eventId, eventTitle, marketType, outcomeName: label, price, teamColor })
  }

  return {
    label,
    chance: Number(price),
    confirmed,
    picked,
    percent,
    winPoints,
    buttonProps: {
      type: "button" as const,
      "aria-pressed": picked,
      "aria-label": `${label}, ${percent} chance, ${winPoints} points if it hits${confirmed ? ", your pick" : ""}`,
      onClick: handleClick,
    },
  }
}
