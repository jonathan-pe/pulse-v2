import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { ArrowDown, ArrowUp, ChevronUp, Ticket, Trash2 } from "lucide-react"
import { calculateLossPoints, calculateWinPoints, cannotHoldBoth } from "@pulse/shared"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"
import { useMarkets } from "@/hooks/usePicks"
import { useStaging, type StagedPick } from "@/hooks/usePicksStaging"
import { MARKET_LABEL, formatPoints } from "@/lib/picks-summary"
import { LockedIn } from "./locked-in"
import { TeamBadge } from "./team-badge"

function Notch({ side }: { side: "left" | "right" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "absolute top-0 size-3.5 -translate-y-1/2 rounded-full bg-background",
        side === "left" ? "left-0 -translate-x-1/2" : "right-0 translate-x-1/2",
      )}
    />
  )
}

function EntryBadge({ entry }: { entry: StagedPick }) {
  if (entry.teamLogoUrl || entry.teamColor) {
    const name = entry.outcomeName.replace(/\s*[+−-].*$/, "")
    return (
      <TeamBadge
        className="size-9 shrink-0 rounded-md"
        team={{ name, logoUrl: entry.teamLogoUrl ?? null, color: entry.teamColor ?? null, record: null }}
      />
    )
  }
  const isOver = entry.tone === "win"
  const Icon = isOver ? ArrowUp : ArrowDown
  return (
    <div
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-md",
        isOver ? "bg-win/15 text-win" : "bg-destructive/15 text-destructive",
      )}
    >
      <Icon className="size-4.5" strokeWidth={2.5} />
    </div>
  )
}

function slipTotals(entries: StagedPick[]): { hit: string; miss: string } {
  const sum = (score: (p: number) => number) => entries.reduce((total, e) => total + score(Number(e.price)), 0)
  return { hit: formatPoints(sum(calculateWinPoints)), miss: formatPoints(sum(calculateLossPoints)) }
}

// Groups keep first-staged order so they don't jump around while being built.
function groupByEvent(entries: StagedPick[]): { eventId: string; eventTitle: string; picks: StagedPick[] }[] {
  const order: string[] = []
  const picksByEvent = new Map<string, StagedPick[]>()
  for (const entry of entries) {
    const list = picksByEvent.get(entry.eventId)
    if (list) {
      list.push(entry)
    } else {
      picksByEvent.set(entry.eventId, [entry])
      order.push(entry.eventId)
    }
  }
  return order.map((eventId) => {
    const picks = picksByEvent.get(eventId)!
    return { eventId, eventTitle: picks[0]!.eventTitle, picks }
  })
}

function SlipEntries({ entries }: { entries: StagedPick[] }) {
  const { errors, unstage } = useStaging()
  const { data } = useMarkets()

  function replacedLabel(entry: StagedPick): string | undefined {
    const game = data?.events.find(({ event }) => event.id === entry.eventId)
    const rival = game?.markets.find(
      (m) => m.yourPick && cannotHoldBoth(entry, { eventId: entry.eventId, marketId: m.id, marketType: m.marketType }),
    )
    if (!rival?.yourPick) return undefined
    const team = rival.yourPick.outcomeIndex === 0 ? rival.outcomeAName : rival.outcomeBName
    return `${team} ${MARKET_LABEL[rival.marketType].toLowerCase()}`
  }

  return groupByEvent(entries).map((group, gi) => (
    <div key={group.eventId} className="relative border-b border-dashed border-border px-4 py-3">
      {gi > 0 ? (
        <>
          <Notch side="left" />
          <Notch side="right" />
        </>
      ) : null}
      <div className="mb-2 truncate text-xs text-muted-foreground">{group.eventTitle}</div>
      <div className="flex flex-col gap-2.5">
        {group.picks.map((entry) => {
          const error = errors.get(entry.marketId)
          const replaced = replacedLabel(entry)
          return (
            <div key={entry.marketId}>
              <div className="flex items-center gap-2">
                <EntryBadge entry={entry} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm leading-tight font-semibold">{entry.outcomeName}</div>
                  <div className="text-xs leading-tight text-muted-foreground">
                    {MARKET_LABEL[entry.marketType]} at {(Number(entry.price) * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="shrink-0 text-right font-mono text-sm leading-tight font-bold tabular-nums">
                  <div className="text-win">
                    <span className="sr-only">If it hits </span>
                    {formatPoints(calculateWinPoints(Number(entry.price)))}
                  </div>
                  <div className="text-loss">
                    <span className="sr-only">If it misses </span>
                    {formatPoints(calculateLossPoints(Number(entry.price)))}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => unstage(entry.marketId)}
                  aria-label={`Remove ${entry.outcomeName}`}
                  className="-mr-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive max-lg:size-11"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              {replaced ? <div className="mt-1 text-xs text-muted-foreground">Replaces your {replaced} pick</div> : null}
              {error ? <div className="mt-1 text-xs text-destructive">{error}</div> : null}
            </div>
          )
        })}
      </div>
    </div>
  ))
}

function ConfirmButton({ count, className }: { count: number; className?: string }) {
  const { user } = useAuth()
  const { isConfirming, confirmAll } = useStaging()

  if (!user) {
    return (
      <Button className={className} nativeButton={false} render={<Link to="/sign-in" />}>
        Sign in
      </Button>
    )
  }
  return (
    <Button className={className} disabled={isConfirming} onClick={() => void confirmAll()}>
      {isConfirming ? "Confirming…" : `Confirm ${count} ${count === 1 ? "pick" : "picks"}`}
    </Button>
  )
}

export function PickSlip() {
  const { staged, lockedIn } = useStaging()
  const entries = [...staged.values()]

  return (
    <>
      <DesktopSlip entries={entries} />
      {entries.length > 0 || lockedIn.length > 0 ? <MobileSlip entries={entries} /> : null}
    </>
  )
}

function DesktopSlip({ entries }: { entries: StagedPick[] }) {
  const { user } = useAuth()
  const { lockedIn, isConfirming, clearStaged } = useStaging()
  const totals = slipTotals(entries)

  return (
    <div className="sticky top-20 overflow-hidden rounded-2xl bg-card shadow-sm max-lg:hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
        <span className="flex items-center gap-1.5 font-semibold">
          <Ticket className="size-4 text-muted-foreground" />
          Picks
        </span>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {entries.length > 0 ? entries.length : null}
        </span>
      </div>

      {lockedIn.length > 0 ? <LockedIn picks={lockedIn} /> : null}
      {entries.length === 0 && lockedIn.length > 0 ? null : entries.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-balance text-muted-foreground">
          Click a price to add it here. The smaller number is the points you earn if it hits, so longshots pay more.
        </p>
      ) : (
        <>
          <SlipEntries entries={entries} />
          <div className="relative grid grid-cols-2 gap-3 px-4 pt-3.5">
            <Notch side="left" />
            <Notch side="right" />
            <div>
              <div className="text-xs text-muted-foreground">If they all hit</div>
              <div className="text-2xl font-extrabold tracking-tight text-win tabular-nums">{totals.hit}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">If they all miss</div>
              <div className="text-2xl font-extrabold tracking-tight text-loss tabular-nums">{totals.miss}</div>
            </div>
          </div>
          <div className="flex flex-col gap-1.5 px-4 py-3.5">
            {user ? null : <p className="text-center text-xs text-muted-foreground">Sign in to confirm your picks.</p>}
            <ConfirmButton count={entries.length} className="h-10 text-base font-semibold" />
            <Button variant="ghost" size="sm" disabled={isConfirming} onClick={clearStaged}>
              Clear
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

function MobileSlip({ entries }: { entries: StagedPick[] }) {
  const { errors, lockedIn, isConfirming, clearStaged } = useStaging()
  const [isOpen, setIsOpen] = useState(false)
  const totals = slipTotals(entries)
  const failedCount = entries.filter((e) => errors.has(e.marketId)).length

  return (
    <>
      <div aria-hidden className="h-20 lg:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-2xl lg:hidden">
        {lockedIn.length > 0 ? <LockedIn picks={lockedIn} /> : null}
        {entries.length === 0 ? null : (
        <>
        {isOpen ? (
          <div className="max-h-[55svh] overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between pt-2 pr-2 pl-4">
              <span className="font-semibold">Picks</span>
              <Button variant="ghost" className="h-11" disabled={isConfirming} onClick={clearStaged}>
                Clear
              </Button>
            </div>
            <SlipEntries entries={entries} />
          </div>
        ) : null}
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setIsOpen((open) => !open)}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"
          >
            <ChevronUp className={cn("size-4 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")} />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">
                {entries.length} {entries.length === 1 ? "pick" : "picks"}
              </span>
              {failedCount > 0 ? (
                <span className="block text-xs text-destructive">{failedCount} couldn't be confirmed</span>
              ) : (
                <span className="block text-sm font-bold whitespace-nowrap tabular-nums">
                  <span className="text-win">{totals.hit}</span>
                  <span className="font-normal text-muted-foreground"> or </span>
                  <span className="text-loss">{totals.miss}</span>
                </span>
              )}
            </span>
          </button>
          <ConfirmButton count={entries.length} className="h-11 px-4 text-base font-semibold" />
        </div>
        </>
        )}
      </div>
    </>
  )
}
