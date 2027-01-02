import type { ReactNode } from 'react'
import { ListFilter, X } from 'lucide-react'
import { LEAGUES, MARKET_TYPES } from '@pulse/shared'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { MARKET_LABEL } from '@/lib/picks-format'
import { NO_FILTERS, hasActiveFilters, type MyPicksSearch } from '@/lib/picks-search'
import { cn } from '@/lib/utils'

interface Option<T extends string> {
  value: T
  label: ReactNode
}

function statusOption<T extends string>(value: T, label: string, dotClass: string): Option<T> {
  return {
    value,
    label: (
      <span className="inline-flex items-center gap-1.5">
        <span className={cn('size-1.5 shrink-0 rounded-full', dotClass)} />
        {label}
      </span>
    ),
  }
}

const LEAGUE_OPTIONS: Option<string>[] = LEAGUES.map(({ id, label }) => ({ value: id, label }))
const MARKET_OPTIONS = MARKET_TYPES.map((value) => ({ value, label: MARKET_LABEL[value] }))
const STATUS_OPTIONS = [
  statusOption('won', 'Won', 'bg-win'),
  statusOption('lost', 'Lost', 'bg-loss'),
  statusOption('pending', 'Pending', 'bg-ember'),
  statusOption('upcoming', 'Upcoming', 'bg-muted-foreground'),
]

const ALL = '__all__'

function FilterSelect<T extends string>({
  label,
  allLabel,
  options,
  value,
  onChange,
}: {
  label: string
  allLabel: string
  options: readonly Option<T>[]
  value: T | undefined
  onChange: (value: T | undefined) => void
}) {
  return (
    <Select value={value ?? ALL} onValueChange={(next) => onChange(next === ALL ? undefined : (next as T))}>
      <SelectTrigger size="sm" className="bg-card" aria-label={label}>
        <SelectValue>{(current: string) => options.find((o) => o.value === current)?.label ?? allLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function DateInput({ label, value, onChange }: { label: string; value: string | undefined; onChange: (value: string | undefined) => void }) {
  return (
    <Input
      type="date"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value || undefined)}
      className="h-6 w-30 border-none bg-transparent p-0 text-xs shadow-none focus-visible:ring-0"
      aria-label={label}
    />
  )
}

export function PicksFilterBar({
  search,
  onChange,
}: {
  search: MyPicksSearch
  onChange: (patch: Partial<MyPicksSearch>) => void
}) {
  const setFilter = (patch: Partial<MyPicksSearch>) => onChange({ ...patch, page: undefined })

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 p-2">
      <div className="flex items-center gap-1.5 pr-1 pl-1.5 text-muted-foreground">
        <ListFilter className="size-3.5" strokeWidth={2.25} />
        <span className="font-mono text-xs font-bold tracking-wide uppercase">Filter</span>
      </div>

      <FilterSelect
        label="Filter by league"
        allLabel="All leagues"
        options={LEAGUE_OPTIONS}
        value={search.league}
        onChange={(league) => setFilter({ league })}
      />
      <FilterSelect
        label="Filter by market type"
        allLabel="All markets"
        options={MARKET_OPTIONS}
        value={search.marketType}
        onChange={(marketType) => setFilter({ marketType })}
      />
      <FilterSelect
        label="Filter by result"
        allLabel="All results"
        options={STATUS_OPTIONS}
        value={search.status}
        onChange={(status) => setFilter({ status })}
      />

      <div className="flex items-center gap-1.5 rounded-lg border border-input bg-card px-2 py-0.5">
        <DateInput label="From date" value={search.from} onChange={(from) => setFilter({ from })} />
        <span className="text-xs text-muted-foreground">–</span>
        <DateInput label="To date" value={search.to} onChange={(to) => setFilter({ to })} />
      </div>

      {hasActiveFilters(search) ? (
        <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={() => setFilter(NO_FILTERS)}>
          <X data-icon="inline-start" />
          Clear
        </Button>
      ) : null}
    </div>
  )
}
