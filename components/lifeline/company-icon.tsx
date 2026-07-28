import type { ComponentType, CSSProperties } from "react"
import { cn } from "@/lib/utils"

export type CompanyIconId = string

export interface CompanyIconEntry {
  icon: ComponentType<{ className?: string }>
  /** Tailwind size for the mark — wordmarks want a wide box. */
  sizeClassName?: string
  /**
   * Brand colours. Supplying both is what lets the mark stay legible on each
   * theme: Anthropic, X, Kimi and Moonshot are all near-black and disappear
   * against the dark background, so their dark value is white rather than
   * their real brand hex.
   */
  light?: string
  dark?: string
}

const registry: Record<string, CompanyIconEntry> = {}

/**
 * Map your organization ids to icon components. Call once at module
 * scope, from a module that loads before the timeline renders:
 *
 *   registerCompanyIcons({
 *     acme: { icon: AcmeIcon, sizeClassName: "h-4 w-4" },
 *   })
 *
 * Unregistered ids fall back to the name's initial in a small ring,
 * so a timeline reads cleanly before you've drawn a single logo.
 */
export function registerCompanyIcons(
  entries: Record<string, CompanyIconEntry>,
) {
  Object.assign(registry, entries)
}

export function CompanyIcon({
  id,
  label,
  className,
}: {
  id: CompanyIconId
  label: string
  className?: string
}) {
  const entry = registry[id]

  if (entry) {
    const Icon = entry.icon
    const branded = Boolean(entry.light && entry.dark)
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center transition-colors duration-300",
          branded
            ? "text-[var(--brand)] dark:text-[var(--brand-dark)]"
            : "text-black dark:text-white",
          entry.sizeClassName ?? "h-4 w-4",
          className,
        )}
        style={
          branded
            ? ({
                "--brand": entry.light,
                "--brand-dark": entry.dark,
              } as CSSProperties)
            : undefined
        }
        aria-label={label}
        title={label}
      >
        <Icon className="h-full w-full" />
      </span>
    )
  }

  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        "inline-flex h-5 w-5 select-none items-center justify-center rounded-full text-[10px] font-semibold uppercase leading-none ring-1 ring-current/30",
        className,
      )}
    >
      {label.charAt(0)}
    </span>
  )
}
