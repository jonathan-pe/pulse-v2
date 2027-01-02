import { useState, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { ArrowDown, ArrowUp, ChevronUp, X } from "lucide-react"
import { calculateLossPoints, calculateWinPoints, cannotHoldBoth } from "@pulse/shared"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"
import { useMarkets } from "@/hooks/usePicks"
import { useStaging, type StagedPick } from "@/hooks/usePicksStaging"
import { teamFill } from "@/lib/color"
import { MARKET_LABEL, formatPoints } from "@/lib/picks-summary"
import { LockedIn } from "./locked-in"
import { SlipDesignSwitch, useSlipDesign } from "./slip-design"
import { TeamBadge } from "./team-badge"

const winPoints = (entry: StagedPick) => calculateWinPoints(Number(entry.price))
const lossPoints = (entry: StagedPick) => calculateLossPoints(Number(entry.price))
const marketAndChance = (entry: StagedPick) => `${MARKET_LABEL[entry.marketType]}, ${(Number(entry.price) * 100).toFixed(1)}%`
const picksCount = (count: number) => `${count} ${count === 1 ? "pick" : "picks"}`

function slipTotals(entries: StagedPick[]): { hit: number; miss: number } {
  const sum = (score: (entry: StagedPick) => number) => entries.reduce((total, e) => total + score(e), 0)
  return { hit: sum(winPoints), miss: sum(lossPoints) }
}

// Groups keep first-staged order so they don't jump around while being built.
function groupByEvent(entries: StagedPick[]): { eventId: string; eventTitle: string; picks: StagedPick[] }[] {
  const groups = new Map<string, StagedPick[]>()
  for (const entry of entries) groups.set(entry.eventId, [...(groups.get(entry.eventId) ?? []), entry])
  return [...groups].map(([eventId, picks]) => ({ eventId, eventTitle: picks[0]!.eventTitle, picks }))
}

function EntryBadge({ entry, className }: { entry: StagedPick; className?: string }) {
  if (entry.teamLogoUrl || entry.teamColor) {
    const name = entry.outcomeName.replace(/\s*[+−-].*$/, "")
    return (
      <TeamBadge
        className={cn("size-9 shrink-0", className)}
        team={{ name, logoUrl: entry.teamLogoUrl ?? null, color: entry.teamColor ?? null, record: null }}
      />
    )
  }
  const Icon = entry.tone === "win" ? ArrowUp : ArrowDown
  return (
    <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground", className)}>
      <Icon className="size-4.5" strokeWidth={2.5} />
    </div>
  )
}

function EntryNotes({ entry }: { entry: StagedPick }) {
  const { errors } = useStaging()
  const { data } = useMarkets()
  const error = errors.get(entry.marketId)
  const game = data?.events.find(({ event }) => event.id === entry.eventId)
  const rival = game?.markets.find(
    (m) => m.yourPick && cannotHoldBoth(entry, { eventId: entry.eventId, marketId: m.id, marketType: m.marketType }),
  )
  const rivalTeam = rival?.yourPick?.outcomeIndex === 0 ? rival.outcomeAName : rival?.outcomeBName

  return (
    <>
      {rival ? (
        <div className="mt-1 text-xs text-muted-foreground">
          Replaces your {rivalTeam} {MARKET_LABEL[rival.marketType].toLowerCase()} pick
        </div>
      ) : null}
      {error ? <div className="mt-1 text-xs text-destructive">{error}</div> : null}
    </>
  )
}

function RemoveButton({ entry, className }: { entry: StagedPick; className?: string }) {
  const { unstage, isConfirming } = useStaging()
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={isConfirming}
      onClick={() => unstage(entry.marketId)}
      aria-label={`Remove ${entry.outcomeName}`}
      className={cn("shrink-0 max-lg:size-11", className)}
    >
      <X className="size-4" />
    </Button>
  )
}

function PointsPair({ entry }: { entry: StagedPick }) {
  return (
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
  )
}

function TeamEntry({ entry }: { entry: StagedPick }) {
  return (
    <div>
      <div
        className="flex min-h-15 items-center gap-2.5 rounded-xl py-2.5 pr-1 pl-2.5 text-white motion-safe:animate-[lock-land_0.2s_ease-out]"
        style={{ backgroundColor: teamFill(entry.teamColor ?? null) }}
      >
        <EntryBadge entry={entry} className={entry.teamLogoUrl ? "bg-white" : "bg-white/15! text-white!"} />
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-base leading-tight font-bold">{entry.outcomeName}</div>
          <div className="mt-0.5 text-xs leading-tight">{marketAndChance(entry)}</div>
        </div>
        <PointsPair entry={entry} />
        <RemoveButton entry={entry} className="-ml-1.5 text-white hover:bg-white/20 hover:text-white" />
      </div>
      <EntryNotes entry={entry} />
    </div>
  )
}

function SwingBar({ miss, hit, missScale, hitScale, className }: { miss: number; hit: number; missScale: number; hitScale: number; className?: string }) {
  const range = missScale + hitScale
  return (
    <div aria-hidden className={cn("flex h-2 gap-0.5", className)}>
      <div className="flex justify-end" style={{ width: `${(missScale / range) * 100}%` }}>
        <div className="h-full rounded-l-full bg-loss transition-[width] duration-300" style={{ width: `${(Math.abs(miss) / missScale) * 100}%` }} />
      </div>
      <div className="flex-1">
        <div className="h-full rounded-r-full bg-win transition-[width] duration-300" style={{ width: `${(hit / hitScale) * 100}%` }} />
      </div>
    </div>
  )
}

function SwingEntry({ entry, missScale, hitScale }: { entry: StagedPick; missScale: number; hitScale: number }) {
  return (
    <div>
      <div className="flex items-center gap-2.5">
        <EntryBadge entry={entry} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm leading-tight font-bold">{entry.outcomeName}</div>
          <div className="text-xs leading-tight text-muted-foreground">{marketAndChance(entry)}</div>
        </div>
        <RemoveButton entry={entry} className="-mr-2 text-muted-foreground" />
      </div>
      <div className="mt-1.5 flex items-center gap-2 text-sm font-bold tabular-nums">
        <span className="w-11 shrink-0 text-loss">
          <span className="sr-only">If it misses </span>
          {formatPoints(lossPoints(entry))}
        </span>
        <SwingBar className="flex-1" miss={lossPoints(entry)} hit={winPoints(entry)} missScale={missScale} hitScale={hitScale} />
        <span className="w-11 shrink-0 text-right text-win">
          <span className="sr-only">If it hits </span>
          {formatPoints(winPoints(entry))}
        </span>
      </div>
      <EntryNotes entry={entry} />
    </div>
  )
}

function SlipEntries({ entries }: { entries: StagedPick[] }) {
  const design = useSlipDesign()
  const missScale = Math.max(...entries.map((e) => Math.abs(lossPoints(e))))
  const hitScale = Math.max(...entries.map(winPoints))

  return (
    <div className="flex flex-col gap-4 px-4 pb-4">
      {groupByEvent(entries).map((group) => (
        <div key={group.eventId}>
          <div className="mb-1.5 truncate text-xs text-muted-foreground">{group.eventTitle}</div>
          <div className={cn("flex flex-col", design === "a" ? "gap-1.5" : "gap-4")}>
            {group.picks.map((entry) =>
              design === "a" ? (
                <TeamEntry key={entry.marketId} entry={entry} />
              ) : (
                <SwingEntry key={entry.marketId} entry={entry} missScale={missScale} hitScale={hitScale} />
              ),
            )}
          </div>
        </div>
      ))}
    </div>
  )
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
      {isConfirming ? "Confirming…" : `Confirm ${picksCount(count)}`}
    </Button>
  )
}

function ClearButton({ className }: { className?: string }) {
  const { isConfirming, clearStaged } = useStaging()
  return (
    <Button variant="ghost" size="sm" className={cn("text-muted-foreground max-lg:h-11", className)} disabled={isConfirming} onClick={clearStaged}>
      Clear
    </Button>
  )
}

function SwingSummary({ entries }: { entries: StagedPick[] }) {
  const { hit, miss } = slipTotals(entries)
  return (
    <div className="px-4 pb-5">
      <div className="flex items-end justify-between gap-3 tabular-nums">
        <div>
          <div className="text-xs text-muted-foreground">All miss</div>
          <div className="text-2xl leading-tight font-extrabold tracking-tight text-loss">{formatPoints(miss)}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground">All hit</div>
          <div className="text-4xl leading-tight font-extrabold tracking-tight text-win">{formatPoints(hit)}</div>
        </div>
      </div>
      <SwingBar className="mt-1.5 h-3.5" miss={miss} hit={hit} missScale={Math.abs(miss)} hitScale={hit} />
    </div>
  )
}

function PanelSlip({ entries }: { entries: StagedPick[] }) {
  const { user } = useAuth()
  const { lockedIn } = useStaging()
  const design = useSlipDesign()
  const totals = slipTotals(entries)

  return (
    <div className="sticky top-20 flex max-h-[calc(100svh-6rem)] flex-col overflow-hidden rounded-2xl bg-card shadow-sm max-lg:hidden">
      {lockedIn.length > 0 ? <LockedIn picks={lockedIn} /> : null}
      {entries.length > 0 ? (
        <>
          <div className="flex items-center justify-between py-3 pr-2 pl-4">
            <span className="text-lg font-bold">{picksCount(entries.length)}</span>
            <ClearButton />
          </div>
          {design === "b" ? <SwingSummary entries={entries} /> : null}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <SlipEntries entries={entries} />
          </div>
          <div className="border-t border-border p-4">
            {design === "a" ? (
              <div className="mb-3 flex items-baseline justify-between gap-3 tabular-nums">
                <span>
                  <span className="text-3xl leading-none font-extrabold tracking-tight text-win">{formatPoints(totals.hit)}</span>
                  <span className="ml-1.5 text-sm text-muted-foreground">if all hit</span>
                </span>
                <span className="text-sm text-muted-foreground">
                  <span className="font-bold text-loss">{formatPoints(totals.miss)}</span> if all miss
                </span>
              </div>
            ) : null}
            {user ? null : <p className="pb-2 text-center text-xs text-muted-foreground">Sign in to confirm your picks.</p>}
            <ConfirmButton count={entries.length} className="h-11 w-full text-base font-semibold" />
          </div>
        </>
      ) : lockedIn.length === 0 ? (
        <div className="p-4">
          <p className="text-lg font-bold text-foreground">No picks yet</p>
          <p className="pt-1 text-sm text-muted-foreground">Click a team to start. Longshots pay more.</p>
        </div>
      ) : null}
    </div>
  )
}

function BarTotals({ entries }: { entries: StagedPick[] }) {
  const { errors } = useStaging()
  const totals = slipTotals(entries)
  const failedCount = entries.filter((e) => errors.has(e.marketId)).length
  return (
    <span className="min-w-0">
      <span className="block text-sm font-semibold">{picksCount(entries.length)}</span>
      {failedCount > 0 ? (
        <span className="block text-xs text-destructive">{failedCount} couldn't be confirmed</span>
      ) : (
        <span className="block text-sm font-bold whitespace-nowrap tabular-nums">
          <span className="text-win">{formatPoints(totals.hit)}</span>
          <span className="font-normal text-muted-foreground"> or </span>
          <span className="text-loss">{formatPoints(totals.miss)}</span>
        </span>
      )}
    </span>
  )
}

const BOTTOM_BAR =
  "fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-2xl"

function MobileSlip({ entries }: { entries: StagedPick[] }) {
  const { lockedIn } = useStaging()
  const design = useSlipDesign()
  const [isOpen, setIsOpen] = useState(false)
  if (entries.length === 0 && lockedIn.length === 0) return null

  return (
    <>
      <div aria-hidden className="h-20 lg:hidden" />
      <div className={cn(BOTTOM_BAR, "lg:hidden")}>
        {lockedIn.length > 0 ? <LockedIn picks={lockedIn} /> : null}
        {entries.length > 0 ? (
          <>
            {isOpen ? (
              <div className="max-h-[55svh] overflow-y-auto overscroll-contain">
                <div className="flex items-center justify-between pt-2 pr-2 pl-4">
                  <span className="text-lg font-bold">Your picks</span>
                  <ClearButton />
                </div>
                {design === "b" ? <SwingSummary entries={entries} /> : null}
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
                <BarTotals entries={entries} />
              </button>
              <ConfirmButton count={entries.length} className="h-11 px-4 text-base font-semibold" />
            </div>
          </>
        ) : null}
      </div>
    </>
  )
}

function DockChip({ entry }: { entry: StagedPick }) {
  return (
    <li className="w-60 shrink-0">
      <div
        className="flex items-center gap-2 rounded-xl py-2 pl-3 text-white motion-safe:animate-[lock-land_0.2s_ease-out]"
        style={{ backgroundColor: teamFill(entry.teamColor ?? null) }}
      >
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm leading-tight font-bold">{entry.outcomeName}</div>
          <div className="truncate text-xs leading-tight">{entry.marketType === "totals" ? entry.eventTitle : marketAndChance(entry)}</div>
        </div>
        <PointsPair entry={entry} />
        <RemoveButton entry={entry} className="-ml-1.5 text-white hover:bg-white/20 hover:text-white" />
      </div>
      <EntryNotes entry={entry} />
    </li>
  )
}

function DockSlip({ entries }: { entries: StagedPick[] }) {
  const { lockedIn } = useStaging()
  const totals = slipTotals(entries)
  if (entries.length === 0 && lockedIn.length === 0) return null

  return (
    <>
      <div aria-hidden className="h-36 lg:h-24" />
      {lockedIn.length > 0 ? (
        <div
          className={cn(
            BOTTOM_BAR,
            "lg:right-4 lg:left-auto lg:w-96 lg:rounded-2xl lg:border",
            entries.length > 0 ? "bottom-36 lg:bottom-28" : "lg:bottom-4",
          )}
        >
          <LockedIn picks={lockedIn} />
        </div>
      ) : null}
      {entries.length > 0 ? (
        <div className={BOTTOM_BAR}>
          <div className="mx-auto flex max-w-[90rem] items-center gap-x-5 gap-y-2.5 px-4 py-3 max-lg:flex-col max-lg:items-stretch">
            <ul className="m-0 flex min-w-0 flex-1 list-none items-start gap-2 overflow-x-auto p-0 max-lg:-mx-4 max-lg:px-4">
              {entries.map((entry) => (
                <DockChip key={entry.marketId} entry={entry} />
              ))}
            </ul>
            <div className="flex items-center gap-3">
              <span className="flex-1 lg:hidden">
                <BarTotals entries={entries} />
              </span>
              <span className="text-right whitespace-nowrap tabular-nums max-lg:hidden">
                <span className="block text-2xl leading-tight font-extrabold tracking-tight text-win">{formatPoints(totals.hit)}</span>
                <span className="block text-xs text-muted-foreground">
                  or <span className="font-bold text-loss">{formatPoints(totals.miss)}</span> if all miss
                </span>
              </span>
              <ClearButton />
              <ConfirmButton count={entries.length} className="h-11 px-5 text-base font-semibold" />
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

export function WithPickSlip({ children }: { children: ReactNode }) {
  const { staged } = useStaging()
  const design = useSlipDesign()
  const entries = [...staged.values()]

  return (
    <>
      <SlipDesignSwitch />
      <div className={cn("grid items-start gap-5", design === "c" ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_380px] max-lg:grid-cols-[minmax(0,1fr)]")}>
        <div className="min-w-0">{children}</div>
        {design === "c" ? null : <PanelSlip entries={entries} />}
      </div>
      {design === "c" ? <DockSlip entries={entries} /> : <MobileSlip entries={entries} />}
    </>
  )
}
