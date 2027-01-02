const VISIT_GAP_MS = 30 * 60 * 1000

interface StoredVisit {
  since: number | null
  lastOpened: number
}

function readVisit(key: string): StoredVisit | null {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "null") as StoredVisit | null
    return typeof stored?.lastOpened === "number" ? stored : null
  } catch {
    return null
  }
}

export function recordVisit(userId: string, now = Date.now()): number | null {
  const key = `pulse-picks-visit-${userId}`
  const stored = readVisit(key)
  const isSameVisit = stored !== null && now - stored.lastOpened < VISIT_GAP_MS
  const since = isSameVisit ? stored.since : (stored?.lastOpened ?? null)
  try {
    localStorage.setItem(key, JSON.stringify({ since, lastOpened: now } satisfies StoredVisit))
  } catch {
    return since
  }
  return since
}
