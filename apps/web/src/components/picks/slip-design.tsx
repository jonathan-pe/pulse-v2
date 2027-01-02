import { useSyncExternalStore } from "react"
import { cn } from "@/lib/utils"

const STORAGE_KEY = "pulse-slip-design"
const DESIGNS = [
  { id: "a", label: "Team colors" },
  { id: "b", label: "Risk and reward" },
  { id: "c", label: "Bottom dock" },
] as const

type SlipDesign = (typeof DESIGNS)[number]["id"]

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function readDesign(): SlipDesign {
  return DESIGNS.find((d) => d.id === localStorage.getItem(STORAGE_KEY))?.id ?? "a"
}

export function useSlipDesign(): SlipDesign {
  return useSyncExternalStore(subscribe, readDesign)
}

export function SlipDesignSwitch() {
  const design = useSlipDesign()
  return (
    <div role="group" aria-label="Pick slip design" className="mb-6 flex w-fit max-w-full gap-1 rounded-full bg-foreground p-1 text-background">
      {DESIGNS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={design === id}
          onClick={() => {
            localStorage.setItem(STORAGE_KEY, id)
            listeners.forEach((notify) => notify())
          }}
          className={cn(
            "min-h-9 rounded-full px-3 text-sm leading-tight font-bold max-sm:text-xs",
            design === id && "bg-primary text-primary-foreground",
          )}
        >
          {id.toUpperCase()} · {label}
        </button>
      ))}
    </div>
  )
}
