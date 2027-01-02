import { cn } from '@/lib/utils'
import { formatPercent, formatPoints } from '@/lib/picks-summary'
import type { GroupBreakdown } from '@/lib/api'

export function BreakdownChart({ data }: { data: GroupBreakdown[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-4 p-0">
      {data.toSorted((a, b) => b.winRate - a.winRate).map((group) => (
        <li key={group.key} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-x-3 text-sm tabular-nums">
          <span className="font-semibold">{group.label}</span>
          <span aria-hidden className="relative h-3.5 rounded-full bg-secondary">
            <span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${group.winRate * 100}%` }} />
            <span className="absolute -inset-y-1 left-1/2 w-0.5 -translate-x-1/2 bg-foreground" />
          </span>
          <strong className="w-10 text-right">{formatPercent(group.winRate)}</strong>
          <span className="col-start-2 col-end-4 mt-1 flex justify-between text-xs text-muted-foreground">
            <span>
              {group.won} won, {group.lost} lost
            </span>
            <span className={cn('font-semibold', group.points >= 0 ? 'text-win' : 'text-loss')}>{formatPoints(group.points)} pts</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
