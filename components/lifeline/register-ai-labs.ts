import { AI_LAB_BRANDS } from "./ai-lab-icons"
import { registerCompanyIcons } from "./company-icon"

/**
 * Wire the generated brand marks into the timeline's icon registry.
 *
 * Imported for its side effect from the page, at module scope, so the registry
 * is populated before the first marker renders. Any id with no mark here still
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
