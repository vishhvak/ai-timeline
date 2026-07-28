"use client"

import { AI_LAB_BRANDS } from "./ai-lab-icons"
import { registerCompanyIcons } from "./company-icon"

/**
 * Wire the generated brand marks into the timeline's icon registry.
 *
 * Imported for its side effect from lifeline.tsx, at module scope. It has to
 * live in the CLIENT module graph: importing it only from the server page left
 * the browser with its own untouched copy of the registry, so every marker
 * rendered the monogram fallback and not one logo appeared. Any id with no mark here still
 * works: company-icon.tsx falls back to a monogram, which is what OpenAI,
 * Microsoft, Stability and Midjourney get since simple-icons carries none of
 * them.
 */
registerCompanyIcons(
  Object.fromEntries(
    Object.entries(AI_LAB_BRANDS).map(([id, brand]) => [
      id,
      { icon: brand.icon, light: brand.light, dark: brand.dark },
    ]),
  ),
)

export {}
