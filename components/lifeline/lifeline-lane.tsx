import type { LifelineEvent } from "./types"

/**
 * Lanes are the one piece of colour on an otherwise typographic rail.
 *
 * The rail carries five kinds of event and, read as plain text, they all look
 * the same: a paper, a product launch, a regulation and a machine doing
 * something no machine had done before are indistinguishable at a glance. The
 * dot is the smallest mark that separates them, and it doubles as the reason
 * the legend at the foot of the page means anything.
 *
 * Colours are picked to stay legible on both themes rather than to match any
 * brand, and to be distinguishable without relying on hue alone: the legend
 * spells each one out in words, so colour is never the only carrier.
 */
export const LIFELINE_LANES = {
  firsts: { label: "A machine first", light: "#B45309", dark: "#F59E0B" },
  research: { label: "Idea", light: "#4338CA", dark: "#818CF8" },
  capability: { label: "Model", light: "#0F766E", dark: "#2DD4BF" },
  product: { label: "Product", light: "#0369A1", dark: "#38BDF8" },
  policy: { label: "Policy", light: "#9F1239", dark: "#FB7185" },
} as const

export type LifelineLane = keyof typeof LIFELINE_LANES

export function getLifelineEventLane(event: LifelineEvent): LifelineLane | undefined {
  if (typeof event === "object" && !Array.isArray(event) && "lane" in event) {
    const lane = (event as { lane?: string }).lane
    if (lane && lane in LIFELINE_LANES) return lane as LifelineLane
  }
  return undefined
}

/**
 * Sits in the text's left margin rather than in the flow, so a wrapping event
 * still aligns with the one above it. Without the negative offset the second
 * line of every event would hang off by the dot's width.
 */
export function LifelineLaneDot({ lane }: { lane: LifelineLane }) {
  const { label, light, dark } = LIFELINE_LANES[lane]
  return (
    <span
      aria-label={label}
      title={label}
      className="pointer-events-none absolute -left-3.5 top-[0.55em] h-1.5 w-1.5 rounded-full bg-[var(--lane)] opacity-70 transition-opacity duration-300 group-hover:opacity-100 dark:bg-[var(--lane-dark)]"
      style={{ "--lane": light, "--lane-dark": dark } as React.CSSProperties}
    />
  )
}

export function LifelineLaneLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-zinc-500">
      {Object.entries(LIFELINE_LANES).map(([key, lane]) => (
        <li key={key} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lane)] dark:bg-[var(--lane-dark)]"
            style={{ "--lane": lane.light, "--lane-dark": lane.dark } as React.CSSProperties}
          />
          <span>{lane.label}</span>
        </li>
      ))}
    </ul>
  )
}
