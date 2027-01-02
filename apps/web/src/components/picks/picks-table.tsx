import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { PickResult, TeamSummary } from '@pulse/schemas'
import type { PickStatus } from '@pulse/shared'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { MARKET_LABEL, describeOutcome, formatFinalScore, formatPercent, formatPoints, pointsColor } from '@/lib/picks-format'
import type { MyPicksSearch, SortField } from '@/lib/picks-search'
import { cn } from '@/lib/utils'
import { TeamBadge } from './team-badge'

const STATUS_BADGE: Record<PickStatus, { label: string; className: string }> = {
  upcoming: { label: 'Upcoming', className: 'bg-muted text-muted-foreground' },
  pending: { label: 'Pending', className: 'bg-ember/15 text-ember' },
  won: { label: 'Won', className: 'bg-win/15 text-win' },
  lost: { label: 'Lost', className: 'bg-loss/15 text-loss' },
}

function Team({ team }: { team: TeamSummary }) {
  return (
    <>
      <TeamBadge className="size-6 shrink-0 rounded-md" team={team} />
      <span className="max-w-28 truncate font-semibold">{team.name}</span>
    </>
  )
}

interface Column {
  label: string
  sortField?: SortField
  width?: number
  className?: string
  cell: (result: PickResult) => ReactNode
}

const NUMERIC = 'font-mono text-sm tabular-nums text-muted-foreground'

const COLUMNS: Column[] = [
  {
    label: 'Event',
    className: 'pl-4',
    cell: ({ event }) => (
      <div className="flex items-center gap-1.5">
        <Team team={event.teamA} />
        <span className="shrink-0 text-xs text-muted-foreground">vs.</span>
        <Team team={event.teamB} />
      </div>
    ),
  },
  {
    label: 'Date',
    sortField: 'date',
    width: 90,
    className: 'text-sm text-muted-foreground',
    cell: ({ event }) => formatDate(event.startTime),
  },
  {
    label: 'Your pick',
    width: 160,
    cell: ({ market, pick }) => (
      <>
        <div>{describeOutcome(market, pick.outcomeIndex)}</div>
        <div className="text-xs text-muted-foreground">{MARKET_LABEL[market.marketType]}</div>
      </>
    ),
  },
  {
    label: 'Odds',
    sortField: 'odds',
    width: 70,
    className: NUMERIC,
    cell: ({ pick }) => formatPercent(Number(pick.priceAtPick)),
  },
  { label: 'Score', width: 80, className: NUMERIC, cell: (result) => formatFinalScore(result) ?? '—' },
  {
    label: 'Result',
    width: 100,
    cell: ({ status }) => (
      <Badge className={cn('border-transparent font-bold tracking-wide uppercase', STATUS_BADGE[status].className)}>
        {STATUS_BADGE[status].label}
      </Badge>
    ),
  },
  {
    label: 'Points',
    sortField: 'points',
    width: 90,
    className: 'pr-4 text-right',
    cell: ({ points }) => (
      <span className={cn('font-mono tabular-nums', points === null ? 'text-muted-foreground' : pointsColor(points))}>
        {points === null ? '—' : formatPoints(points)}
      </span>
    ),
  },
]

function SortButton({ label, direction, onClick }: { label: string; direction: 'asc' | 'desc' | undefined; onClick: () => void }) {
  const Icon = direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('inline-flex items-center gap-1 uppercase transition-colors hover:text-foreground', direction && 'text-foreground')}
    >
      {label}
      <Icon className={cn('size-3', direction ? 'text-primary' : 'text-muted-foreground/60')} />
    </button>
  )
}

export function PicksTable({
  picks,
  search,
  onSort,
}: {
  picks: PickResult[]
  search: MyPicksSearch
  onSort: (field: SortField) => void
}) {
  const activeDirection = search.sortDir ?? 'desc'

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {COLUMNS.map(({ label, sortField, width, className }) => {
            const direction = sortField === (search.sortBy ?? 'date') ? activeDirection : undefined
            return (
              <TableHead
                key={label}
                style={{ width }}
                aria-sort={direction && (direction === 'asc' ? 'ascending' : 'descending')}
                className={cn(className, 'h-auto py-2.5 font-sans text-xs font-bold tracking-wide text-muted-foreground uppercase')}
              >
                {sortField ? <SortButton label={label} direction={direction} onClick={() => onSort(sortField)} /> : label}
              </TableHead>
            )
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {picks.map((result) => (
          <TableRow key={result.pick.id}>
            {COLUMNS.map(({ label, className, cell }) => (
              <TableCell key={label} className={cn('py-3 whitespace-normal', className)}>
                {cell(result)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
