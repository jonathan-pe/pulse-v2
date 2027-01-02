import { createFileRoute, notFound } from '@tanstack/react-router'
import { findLeague } from '@pulse/shared'
import { SportView } from '@/components/picks/sport-view'

export const Route = createFileRoute('/sports/$sport/$league')({
  beforeLoad: ({ params }) => {
    if (findLeague(params.league)?.sport !== params.sport) throw notFound()
  },
  component: LeaguePage,
})

function LeaguePage() {
  const { league } = Route.useParams()

  return <SportView title={findLeague(league)!.label} leagueIds={[league]} />
}
