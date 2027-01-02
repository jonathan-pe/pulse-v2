import { Check } from "lucide-react"
import type { EventWithMarkets, TeamSummary } from "@pulse/schemas"
import { useOutcome } from "@/hooks/useOutcome"
import { matchupFills, teamFill } from "@/lib/color"
import { buildSides, type Outcome } from "@/lib/event-sides"
import { formatSpreadLine } from "@/lib/picks-format"
import { cn } from "@/lib/utils"
import { TeamBadge } from "./team-badge"

type Align = "left" | "right"

interface PanelProps {
  outcome: Outcome
  team: TeamSummary
  fill: string
  align: Align
}

function MatchupPanel({ outcome, team, fill, align }: PanelProps) {
  const { label, confirmed, picked, chance, percent, winPoints, buttonProps } = useOutcome(outcome)

  return (
    <button
      {...buttonProps}
      style={{ backgroundColor: fill, flexGrow: chance }}
      className={cn(
        "flex h-24 min-w-[42%] basis-0 flex-col justify-between rounded-lg border-3 p-2.5 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring @max-xs:min-w-[46%] @max-xs:p-2 @xl:h-30 @xl:min-w-[32%] @xl:px-3.5",
        align === "left" ? "text-left" : "text-right",
        picked ? "border-foreground" : "border-white/10",
      )}
    >
      <span className={cn("flex items-start gap-2.5", align === "right" && "flex-row-reverse")}>
        {team.logoUrl ? <TeamBadge team={team} className="bg-white @max-xl:hidden" /> : null}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm leading-tight font-bold @xl:text-base @2xl:text-lg @2xl:leading-tight">{label}</span>
          {team.record ? <span className="block text-xs @max-xl:hidden">{team.record}</span> : null}
        </span>
        {confirmed ? (
          <span className="shrink-0 rounded-full bg-white p-0.5 text-black">
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        ) : null}
      </span>
      <span
        className={cn(
          "flex items-center justify-between gap-1 tabular-nums @xl:justify-start @xl:gap-2.5",
          align === "right" && "flex-row-reverse",
        )}
      >
        <span className="text-2xl leading-none font-extrabold tracking-tight @max-xs:text-xl @xl:text-3xl">{percent}</span>
        <span className="rounded-full bg-black/70 px-1.5 py-0.5 text-xs font-bold whitespace-nowrap">
          {winPoints}
          <span className="@max-2xl:hidden"> pts</span>
        </span>
      </span>
    </button>
  )
}

function FeaturedPanel({ outcome, team, fill, align }: PanelProps) {
  const { label, confirmed, picked, chance, percent, winPoints, buttonProps } = useOutcome(outcome)

  return (
    <button
      {...buttonProps}
      style={{ backgroundColor: fill, flexGrow: chance }}
      className={cn(
        "flex min-h-44 min-w-[42%] basis-0 flex-col justify-between gap-4 rounded-2xl border-4 p-3.5 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring sm:min-h-52 sm:min-w-56 sm:p-5",
        align === "left" ? "items-start text-left" : "items-end text-right",
        picked ? "border-foreground" : "border-white/10",
      )}
    >
      <span className={cn("flex max-w-full gap-3 max-sm:flex-col", align === "right" && "items-end sm:flex-row-reverse sm:items-start")}>
        {team.logoUrl ? <TeamBadge team={team} className="bg-white sm:size-14" /> : null}
        <span className="min-w-0">
          <span className="block text-xl leading-tight font-bold text-balance sm:text-3xl">{label}</span>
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

function EmptyPanel({ name, align }: { name: string; align: Align }) {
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

const outcomeChance = ({ market, outcomeIndex }: Outcome) =>
  Number(outcomeIndex === 0 ? market.outcomeAPrice : market.outcomeBPrice)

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
  align: Align
  featured: boolean
}) {
  const { confirmed, picked, percent, winPoints, buttonProps } = useOutcome(outcome)
  const panelWidth = moneyline ? outcomeChance(moneyline) : 1

  return (
    <button
      {...buttonProps}
      style={{ flexGrow: panelWidth, backgroundColor: picked ? fill : `color-mix(in oklab, ${fill} 62%, black)` }}
      className={cn(
        "flex min-w-[42%] basis-0 flex-col border-3 px-2.5 pb-2 text-white tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring",
        featured ? "sm:min-w-56 sm:px-5" : "@max-xs:min-w-[46%] @xl:min-w-[32%] @xl:px-3.5",
        align === "left" ? "items-start text-left" : "items-end text-right",
        picked ? "mt-4 rounded-xl border-foreground pt-1" : "rounded-b-xl border-transparent pt-5 hover:border-foreground/25",
      )}
    >
      <span className="flex items-center gap-1.5 text-xl leading-tight font-extrabold">
        {confirmed ? <Check className="size-4 shrink-0" strokeWidth={3} /> : null}
        {outcome.market.line ? formatSpreadLine(outcome.market.line, outcome.outcomeIndex) : null}
        <span className="text-sm font-semibold">spread</span>
      </span>
      <span className="text-sm font-semibold">
        {percent} · {winPoints}
        <span className="@max-xs:hidden"> pts</span>
      </span>
    </button>
  )
}

function TotalButton({ outcome, align }: { outcome: Outcome; align: Align }) {
  const { label, confirmed, picked, percent, winPoints, buttonProps } = useOutcome(outcome)

  return (
    <button
      {...buttonProps}
      style={{ backgroundColor: picked ? teamFill(null) : "var(--card)" }}
      className={cn(
        "flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 rounded-xl border-3 px-2.5 py-2 tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring @xl:px-3.5",
        align === "right" && "flex-row-reverse",
        picked ? "border-foreground text-white" : "border-transparent hover:border-foreground/25",
      )}
    >
      <span className="flex items-center gap-1.5 text-lg leading-tight font-extrabold">
        {confirmed ? <Check className="size-4 shrink-0" strokeWidth={3} /> : null}
        {label}
      </span>
      <span className="text-sm font-semibold">
        {percent} · {winPoints} pts
      </span>
    </button>
  )
}

/** One game's bets: a moneyline panel per team with its spread attached underneath, then the total. */
export function FaceOff({ data, featured = false }: { data: EventWithMarkets; featured?: boolean }) {
  const [left, right] = buildSides(data)
  const fills = matchupFills(left.team.color, right.team.color)
  const halves = [
    { ...left, fill: fills[0], align: "left" },
    { ...right, fill: fills[1], align: "right" },
  ] as const
  const Panel = featured ? FeaturedPanel : MatchupPanel
  const { spreads: leftSpread, totals: under } = left.outcomes
  const { spreads: rightSpread, totals: over } = right.outcomes

  return (
    <>
      <div className="relative z-10 flex gap-1.5">
        {halves.map(({ team, outcomes, fill, align }) =>
          outcomes.moneyline ? (
            <Panel key={align} outcome={outcomes.moneyline} team={team} fill={fill} align={align} />
          ) : (
            <EmptyPanel key={align} name={team.name} align={align} />
          ),
        )}
      </div>
      {leftSpread && rightSpread ? (
        <div role="group" aria-label="Spread" className="-mt-3 flex gap-1.5">
          <SpreadButton outcome={leftSpread} moneyline={left.outcomes.moneyline} fill={fills[0]} align="left" featured={featured} />
          <SpreadButton outcome={rightSpread} moneyline={right.outcomes.moneyline} fill={fills[1]} align="right" featured={featured} />
        </div>
      ) : null}
      {under && over ? (
        <div role="group" aria-label="Total" className="mt-1.5 grid grid-cols-2 gap-1.5">
          <TotalButton outcome={under} align="left" />
          <TotalButton outcome={over} align="right" />
        </div>
      ) : null}
    </>
  )
}
