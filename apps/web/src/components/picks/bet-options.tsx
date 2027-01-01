import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react"
import { Check } from "lucide-react"
import { matchupFills } from "@/lib/color"
import { cn } from "@/lib/utils"
import type { Outcome, Side } from "@/lib/event-sides"
import { BetRows } from "./bet-rows"
import { useOutcome } from "./price-cell"

const TOTALS_FILL = "#5a4a94"
const STORAGE_KEY = "pulse-bet-layout"
const LAYOUTS = [
  { id: "now", label: "Now" },
  { id: "a", label: "A · Big number" },
  { id: "b", label: "B · Yes or no" },
  { id: "c", label: "C · Under the team" },
] as const

type Layout = (typeof LAYOUTS)[number]["id"]

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function readLayout(): Layout {
  return LAYOUTS.find((l) => l.id === localStorage.getItem(STORAGE_KEY))?.id ?? "now"
}

export function BetLayoutSwitch() {
  const layout = useSyncExternalStore(subscribe, readLayout)
  return (
    <div
      role="group"
      aria-label="Spread and total layout"
      className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 gap-1 rounded-full bg-foreground p-1 text-background shadow-lg lg:bottom-5"
    >
      {LAYOUTS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={layout === id}
          onClick={() => {
            localStorage.setItem(STORAGE_KEY, id)
            listeners.forEach((notify) => notify())
          }}
          className={cn(
            "h-9 rounded-full px-3 text-sm font-bold whitespace-nowrap",
            layout === id && "bg-primary text-primary-foreground",
          )}
        >
          {label.split(" · ")[0]}
          <span className="max-sm:hidden">{label.includes(" · ") ? ` · ${label.split(" · ")[1]}` : null}</span>
        </button>
      ))}
    </div>
  )
}

function BetOption({
  outcome,
  fill,
  className,
  style,
  children,
}: {
  outcome: Outcome
  fill: string
  className?: string
  style?: (picked: boolean) => CSSProperties
  children: (details: { percent: string; points: string; picked: boolean; check: ReactNode }) => ReactNode
}) {
  const { confirmed, isStaged, percent, winPoints, buttonProps } = useOutcome(outcome)
  const picked = confirmed || isStaged
  return (
    <button
      {...buttonProps}
      style={style ? style(picked) : { backgroundColor: picked ? fill : `color-mix(in oklab, ${fill} 22%, var(--card))` }}
      className={cn(
        "min-w-0 border-3 outline-none focus-visible:ring-3 focus-visible:ring-ring",
        picked ? "border-foreground text-white" : "border-transparent hover:border-foreground/25",
        className,
      )}
    >
      {children({
        percent,
        points: `${winPoints} pts`,
        picked,
        check: confirmed ? <Check className="inline size-4 shrink-0" strokeWidth={3} /> : null,
      })}
    </button>
  )
}

interface Bets {
  spread: [Outcome, Outcome] | null
  total: [Outcome, Outcome] | null
  fills: [string, string]
}

function readBets([left, right]: [Side, Side]): Bets {
  const { spreads: leftSpread, totals: over } = left.outcomes
  const { spreads: rightSpread, totals: under } = right.outcomes
  return {
    spread: leftSpread && rightSpread ? [leftSpread, rightSpread] : null,
    total: over && under ? [over, under] : null,
    fills: matchupFills(left.team.color, right.team.color),
  }
}

function BigNumberBets({ spread, total, fills }: Bets) {
  return (
    <div className="mt-3 grid gap-3 @2xl:grid-cols-2">
      {spread ? (
        <div role="group" aria-label="Spread">
          <div className="mb-1.5 text-center text-sm font-semibold text-muted-foreground">Spread</div>
          <div className="grid grid-cols-2 gap-1">
            {spread.map((outcome, i) => (
              <BetOption
                key={i}
                outcome={outcome}
                fill={fills[i]!}
                className={cn("h-20 px-3.5", i === 0 ? "rounded-l-xl text-left" : "rounded-r-xl text-right")}
              >
                {({ percent, points, check }) => (
                  <>
                    <span className="block text-3xl leading-none font-extrabold tracking-tight tabular-nums">
                      {check} {outcome.topLabel}
                    </span>
                    <span className="mt-1.5 block text-sm font-semibold tabular-nums">
                      {percent} · {points}
                    </span>
                  </>
                )}
              </BetOption>
            ))}
          </div>
        </div>
      ) : null}
      {total ? (
        <div role="group" aria-label="Total">
          <div className="mb-1.5 text-center text-sm font-semibold text-muted-foreground">Total</div>
          <div className="relative grid grid-cols-2 gap-1">
            {total.map((outcome, i) => (
              <BetOption
                key={i}
                outcome={outcome}
                fill={TOTALS_FILL}
                className={cn("h-20 px-3.5", i === 0 ? "rounded-l-xl text-left" : "rounded-r-xl text-right")}
              >
                {({ percent, points, check }) => (
                  <>
                    <span className="block text-lg leading-tight font-bold">
                      {check} {i === 0 ? "Over" : "Under"}
                    </span>
                    <span className="block text-sm leading-snug font-semibold tabular-nums">{percent}</span>
                    <span className="block text-sm leading-snug font-semibold tabular-nums">{points}</span>
                  </>
                )}
              </BetOption>
            ))}
            <span className="pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 rounded-full bg-background px-3 py-1.5 text-2xl leading-none font-extrabold tracking-tight tabular-nums">
              {Number(total[0].market.line)}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function atLeast(line: number): string {
  return Number.isInteger(line) ? `more than ${line}` : `${Math.ceil(line)} or more`
}

function Question({
  text,
  line,
  answers,
}: {
  text: string
  line: string
  answers: { outcome: Outcome; fill: string }[]
}) {
  return (
    <div role="group" aria-label={text} className="flex flex-col justify-between gap-2.5">
      <div>
        <div className="text-base leading-snug font-bold text-balance">{text}</div>
        <div className="text-sm text-muted-foreground">{line}</div>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {answers.map(({ outcome, fill }, i) => (
          <BetOption key={i} outcome={outcome} fill={fill} className="h-14 rounded-xl px-3">
            {({ percent, points, check }) => (
              <span className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 text-lg font-extrabold">
                  {check}
                  {i === 0 ? "Yes" : "No"}
                </span>
                <span className="text-right text-sm leading-tight font-semibold tabular-nums">
                  {percent}
                  <span className="block">{points}</span>
                </span>
              </span>
            )}
          </BetOption>
        ))}
      </div>
    </div>
  )
}

function QuestionBets({ spread, total, fills }: Bets) {
  const signedLine = (o: Outcome) => (o.outcomeIndex === 0 ? 1 : -1) * Number(o.market.line)
  const favorite = spread && signedLine(spread[0]) < 0 ? 0 : 1
  const underdog = favorite === 0 ? 1 : 0

  return (
    <div className="mt-4 grid gap-x-6 gap-y-5 @lg:grid-cols-2">
      {spread ? (
        <Question
          text={`Will the ${spread[favorite].teamName} win by ${atLeast(Math.abs(signedLine(spread[favorite])))}?`}
          line={`Spread: ${spread[favorite].label}`}
          answers={[
            { outcome: spread[favorite], fill: fills[favorite] },
            { outcome: spread[underdog], fill: fills[underdog] },
          ]}
        />
      ) : null}
      {total ? (
        <Question
          text={`Will both teams combine for ${atLeast(Number(total[0].market.line))}?`}
          line={`Total: ${total[0].label}`}
          answers={total.map((outcome) => ({ outcome, fill: TOTALS_FILL }))}
        />
      ) : null}
    </div>
  )
}

function AttachedBets({ spread, total, fills, sides, featured }: Bets & { sides: [Side, Side]; featured: boolean }) {
  return (
    <>
      {spread ? (
        <div role="group" aria-label="Spread" className="-mt-3 flex gap-1.5">
          {spread.map((outcome, i) => {
            const moneyline = sides[i]!.outcomes.moneyline
            const chance = moneyline
              ? Number(moneyline.outcomeIndex === 0 ? moneyline.market.outcomeAPrice : moneyline.market.outcomeBPrice)
              : 1
            return (
              <BetOption
                key={i}
                outcome={outcome}
                fill={fills[i]!}
                style={(picked) => ({
                  flexGrow: chance,
                  backgroundColor: `color-mix(in oklab, ${fills[i]} ${picked ? 100 : 62}%, black)`,
                })}
                className={cn(
                  "basis-0 rounded-b-xl px-2.5 pt-5 pb-2 text-white",
                  featured ? "min-w-[42%] sm:min-w-56 sm:px-5" : "min-w-[42%] @lg:min-w-[32%] @lg:px-3.5",
                  i === 0 ? "text-left" : "text-right",
                )}
              >
                {({ percent, points, check }) => (
                  <span
                    className={cn(
                      "flex flex-col @lg:flex-row @lg:flex-wrap @lg:items-baseline @lg:justify-between @lg:gap-x-2 tabular-nums",
                      i === 1 && "@lg:flex-row-reverse",
                    )}
                  >
                    <span className="text-xl leading-tight font-extrabold">
                      {check} {outcome.topLabel}
                      <span className="ml-1.5 text-sm font-semibold @max-2xl:hidden">spread</span>
                    </span>
                    <span className="text-sm font-semibold">
                      {percent} · {points}
                    </span>
                  </span>
                )}
              </BetOption>
            )
          })}
        </div>
      ) : null}
      {total ? (
        <div role="group" aria-label="Total" className="mt-1.5 grid grid-cols-2 gap-1.5">
          {total.map((outcome, i) => (
            <BetOption
              key={i}
              outcome={outcome}
              fill={TOTALS_FILL}
              style={(picked) => ({ backgroundColor: picked ? TOTALS_FILL : "var(--card)" })}
              className="rounded-xl px-2.5 py-2 @lg:px-3.5"
            >
              {({ percent, points, check }) => (
                <span
                  className={cn(
                    "flex flex-wrap items-baseline justify-between gap-x-2 tabular-nums",
                    i === 1 && "flex-row-reverse",
                  )}
                >
                  <span className="text-lg leading-tight font-extrabold">
                    {check} {outcome.topLabel}
                  </span>
                  <span className="text-sm font-semibold">
                    {percent} · {points}
                  </span>
                </span>
              )}
            </BetOption>
          ))}
        </div>
      ) : null}
    </>
  )
}

export function BetOptions({ sides, featured = false }: { sides: [Side, Side]; featured?: boolean }) {
  const layout = useSyncExternalStore(subscribe, readLayout)
  if (!import.meta.env.DEV || layout === "now") return <BetRows sides={sides} />

  const bets = readBets(sides)
  if (!bets.spread && !bets.total) return null
  if (layout === "a") return <BigNumberBets {...bets} />
  if (layout === "b") return <QuestionBets {...bets} />
  return <AttachedBets {...bets} sides={sides} featured={featured} />
}
