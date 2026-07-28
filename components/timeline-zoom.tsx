"use client"

import { useState } from "react"
import { Lifeline } from "@/components/lifeline/lifeline"
import type { LifelineRecord } from "@/lib/lifeline-data"
import { cn } from "@/lib/utils"

type Zoom = "months" | "years"

/**
 * The rail at two granularities.
 *
 * Monthly is the default and the point of the page: since 2022 the story moves
 * in weeks, and a single 2023 column cannot hold ChatGPT, GPT-4 and the
 * reasoning turn without becoming the wall of text this design exists to
 * avoid. Yearly is the zoom-out, and it is what puts those four years back in
 * the context of the decade that produced them.
 *
 * Switching remounts the Lifeline via `key`, which replays its intro sweep.
 * That is deliberate: the sweep redraws the axis at its new scale, so the
 * change of granularity is legible instead of the columns silently reflowing.
 */
export function TimelineZoom({
  months,
  years,
}: {
  months: LifelineRecord
  years: LifelineRecord
}) {
  const [zoom, setZoom] = useState<Zoom>("months")
  const active = zoom === "months" ? months : years

  return (
    <>
      <ZoomControl zoom={zoom} onChange={setZoom} />
      <Lifeline
        key={zoom}
        markers={active.markers}
        birthYear={active.birthYear}
        title={active.name}
        mode="page"
        className="h-full"
        axisLabels={
          zoom === "months"
            ? { upper: "Year", lower: "Month" }
            : { upper: "+Yrs", lower: "Year" }
        }
      />
    </>
  )
}

function ZoomControl({
  zoom,
  onChange,
}: {
  zoom: Zoom
  onChange: (z: Zoom) => void
}) {
  return (
    <div
      role="group"
      aria-label="Timeline detail"
      // Sits over the rail rather than in the nav so it stays reachable at any
      // scroll position on a rail that scrolls sideways. top-20 clears the
      // 64px fixed nav, which was covering it at top-4.
      className="pointer-events-auto absolute right-6 top-20 z-40 flex items-center gap-0.5 rounded-lg bg-white/80 p-0.5 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] backdrop-blur-sm dark:bg-black/70 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
    >
      {(
        [
          ["months", "Months", "2022 to now, month by month"],
          ["years", "Years", "2012 to now, year by year"],
        ] as const
      ).map(([value, label, hint]) => {
        const selected = zoom === value
        return (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            aria-pressed={selected}
            title={hint}
            className={cn(
              // Concentric radius: 8px outer with 2px padding wants 6px inner.
              // Minimum 40px hit area for a dense desktop control, met by the
              // horizontal padding plus the 32px line box.
              "rounded-md px-3 py-1.5 text-[13px] leading-4 transition-[color,background-color,scale] duration-150 ease-out",
              "active:scale-[0.96]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current",
              selected
                ? "bg-black/[0.06] text-black dark:bg-white/10 dark:text-white"
                : "text-zinc-500 hover:text-black dark:hover:text-white",
            )}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
