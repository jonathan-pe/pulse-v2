import { useState } from "react"
import { cn } from "@/lib/utils"
import type { TeamSummary } from "@/lib/api"

function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  const chars = parts.length > 1 ? [parts[0]![0], parts.at(-1)![0]] : [parts[0]?.[0] ?? "?"]
  return chars.join("").toUpperCase()
}

export function TeamBadge({ team, className }: { team: TeamSummary; className?: string }) {
  const [imageFailed, setImageFailed] = useState(false)
  const showImage = team.logoUrl && !imageFailed

  if (showImage) {
    return (
      <img
        src={team.logoUrl!}
        alt=""
        // Not rounded-full: some logos (e.g. MLB's) run corner-to-corner and would be clipped.
        className={cn("size-10 shrink-0 rounded-lg bg-muted object-contain p-1", className)}
        onError={() => setImageFailed(true)}
      />
    )
  }

  return (
    <div
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold",
        className,
      )}
      style={
        team.color
          ? { background: `color-mix(in oklch, ${team.color}, transparent 85%)`, color: team.color }
          : { background: "var(--color-accent)", color: "var(--color-primary)" }
      }
    >
      {initials(team.name)}
    </div>
  )
}
