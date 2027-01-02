import { createFileRoute } from '@tanstack/react-router'
import { LEAGUES, findSport } from '@pulse/shared'
import { SportView } from '@/components/picks/sport-view'

export const Route = createFileRoute('/sports/$sport/')({
  component: SportPage,
})

function SportPage() {
  const { sport } = Route.useParams()
  const leagueIds = LEAGUES.filter((l) => l.sport === sport).map((l) => l.id)

  return <SportView title={findSport(sport)!.label} leagueIds={leagueIds} />
}
