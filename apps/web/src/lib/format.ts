export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function isToday(iso: string): boolean {
  return new Date(iso).toDateString() === new Date().toDateString()
}

export function formatGameTime(iso: string, showDay: boolean): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: showDay && !isToday(iso) ? 'short' : undefined,
    hour: 'numeric',
    minute: '2-digit',
  })
}

// Coarse on purpose: ingestion is periodic, so this mustn't imply a real-time scoreboard.
export function timeAgo(iso: string): string {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60_000)
  if (minutes < 1) return 'just now'
  return minutes < 60 ? `${minutes}m ago` : `${Math.floor(minutes / 60)}h ago`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? '?'
  const last = parts.length > 1 ? parts.at(-1)![0] : ''
  return (first + last).toUpperCase()
}
