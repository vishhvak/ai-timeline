import {
  LifelineFooter,
  LifelineNav,
  LifelineShell,
  LifelineStage,
} from "@/components/lifeline-shell"
import { AnnotationLayer } from "@/components/annotation-layer"
import { LifelineLaneLegend } from "@/components/lifeline/lifeline-lane"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { TimelineZoom } from "@/components/timeline-zoom"
import { aiTimelineMonths, aiTimelineYears } from "@/lib/ai-timeline"

/**
 * The nav is load-bearing, not decoration: the rail measures its start from
 * `data-site-nav-logo` and its end from `data-site-nav-inner`, both set inside
 * LifelineShell. Remove the nav and the rail runs edge to edge instead.
 */
export default function Page() {
  // Counted per rail, not summed: the two rails are two views of one pool, so
  // adding them double-counts every event that appears on both.
  const countEvents = (record: { markers: { events: unknown[] }[] }) =>
    record.markers.reduce((n, m) => n + m.events.length, 0)
  const total = countEvents(aiTimelineMonths) + countEvents(aiTimelineYears)
  const linkClass =
    "underline decoration-zinc-400 underline-offset-2 transition-colors hover:text-black dark:decoration-zinc-700 dark:hover:text-white"

  return (
    <LifelineShell>
      <LifelineNav
        logo={
          <span className="lifeline-display text-[15px] tracking-[-0.01em]">
            A short history of AI
          </span>
        }
        logoHref="/"
        logoLabel="A short history of AI"
      >
        <ThemeSwitcher />
      </LifelineNav>

      <LifelineStage className="relative">
        <TimelineZoom months={aiTimelineMonths} years={aiTimelineYears} />
      </LifelineStage>

      {/*
        The footer's container is a fixed h-16 flex ROW with justify-between.
        A stacked column inside it overflowed: the attribution wrapped to two
        lines, spilled past 64px, and broke "CC BY 4.0" across the wrap. So the
        row is used as designed, legend left and attribution right, and the
        height is only fixed once there is room for one line of each.
      */}
      {/* h-auto is load-bearing: `cn` is tailwind-merge, and it treats `h-16`
          and `sm:h-16` as different variants, so the base height survives
          unless it is explicitly replaced. */}
      <LifelineFooter containerClassName="mx-auto flex h-auto w-full max-w-5xl flex-col items-start gap-2 px-6 py-3 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:py-0">
        <LifelineLaneLegend />
        <p className="text-[13px] leading-normal text-zinc-500 sm:text-right">
          {total} events, every one linked to a primary source. Model and
          compute data from{" "}
          <a
            href="https://epoch.ai/data"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Epoch AI
          </a>
          {", "}
          {/* nowrap so the licence name can never split across the wrap, which
              is what made the old footer look broken. */}
          <span className="whitespace-nowrap">
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              CC BY 4.0
            </a>
            .
          </span>
        </p>
      </LifelineFooter>

      {/* Dev, or ?annotate on the deployed site. See annotation-layer.tsx. */}
      <AnnotationLayer />
    </LifelineShell>
  )
}
