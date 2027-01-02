import type { EventWithMarkets } from "@pulse/schemas"
import { EventList } from "./event-row"
import { OpenGames } from "./open-games"

function dateLabel({ event }: EventWithMarkets): string {
  return new Date(event.startTime).toLocaleDateString(undefined, { weekday: "short", month: "long", day: "numeric" })
}

export function SportView({ title, leagueIds }: { title: string; leagueIds: readonly string[] }) {
  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 py-8">
      <h1 className="mt-0 mb-6 text-2xl font-medium">{title}</h1>
      <OpenGames leagueIds={leagueIds}>
        {(events) => [...Map.groupBy(events, dateLabel)].map(([label, group]) => <EventList key={label} label={label} events={group} />)}
      </OpenGames>
    </div>
  )
}
