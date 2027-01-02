import { useEffect, useRef } from "react"
import { Link } from "@tanstack/react-router"
import { X } from "lucide-react"
import { calculateLossPoints, calculateWinPoints, cannotHoldBoth } from "@pulse/shared"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"
import { useMarkets } from "@/hooks/usePicks"
import { useStaging, type StagedPick } from "@/hooks/usePicksStaging"
import { teamFill } from "@/lib/color"
import { MARKET_LABEL, describeOutcome, formatOdds, formatPoints } from "@/lib/picks-format"
import { LockedIn } from "./locked-in"

const winPoints = (entry: StagedPick) => calculateWinPoints(Number(entry.price))
const lossPoints = (entry: StagedPick) => calculateLossPoints(Number(entry.price))

// Staged prices go stale while the page is open; the latest one stands in until the market locks.
function useStagedEntries(): StagedPick[] {
  const { staged } = useStaging()
  const { data } = useMarkets()
  const markets = new Map(data?.events.flatMap((e) => e.markets.map((m) => [m.id, m])))

  return [...staged.values()].map((entry) => {
    const market = markets.get(entry.marketId)
    if (!market) return entry
    return { ...entry, price: entry.outcomeIndex === 0 ? market.outcomeAPrice : market.outcomeBPrice }
  })
}

function EntryNotes({ entry }: { entry: StagedPick }) {
  const { data } = useMarkets()
  const game = data?.events.find(({ event }) => event.id === entry.eventId)
  const rival = game?.markets.find(
    (m) => m.yourPick && cannotHoldBoth(entry, { eventId: entry.eventId, marketId: m.id, marketType: m.marketType }),
  )

  return (
    <>
      {rival?.yourPick ? (
        <div className="mt-1 text-xs text-muted-foreground">
          Replaces your {describeOutcome(rival, rival.yourPick.outcomeIndex)} {MARKET_LABEL[rival.marketType].toLowerCase()} pick
        </div>
      ) : null}
      {entry.error ? <div className="mt-1 text-xs text-destructive">{entry.error}</div> : null}
    </>
  )
}

function SlipEntry({ entry }: { entry: StagedPick }) {
  const { unstage, isConfirming } = useStaging()

  return (
    <li className="w-60 shrink-0">
      <div
        className="flex items-center gap-2 rounded-xl py-2 pl-3 text-white motion-safe:animate-[lock-land_0.2s_ease-out]"
        style={{ backgroundColor: teamFill(entry.teamColor) }}
      >
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm leading-tight font-bold">{entry.outcomeName}</div>
          <div className="truncate text-xs leading-tight" title={entry.eventTitle}>
            {formatOdds(entry.price)}, {entry.marketType === "totals" ? entry.eventTitle : MARKET_LABEL[entry.marketType]}
          </div>
        </div>
        <div className="shrink-0 text-right tabular-nums">
          <div className="text-xl leading-none font-extrabold tracking-tight">
            <span className="sr-only">If it hits </span>
            {formatPoints(winPoints(entry))}
          </div>
          <div className="mt-1 text-xs leading-none">
            <span className="sr-only">If it misses </span>
            <span aria-hidden>or </span>
            {formatPoints(lossPoints(entry))}
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isConfirming}
          onClick={() => unstage(entry.marketId)}
          aria-label={`Remove ${entry.outcomeName}`}
          className="-ml-1.5 shrink-0 text-white hover:bg-white/20 hover:text-white max-lg:size-11"
        >
          <X className="size-4" />
        </Button>
      </div>
      <EntryNotes entry={entry} />
    </li>
  )
}

function SlipEntries({ entries }: { entries: StagedPick[] }) {
  const listRef = useRef<HTMLUListElement>(null)
  const previousCount = useRef(0)

  useEffect(() => {
    if (entries.length > previousCount.current) listRef.current?.scrollTo({ left: listRef.current.scrollWidth })
    previousCount.current = entries.length
  }, [entries.length])

  return (
    <ul
      ref={listRef}
      aria-label="Picks to confirm"
      className="m-0 flex min-w-0 flex-1 list-none items-start gap-2 overflow-x-auto p-0 max-lg:-mx-4 max-lg:px-4"
    >
      {entries.map((entry) => (
        <SlipEntry key={entry.marketId} entry={entry} />
      ))}
    </ul>
  )
}

function SlipTotals({ entries }: { entries: StagedPick[] }) {
  const sum = (score: (entry: StagedPick) => number) => formatPoints(entries.reduce((total, e) => total + score(e), 0))
  const failedCount = entries.filter((e) => e.error).length

  return (
    <div className="whitespace-nowrap tabular-nums max-lg:flex-1 lg:text-right">
      <div className="text-2xl leading-tight font-extrabold tracking-tight text-win">
        <span className="sr-only">If they all hit </span>
        {sum(winPoints)}
      </div>
      {failedCount > 0 ? (
        <div className="text-xs text-destructive">{failedCount} couldn't be confirmed</div>
      ) : (
        <div className="text-xs text-muted-foreground">
          or <span className="font-bold text-loss">{sum(lossPoints)}</span> if all miss
        </div>
      )}
    </div>
  )
}

function ConfirmButton({ count }: { count: number }) {
  const { user } = useAuth()
  const { isConfirming, confirmAll } = useStaging()
  const className = "h-11 px-5 text-base font-semibold max-sm:px-4"

  if (!user) {
    return (
      <Link to="/sign-in" className={cn(buttonVariants(), className)}>
        <span>
          Sign in<span className="max-sm:hidden"> to confirm</span>
        </span>
      </Link>
    )
  }
  return (
    <Button className={className} disabled={isConfirming} onClick={() => void confirmAll()}>
      {isConfirming ? "Confirming…" : `Confirm ${count} ${count === 1 ? "pick" : "picks"}`}
    </Button>
  )
}

const DOCKED = "rounded-t-2xl border-t border-border bg-card shadow-2xl"

export function PickSlip() {
  const { lockedIn, isConfirming, clearStaged } = useStaging()
  const entries = useStagedEntries()
  if (entries.length === 0 && lockedIn.length === 0) return null

  return (
    <>
      <div aria-hidden className="h-40 lg:h-28" />
      <section aria-label="Pick slip" className="fixed inset-x-0 bottom-0 z-30">
        {lockedIn.length > 0 ? (
          <div
            className={cn(
              DOCKED,
              "lg:absolute lg:right-4 lg:bottom-full lg:mb-4 lg:w-96 lg:rounded-2xl lg:border",
              entries.length === 0 && "pb-[env(safe-area-inset-bottom)]",
            )}
          >
            <LockedIn picks={lockedIn} />
          </div>
        ) : null}
        {entries.length > 0 ? (
          <div className={cn(DOCKED, "pb-[env(safe-area-inset-bottom)]", lockedIn.length > 0 && "max-lg:rounded-none")}>
            <div className="mx-auto flex max-w-[90rem] items-center gap-x-5 gap-y-2.5 px-4 py-3 max-lg:flex-col max-lg:items-stretch">
              <SlipEntries entries={entries} />
              <div className="flex items-center gap-3 max-sm:gap-1">
                <SlipTotals entries={entries} />
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground max-lg:h-11"
                  disabled={isConfirming}
                  onClick={clearStaged}
                >
                  Clear
                </Button>
                <ConfirmButton count={entries.length} />
              </div>
            </div>
          </div>
        ) : null}
      </section>
    </>
  )
}
