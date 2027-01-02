import { createFileRoute } from '@tanstack/react-router'
import type { EventWithMarkets } from '@pulse/schemas'
import { EventList } from '@/components/picks/event-row'
import { FeaturedGame } from '@/components/picks/featured-game'
import { OpenGames } from '@/components/picks/open-games'
import { PulseLine } from '@/components/picks/pulse-line'

export const Route = createFileRoute('/')({
  component: HomePage,
})

const POPULAR_LIMIT = 6

function PopularGames({ events }: { events: EventWithMarkets[] }) {
  const popular = events.toSorted((a, b) => Number(b.event.volume) - Number(a.event.volume)).slice(0, POPULAR_LIMIT)
  const featured = popular[0]?.markets.some((m) => m.marketType === 'moneyline') ? popular[0] : undefined
  const listed = featured ? popular.slice(1) : popular

  return (
    <>
      {featured ? <FeaturedGame data={featured} /> : null}
      {listed.length > 0 ? <EventList label={featured ? 'More popular games' : 'Popular'} events={listed} showDay /> : null}
    </>
  )
}

function HomePage() {
  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 py-8">
      <PulseLine />
      <OpenGames>{(events) => <PopularGames events={events} />}</OpenGames>
    </div>
  )
}
