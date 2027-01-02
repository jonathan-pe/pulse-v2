import type { EventWithMarkets } from "@pulse/schemas"
import { formatGameTime, timeAgo } from "@/lib/format"
import { FaceOff } from "./face-off"

function EventRow({ data, showDay }: { data: EventWithMarkets; showDay: boolean }) {
  const { title, isLive, lastSyncedAt, startTime } = data.event

  return (
    <article aria-label={title} className="@container">
      {isLive ? (
        <div className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-ember">
          <span className="size-1.5 shrink-0 rounded-full bg-ember motion-safe:animate-[pulse-dot_1.4s_ease-in-out_infinite]" />
          LIVE
          <span className="font-normal text-muted-foreground">updated {timeAgo(lastSyncedAt)}</span>
        </div>
      ) : (
        <div className="mb-1.5 text-sm text-muted-foreground">{formatGameTime(startTime, showDay)}</div>
      )}
      <FaceOff data={data} />
    </article>
  )
}

export function EventList({ label, events, showDay = false }: { label: string; events: EventWithMarkets[]; showDay?: boolean }) {
  return (
    <section className="mb-10">
      <h2 className="mt-0 mb-4 text-lg font-bold">{label}</h2>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
        {events.map((e) => (
          <EventRow key={e.event.id} data={e} showDay={showDay} />
        ))}
      </div>
    </section>
  )
}
