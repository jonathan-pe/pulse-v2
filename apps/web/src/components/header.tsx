import { Link } from '@tanstack/react-router'
import { LogOut, Ticket } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Logo } from '@/components/logo'
import { useAuth } from '@/hooks/useAuth'
import { useOpenLeagues } from '@/hooks/useOpenLeagues'
import { cn } from '@/lib/utils'
import { useRecentForm } from '@/hooks/usePicks'
import { formatPoints } from '@/lib/picks-summary'

function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  const chars = parts.length > 1 ? [parts[0]![0], parts.at(-1)![0]] : [parts[0]?.[0] ?? '?']
  return chars.join('').toUpperCase()
}

const NAV_LINK =
  'flex h-10 shrink-0 items-center rounded-lg px-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:text-foreground'

function MainNav() {
  const { user } = useAuth()
  const leagues = useOpenLeagues()

  return (
    <nav
      aria-label="Main"
      className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] max-lg:order-last max-lg:-mx-1 max-lg:basis-full"
    >
      <Link to="/" activeOptions={{ exact: true }} className={NAV_LINK}>
        Home
      </Link>
      {leagues.map((league) => (
        <Link
          key={league.id}
          to="/sports/$sport/$league"
          params={{ sport: league.sport, league: league.id }}
          className={NAV_LINK}
        >
          {league.label}
        </Link>
      ))}
      {user ? (
        <Link to="/picks" activeOptions={{ includeSearch: false }} className={NAV_LINK}>
          My Picks
        </Link>
      ) : null}
    </nav>
  )
}

function PointsPill() {
  const form = useRecentForm()
  if (!form || form.points.length === 0) return null

  const { totalPoints } = form.stats
  return (
    <Link
      to="/picks"
      aria-label={`${formatPoints(totalPoints)} total points`}
      className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm transition-colors hover:border-primary/40"
    >
      <span className={cn('font-bold tabular-nums', totalPoints >= 0 ? 'text-win' : 'text-loss')}>{formatPoints(totalPoints)}</span>
      <span className="text-muted-foreground">pts</span>
    </Link>
  )
}

export function Header() {
  const { user, isPending, signOut } = useAuth()

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex w-full max-w-[90rem] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 font-heading text-xl font-medium transition-opacity hover:opacity-80"
        >
          <Logo className="size-7" />
          Pulse
        </Link>

        <MainNav />

        <div className="flex shrink-0 items-center gap-2 max-lg:ml-auto">
          <PointsPill />
          {isPending ? null : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    className="rounded-full outline-offset-2 transition-opacity hover:opacity-80"
                  >
                    <Avatar>
                      <AvatarFallback>{initials(user.name)}</AvatarFallback>
                    </Avatar>
                  </button>
                }
              />
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
                    <span className="font-semibold">{user.name}</span>
                    <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem render={<Link to="/picks" />}>
                  <Ticket />
                  My Picks
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={() => void signOut()}>
                  <LogOut />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button variant="ghost" render={<Link to="/sign-in" />}>
                Sign in
              </Button>
              <Button render={<Link to="/sign-up" />}>Sign up</Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
