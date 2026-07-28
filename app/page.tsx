import {
  LifelineFooter,
  LifelineNav,
  LifelineShell,
  LifelineStage,
} from "@/components/lifeline-shell"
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
  const monthCount = countEvents(aiTimelineMonths)
  const yearCount = countEvents(aiTimelineYears)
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

      <LifelineFooter>
        <div className="flex w-full flex-col gap-3">
          <LifelineLaneLegend />
          <p className="text-[13px] leading-relaxed text-zinc-500">
            {monthCount} events month by month since 2022, {yearCount} more
            across 2012 to 2026. Every line links to a primary source. Model, compute and cluster data
          from{" "}
          <a
            href="https://epoch.ai/data"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Epoch AI
          </a>
          , used under{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            CC BY 4.0
          </a>
            .
          </p>
        </div>
      </LifelineFooter>
    </LifelineShell>
  )
}
