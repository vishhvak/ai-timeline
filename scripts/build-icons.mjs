#!/usr/bin/env node
/**
 * Emit components/lifeline/ai-lab-icons.tsx from simple-icons.
 *
 * Generated rather than imported so the client bundle carries ~18 path
 * strings instead of the whole 3,450-icon package.
 *
 * simple-icons has no OpenAI, Microsoft, Stability or Midjourney mark (brands
 * are removed on request), so those fall through to the monogram in
 * company-icon.tsx, which is why it stays.
 *
 * Each brand carries a light and a dark hex. Anthropic (#191919), X, Kimi and
 * Moonshot are all near-black and vanish on the dark theme, so those flip to
 * white rather than shipping an invisible logo.
 *
 * Run: node scripts/build-icons.mjs
 */

import { writeFileSync } from "node:fs"
import { resolve, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import * as si from "simple-icons"

const openaiPath =
  "M11.248 18.25q-.825 0-1.568-.314a4.3 4.3 0 0 1-1.32-.874 4 4 0 0 1-1.304.214 4 4 0 0 1-2.046-.544 4.27 4.27 0 0 1-1.518-1.485 4 4 0 0 1-.56-2.095q0-.48.131-1.04A4.4 4.4 0 0 1 2.04 10.71a4.07 4.07 0 0 1 .017-3.4 4.2 4.2 0 0 1 1.056-1.418 3.8 3.8 0 0 1 1.6-.842 3.9 3.9 0 0 1 .76-1.683q.593-.759 1.451-1.188a4.04 4.04 0 0 1 1.832-.429q.825 0 1.567.313.742.314 1.32.875a4 4 0 0 1 1.304-.215q1.106 0 2.046.545a4.14 4.14 0 0 1 1.501 1.485q.578.941.578 2.095 0 .48-.132 1.04.66.61 1.023 1.419.363.792.363 1.666 0 .892-.38 1.717a4.3 4.3 0 0 1-1.072 1.435 3.8 3.8 0 0 1-1.584.825 3.8 3.8 0 0 1-.775 1.683 4.06 4.06 0 0 1-1.436 1.188 4.04 4.04 0 0 1-1.832.429m-4.076-2.062q.825 0 1.435-.347l3.103-1.782a.36.36 0 0 0 .164-.313v-1.42L7.881 14.62a.67.67 0 0 1-.726 0l-3.118-1.798a.5.5 0 0 1-.017.115v.198q0 .841.396 1.551.413.693 1.139 1.089a3.2 3.2 0 0 0 1.617.412m.165-2.69a.4.4 0 0 0 .181.05q.083 0 .165-.05l1.238-.71-3.977-2.31a.7.7 0 0 1-.363-.643v-3.58q-.825.362-1.32 1.122a2.9 2.9 0 0 0-.495 1.65q0 .809.413 1.55.412.743 1.072 1.123zm3.91 3.663q.875 0 1.585-.396a2.96 2.96 0 0 0 1.534-2.64v-3.564a.32.32 0 0 0-.165-.297l-1.254-.726v4.604a.7.7 0 0 1-.363.643l-3.119 1.799a3 3 0 0 0 1.783.577m.627-6.039V8.878L10.01 7.822 8.129 8.878v2.244l1.881 1.056zM7.057 5.859a.7.7 0 0 1 .363-.644l3.119-1.798a3 3 0 0 0-1.782-.578q-.874 0-1.584.396A2.96 2.96 0 0 0 6.05 4.324a3.07 3.07 0 0 0-.396 1.551v3.547q0 .199.165.314l1.237.726zm8.383 7.887q.825-.364 1.303-1.123.495-.758.495-1.65a3.15 3.15 0 0 0-.412-1.55q-.413-.743-1.073-1.123l-3.086-1.782q-.099-.065-.181-.049a.3.3 0 0 0-.165.05l-1.238.692 3.993 2.327a.6.6 0 0 1 .264.264.64.64 0 0 1 .1.363zm-3.317-8.382a.63.63 0 0 1 .726 0l3.135 1.831v-.297q0-.792-.396-1.501a2.86 2.86 0 0 0-1.105-1.155q-.71-.43-1.65-.43-.825 0-1.436.347L8.294 5.941a.36.36 0 0 0-.165.314v1.418z"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

/** [our id, simple-icons export, label, dark-mode hex override] */
const BRANDS = [
  ["google", "siGoogle", "Google"],
  ["deepmind", "siDeepmind", "Google DeepMind"],
  ["gemini", "siGooglegemini", "Gemini"],
  ["meta", "siMeta", "Meta AI"],
  ["anthropic", "siAnthropic", "Anthropic", "#FFFFFF"],
  ["claude", "siClaude", "Claude"],
  ["nvidia", "siNvidia", "NVIDIA"],
  ["deepseek", "siDeepseek", "DeepSeek"],
  ["huggingface", "siHuggingface", "Hugging Face"],
  ["alibaba", "siAlibabadotcom", "Alibaba"],
  ["qwen", "siQwen", "Qwen"],
  ["bytedance", "siBytedance", "ByteDance"],
  ["moonshot", "siMoonshotai", "Moonshot AI", "#FFFFFF"],
  ["kimi", "siKimi", "Kimi", "#FFFFFF"],
  ["minimax", "siMinimax", "MiniMax"],
  ["mistral", "siMistralai", "Mistral AI"],
  ["baidu", "siBaidu", "Baidu"],
  ["x", "siX", "X", "#FFFFFF"],
]

/**
 * Marks simple-icons does not carry, taken from each owner's own SVG on
 * Wikimedia Commons and reduced to geometry.
 *
 * Microsoft is the odd one: four squares in four fixed brand colours, so it
 * cannot ride on currentColor like every other mark here and declares its own
 * fills instead.
 *
 * The EU emblem was fetched and rejected. Twelve stars on a circle is
 * illegible at 16px and reads as speckle; the "E" monogram is clearer.
 */
const CUSTOM = [
  {
    id: "openai",
    label: "OpenAI",
    viewBox: "0 0 20 20",
    light: "#000000",
    dark: "#FFFFFF",
    body: `<path d=${JSON.stringify(openaiPath)} />`,
  },
  {
    id: "microsoft",
    label: "Microsoft",
    viewBox: "0 0 72 72",
    multicolor: true,
    body: [
      '<rect width="34.2" height="34.2" fill="#F25022" />',
      '<rect x="37.8" width="34.2" height="34.2" fill="#7FBA00" />',
      '<rect y="37.8" width="34.2" height="34.2" fill="#00A4EF" />',
      '<rect x="37.8" y="37.8" width="34.2" height="34.2" fill="#FFB900" />',
    ].join("\n      "),
  },
]

const parts = []
const entries = []

for (const [id, key, label, darkHex] of BRANDS) {
  const icon = si[key]
  if (!icon) {
    console.warn(`skipped ${id}: ${key} not in simple-icons`)
    continue
  }
  const component = `${id.charAt(0).toUpperCase()}${id.slice(1)}Mark`
  parts.push(
    `function ${component}({ className }: { className?: string }) {\n` +
      `  return (\n` +
      `    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>\n` +
      `      <path d=${JSON.stringify(icon.path)} />\n` +
      `    </svg>\n` +
      `  )\n` +
      `}`,
  )
  entries.push(
    `  ${JSON.stringify(id)}: {\n` +
      `    icon: ${component},\n` +
      `    label: ${JSON.stringify(label)},\n` +
      `    light: ${JSON.stringify(`#${icon.hex}`)},\n` +
      `    dark: ${JSON.stringify(darkHex ?? `#${icon.hex}`)},\n` +
      `  },`,
  )
}

for (const c of CUSTOM) {
  const component = `${c.id.charAt(0).toUpperCase()}${c.id.slice(1)}Mark`
  parts.push(
    `function ${component}({ className }: { className?: string }) {\n` +
      `  return (\n` +
      `    <svg viewBox=${JSON.stringify(c.viewBox)} fill=${JSON.stringify(c.multicolor ? "none" : "currentColor")} aria-hidden="true" className={className}>\n` +
      `      ${c.body}\n` +
      `    </svg>\n` +
      `  )\n` +
      `}`,
  )
  entries.push(
    `  ${JSON.stringify(c.id)}: {\n` +
      `    icon: ${component},\n` +
      `    label: ${JSON.stringify(c.label)},\n` +
      // A multicolour mark carries its own fills, so it must NOT be handed a
      // light/dark pair: company-icon.tsx would tint the whole svg.
      (c.multicolor
        ? ``
        : `    light: ${JSON.stringify(c.light)},\n    dark: ${JSON.stringify(c.dark)},\n`) +
      `  },`,
  )
}

const out = `// GENERATED by scripts/build-icons.mjs. Do not edit; edit BRANDS there.
//
// Marks come from simple-icons (CC0-1.0). Each carries a light and a dark hex
// because several AI brands are near-black and would be invisible on the dark
// theme.
import type { ComponentType } from "react"

export interface AiLabBrand {
  icon: ComponentType<{ className?: string }>
  label: string
  /** Absent on multicolour marks, which carry their own fills. */
  light?: string
  dark?: string
}

${parts.join("\n\n")}

export const AI_LAB_BRANDS: Record<string, AiLabBrand> = {
${entries.join("\n")}
}
`

writeFileSync(resolve(ROOT, "components/lifeline/ai-lab-icons.tsx"), out, "utf8")
console.log(`wrote ${entries.length} brand marks -> components/lifeline/ai-lab-icons.tsx`)
