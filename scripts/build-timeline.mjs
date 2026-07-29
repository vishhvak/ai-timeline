#!/usr/bin/env node
/**
 * Merge every source into the curated rail at lib/ai-timeline.ts.
 *
 * Inputs
 *   data/derived/epoch-candidates.json   record-setters from Epoch AI (CC-BY 4.0)
 *   data/research/{products,policy,papers,frontier}.json   agent-researched, primary-sourced
 *
 * The hard constraint is in lib/lifeline-data.ts: one marker per integer year,
 * events stacked vertically inside it. 2012-2026 is fifteen markers, and the
 * pool is ~350 events unevenly spread (2013 has a handful, 2026 has dozens).
 * So this is a budgeting problem, not a sorting problem: each year gets at most
 * MAX_PER_YEAR slots and candidates compete only against their own year.
 *
 * Run: node scripts/build-timeline.mjs
 */

import { readFileSync, writeFileSync } from "node:fs"
import { resolve, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const read = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"))

/** Curated exclusions, with the reason. See data/curated/copy.json. */
const EXCLUDE = (() => {
  try {
    return JSON.parse(
      readFileSync(resolve(ROOT, "data/curated/copy.json"), "utf8"),
    ).exclude || {}
  } catch {
    return {}
  }
})()

const START_YEAR = 2012
const END_YEAR = 2026
const MAX_PER_YEAR = 4

/**
 * The default view is monthly and starts at 2022, because that is where the
 * story stops being annual: ChatGPT, GPT-4, the reasoning turn and everything
 * since happen on a scale of weeks, and a single 2023 column cannot hold them.
 * Older years stay on the year rail, one zoom-out away.
 */
const MONTH_START_YEAR = 2022
const MONTH_LAST_INDEX = (END_YEAR - MONTH_START_YEAR) * 12 + 6 // through July 2026
const MAX_PER_MONTH = 2
const MAX_PER_LANE_PER_MONTH = 2
/** No year may be all one colour. Keeps a year from becoming five funding rounds. */
const MAX_PER_LANE_PER_YEAR = 2

/**
 * Events that appear whatever the scoring says, matched on a title substring.
 * These are the load-bearing beams of the story: drop one and a reader who
 * lived through it stops trusting the rail. Everything else competes.
 */
const PINNED = [
  "AlexNet",
  "Attention Is All You Need",
  "AlphaGo",
  "Generative Adversarial",
  "Deep Residual",
  "BERT",
  "Scaling Laws",
  "Few-Shot Learners",
  "GPT-3",
  "ChatGPT launches",
  "Chinchilla",
  "InstructGPT",
  "Stable Diffusion",
  "GPT-4",
  "EU AI Act",
  "DeepSeek-R1",
  "Muse Spark",
]

/**
 * Lane weights.
 *
 * `firsts` outranks everything. Without it, 2026 filled with a contract
 * dispute, a user-count announcement, a compute partnership and an ads
 * pilot: six entries about what PEOPLE did about AI and not one about what a
 * machine did. The rule, borrowed from somethingbig.ai/tracker, is that a
 * first-ever capability, a problem open 25+ years falling, or an incident
 * with confirmed real-world effect beats any launch, round or ruling.
 */
const LANE_SCORE = {
  firsts: 9,
  capability: 5,
  research: 4,
  product: 4,
  compute: 3,
  benchmark: 3,
  policy: 3,
  institution: 2,
  frontier: 2,
}

/** Epoch tags that mean "this beat a frontier", worth more than a lane guess. */
const TAG_SCORE = {
  "compute-record": 6,
  "historical-significance": 5,
  "eci-record": 3,
  "most-cited": 3,
  "hardware-record": 3,
  "cluster-record": 3,
  founding: 2,
  funding: 0,
  // Precedence claims, verified against a primary source. See LANE_SCORE.
  "machine-first": 5,
  "long-open-problem": 2,
  "real-world-incident": 2,
  "capability-first": 2,
}

/** Epoch org strings to the icon ids registered in components/lifeline/company-icon.tsx. */
const ORG_ICONS = [
  [/openai/i, "openai", "OpenAI"],
  [/google|deepmind/i, "google", "Google DeepMind"],
  [/meta|facebook/i, "meta", "Meta AI"],
  [/anthropic/i, "anthropic", "Anthropic"],
  [/nvidia/i, "nvidia", "NVIDIA"],
  [/microsoft/i, "microsoft", "Microsoft"],
  [/deepseek/i, "deepseek", "DeepSeek"],
  [/alibaba|qwen/i, "alibaba", "Alibaba"],
  [/bytedance/i, "bytedance", "ByteDance"],
  [/moonshot|kimi/i, "moonshot", "Moonshot"],
  [/zhipu|z\.ai/i, "zhipu", "Z.ai"],
  [/minimax/i, "minimax", "MiniMax"],
  [/mistral/i, "mistral", "Mistral AI"],
  [/midjourney/i, "midjourney", "Midjourney"],
  [/^xai|x\.ai/i, "xai", "xAI"],
  [/stability/i, "stability", "Stability AI"],
  [/european union|commission/i, "eu", "European Union"],
]

/**
 * The house style bans em dashes, and roughly a third of the researched
 * summaries arrive with one. Spaced dashes become a comma (the clause reads
 * the same); an unspaced dash is almost always a range or a compound, so it
 * becomes a plain hyphen rather than losing the join.
 */
function stripEmDashes(text) {
  return text
    // A PAIR of dashes is parenthetical, so both become commas and the clause
    // survives. Only a lone dash introduces a trailing phrase. Treating the
    // second half of a pair as an introduction produced "convincing the field
    // that deep CNNs, not hand-engineered features: were the future."
    .replace(/\s+[—–]\s+([^—–]+?)\s+[—–]\s+/g, ", $1, ")
    .replace(/^([^—–]*)\s+[—–]\s+((?:\S+\s+){0,2}\S+[.!?]?)$/, "$1: $2")
    .replace(/\s+[—–]\s+/g, ", ")
    .replace(/[—–]/g, "-")
    .replace(/\s+,/g, ",")
    .replace(/,\s*,/g, ",")
}

/** First URL in a field that may hold several, space-separated. */
function firstUrl(value) {
  const first = String(value || "").trim().split(/\s+/)[0]
  return first.startsWith("http") ? first : ""
}

function tidy(text) {
  return stripEmDashes(String(text || "").replace(/\s+/g, " ").trim())
    // Researched summaries carry ASCII "--" as a dash substitute. Same house
    // rule as the em dash, with one refinement: a dash introducing a short
    // final phrase is naming the thing just described, so a colon keeps that
    // sense where a comma destroys it. "...instead of memorizing -- dropout."
    // became "...instead of memorizing, dropout." until this split out.
    .replace(/\s+--+\s+((?:\S+\s+){0,2}\S+[.!?]?)$/, ": $1")
    .replace(/\s+--+\s+/g, ", ")
    .replace(/--+/g, "-")
    .replace(/\s+([,.])/g, "$1")
    .replace(/,\s*,/g, ",")
}

/**
 * Epoch rows are measurements, not sentences. Left raw they render as
 * "4.7e17 training compute." on the rail, which tells a reader nothing about
 * why the row is there. Each selector knows what its row PROVED, so say that.
 */
function epochSentence(c) {
  const tags = c.tags || []
  if (tags.includes("compute-record")) {
    // A 1.0x "record" is a tie, and "1x the previous best" reads as nonsense.
    return c.jump && c.jump >= 1.15
      ? `Took the training-compute record to ${c.metric.replace(" training compute", "")}, ${c.jump}x the previous best.`
      : `The largest training run on record at the time, at ${c.metric.replace(" training compute", "")}.`
  }
  if (tags.includes("eci-record")) {
    return `Set a new high on Epoch's Capabilities Index at ${c.metric.replace("ECI ", "")}.`
  }
  if (tags.includes("hardware-record")) {
    return `The fastest AI accelerator yet shipped, at ${c.metric}.`
  }
  if (tags.includes("cluster-record")) {
    return `The largest AI cluster known to be running, at ${c.metric}.`
  }
  if (tags.includes("most-cited")) {
    return `The most-cited AI paper published that year, at ${c.metric}.`
  }
  if (tags.includes("funding")) return `Raised ${c.metric}.`
  if (tags.includes("founding")) return `Founded.`
  // "Historical significance" is Epoch's own editorial flag and its note is
  // usually the best one-liner available for the row.
  // Epoch's notes field is free text and sometimes holds a stray character.
  // One row reached the rail with the summary "\". Require a real sentence.
  // Epoch's notes run to 400 characters on some rows. Long enough to be a
  // sentence, short enough to be a rail line, or fall back to the metric.
  const notes = (c.notes || "").trim()
  const words = notes.split(/\s+/)
  if (words.length >= 4 && words.length <= 22 && /[a-z]{3}/i.test(notes)) {
    return notes.replace(/([^.])$/, "$1.")
  }
  return `${c.metric}.`
}

/** Collect every source into one shape, so scoring does not care where a row came from. */
function loadPool() {
  const pool = []

  for (const file of ["products", "policy", "papers", "frontier", "firsts"]) {
    // firsts.json is researched separately and may not exist yet on a fresh
    // clone; the other four are required inputs.
    let doc
    try {
      doc = read(`data/research/${file}.json`)
    } catch {
      if (file === "firsts") continue
      throw new Error(`missing required input data/research/${file}.json`)
    }
    for (const e of doc.events) {
      pool.push({
        date: e.date,
        year: Number(e.date.slice(0, 4)),
        lane: e.lane || doc.lane,
        title: tidy(e.title),
        org: tidy(e.org),
        summary: tidy(e.summary),
        // A few researched rows carry two URLs in one field, space-separated.
        // Left whole, the key never matches a curated entry and the href is
        // invalid, so take the first and treat the rest as corroboration.
        url: firstUrl(e.url),
        metric: tidy(e.metric),
        verified: Boolean(e.verified),
        // A first is a claim about precedence, so it is only worth its rank if
        // someone actually loaded the page and saw it. An unverified one drops
        // to an ordinary event rather than jumping the queue on assertion.
        tags: e.first_kind && e.verified ? ["machine-first", e.first_kind] : [],
        source: `research:${file}`,
      })
    }
  }

  for (const c of read("data/derived/epoch-candidates.json").candidates) {
    pool.push({
      date: c.date,
      year: c.year,
      lane: c.lane,
      title: tidy(c.title),
      org: tidy(c.org),
      summary: epochSentence(c),
      url: firstUrl(c.link),
      metric: tidy(c.metric),
      verified: true,
      tags: c.tags || [],
      source: c.source,
    })
  }

  return pool.filter((e) => {
    if (e.year < START_YEAR || e.year > END_YEAR || !e.title) return false
    // The rail's whole claim is that every line is sourced and readable. A row
    // with no citation cannot carry that claim, and a row whose only summary is
    // a bare figure ("4.8e17 training compute.") tells a reader nothing about
    // why it is there. Both are dropped rather than shown weakly.
    if (!e.url) return false
    if (EXCLUDE[e.url]) return false
    // A summary that is only a measurement, or only Epoch's own flag text,
    // says nothing a reader can use.
    const bareMetric = /^[\d.,]+e?\d*\s+\w+(\s+\w+)?\.$/.test(e.summary)
    const bareFlag = /^(historically significant|significant use|discretionary|sota improvement)\.?$/i.test(e.summary.trim())
    return !bareMetric && !bareFlag
  })
}

function score(e) {
  let s = LANE_SCORE[e.lane] ?? 1
  for (const t of e.tags) s += TAG_SCORE[t] ?? 0
  if (e.verified) s += 2
  if (e.url) s += 2
  if (e.metric) s += 1
  // A summary written for a reader beats a bare measurement when both survive.
  if (e.summary.length > 40 && e.source.startsWith("research")) s += 2
  // A row nobody wrote a sentence for reads as a fragment on the rail. It can
  // still win, but only on the strength of a frontier it actually moved.
  if (e.hasProse === false) s -= 3
  if (isPinned(e)) s += 100
  return s
}

/**
 * Pinning matches the canonical key, not the raw title. Matching the title
 * reported "AlexNet missing" when AlexNet was present, because the merge had
 * already renamed it to the paper it is filed under.
 */
let pinnedKeys // built on first use: canonicalKey reads ALIASES, declared below
const pinnedKeySet = () => (pinnedKeys ??= new Set(PINNED.map((p) => canonicalKey(p))))
const isPinned = (e) =>
  pinnedKeySet().has(canonicalKey(e.title)) ||
  PINNED.some((p) => e.title.toLowerCase().includes(p.toLowerCase()))

/**
 * One event, two names. Epoch files a model by its short name and the research
 * lane files the paper by its title, so "AlexNet" and "ImageNet Classification
 * with Deep Convolutional Neural Networks" arrive as two rows and both were
 * landing in 2012. Title-similarity cannot catch these because the strings
 * share no words, so the pairs are declared.
 *
 * Each entry: [canonical id, ...regexes that mean the same event].
 */
const ALIASES = [
  ["alexnet", /^alexnet/i, /imagenet classification with deep convolutional/i],
  ["transformer", /^transformer$/i, /attention is all you need/i],
  ["gpt3", /^gpt-3 175b/i, /language models are few-shot learners/i],
  ["resnet", /^resnet-152/i, /deep residual learning/i],
  ["bert", /^bert-large$/i, /bert: pre-training of deep bidirectional/i],
  ["gan", /^gan\b/i, /generative adversarial (net|network)/i],
  ["chinchilla", /^chinchilla/i, /training compute-optimal large language/i],
  ["instructgpt", /^instructgpt/i, /training language models to follow instructions/i],
  ["ddpm", /^ddpm/i, /denoising diffusion probabilistic/i],
  ["stablediffusion", /stable diffusion/i, /high-resolution image synthesis with latent/i],
  ["clip", /^clip \(/i, /learning transferable visual models/i],
  ["deepseekr1", /^deepseek-r1/i, /deepseek-r1: incentivizing reasoning/i],
  ["dropout", /^dropout/i, /preventing co-adaptation of feature detectors/i],
  ["moe", /^moe-/i, /outrageously large neural networks/i],
  ["alphafold", /^alphafold/i, /highly accurate protein structure/i],
  ["gan2", /^gan\b/i, /generative adversarial/i],
]

/**
 * Collapse a model family's size variants onto one key. Epoch lists
 * InstructGPT at 175B, 6B and 1.3B as three rows; unchecked, they took three
 * of 2022's five slots and pushed ChatGPT off the rail entirely. A reader
 * wants the family once, at its largest.
 */
function canonicalKey(title) {
  for (const [id, ...patterns] of ALIASES) {
    if (patterns.some((re) => re.test(title))) return id
  }
  return title
    .toLowerCase()
    // parameter counts: 175B, 6B, 1.3B, 70b
    .replace(/\b\d+(\.\d+)?\s*[bmk]\b/g, " ")
    // size and precision suffixes that name a variant, not an event
    .replace(/\b(large|base|small|medium|mini|tiny|xl|xxl|turbo|preview|instruct|chat|v\d+(\.\d+)?|high|low)\b/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 5)
    .join(" ")
}

/**
 * Same event from two sources: keep the better row, but take the best FIELD
 * from each. Epoch supplies an exact measurement and no prose; the research
 * lane supplies a sentence written for a reader. Merging beats picking, so a
 * surviving event reads as a sentence and still carries the number.
 */
function dedupe(pool) {
  const byKey = new Map()
  for (const e of pool) {
    const key = canonicalKey(e.title)
    if (!key) continue
    const prior = byKey.get(key)
    if (!prior) {
      byKey.set(key, { ...e })
      continue
    }
    const winner = score(e) > score(prior) ? { ...e } : { ...prior }
    const loser = score(e) > score(prior) ? prior : e

    winner.tags = [...new Set([...winner.tags, ...loser.tags])]
    if (!winner.url && loser.url) winner.url = loser.url
    if (!winner.metric && loser.metric) winner.metric = loser.metric
    winner.verified = winner.verified || loser.verified

    // Prose and citation are sticky across the whole merge chain, not read off
    // whichever row happened to win. InstructGPT arrives as four rows (175B,
    // 6B, 1.3B, and the paper); reading `source` off the current winner lost
    // the paper's sentence as soon as an Epoch row outscored it, and 2022
    // shipped the line "InstructGPT 6B. historically significant."
    for (const r of [winner, loser]) {
      if (r.prose) winner.prose = winner.prose || r.prose
      else if (r.source.startsWith("research") && r.summary.length > 40) winner.prose = r.summary
      if (r.properTitle) winner.properTitle = winner.properTitle || r.properTitle
      else if (r.source.startsWith("research") && r.title.length > 3) winner.properTitle = r.title
      if (r.citationUrl) winner.citationUrl = winner.citationUrl || r.citationUrl
      else if (r.source.startsWith("research") && r.url) winner.citationUrl = r.url
    }

    byKey.set(key, winner)
  }

  // A second pass keyed on the URL. Two rows can describe one event under
  // names too different for canonicalKey to connect: Epoch filed the Word2Vec
  // paper and its small checkpoint separately, and pointed both AlphaGo rows
  // at the single Nature paper, so 2013 listed Word2Vec twice and AlphaGo
  // appeared in both 2015 and 2016. A shared primary source means one event.
  // Build a fresh map rather than deleting from byKey while iterating it.
  // The mutating version skipped entries and silently dropped GANs, ResNet
  // and GPT-3 off the rail.
  const byUrl = new Map()
  const survivors = []
  for (const e of byKey.values()) {
    if (!e.url) {
      survivors.push(e)
      continue
    }
    const prior = byUrl.get(e.url)
    if (!prior) {
      byUrl.set(e.url, e)
      continue
    }
    const winner = score(e) > score(prior) ? e : prior
    const loser = winner === e ? prior : e
    winner.tags = [...new Set([...winner.tags, ...loser.tags])]
    winner.prose = winner.prose || loser.prose
    winner.properTitle = winner.properTitle || loser.properTitle
    byUrl.set(e.url, winner)
  }
  survivors.push(...byUrl.values())
  byKey.clear()
  for (const e of survivors) byKey.set(`${e.url}::${canonicalKey(e.title)}`, e)

  // Apply what survived the chain. Doing it here rather than inside the loop
  // means a row that merged four times still ends up with the one good
  // sentence, the readable name, and the primary citation.
  return [...byKey.values()].map((e) => ({
    ...e,
    title: e.properTitle || e.title,
    summary: e.prose || e.summary,
    url: e.citationUrl || e.url,
    hasProse: Boolean(e.prose) || e.source.startsWith("research"),
  }))
}

/**
 * Bucket, rank inside the bucket, take the top N.
 *
 * `keyOf` decides the granularity: the year for the zoomed-out rail, the month
 * index for the default one. Everything else (scoring, the lane cap, pinned
 * events ignoring that cap) is identical, because the editorial rule does not
 * change with the zoom level, only how much room each bucket has.
 */
function selectByBucket(pool, keyOf, maxPerBucket, maxPerLane) {
  const buckets = new Map()
  for (const e of pool) {
    const k = keyOf(e)
    if (k === null) continue
    if (!buckets.has(k)) buckets.set(k, [])
    buckets.get(k).push(e)
  }

  const chosen = new Map()
  for (const [key, items] of buckets) {
    items.sort((a, b) => score(b) - score(a) || a.date.localeCompare(b.date))
    const picked = []
    const laneCount = {}
    for (const e of items) {
      if (picked.length >= maxPerBucket) break
      const n = laneCount[e.lane] || 0
      // A pinned event ignores the lane cap: it is here because the story
      // needs it, not because its lane had room.
      if (n >= maxPerLane && !isPinned(e)) continue
      laneCount[e.lane] = n + 1
      picked.push(e)
    }
    chosen.set(key, picked.sort((a, b) => a.date.localeCompare(b.date)))
  }
  return chosen
}

const selectByYear = (pool) =>
  selectByBucket(pool, (e) => e.year, MAX_PER_YEAR, MAX_PER_LANE_PER_YEAR)

/** Months since MONTH_START, so the axis stays the integer sequence the rail wants. */
const monthIndex = (date) => {
  const y = Number(date.slice(0, 4))
  const m = Number(date.slice(5, 7))
  const i = (y - MONTH_START_YEAR) * 12 + (m - 1)
  return i >= 0 && i <= MONTH_LAST_INDEX ? i : null
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function companiesFor(events) {
  const found = new Map()
  for (const e of events) {
    for (const [re, id, name] of ORG_ICONS) {
      if (re.test(e.org)) found.set(id, name)
    }
  }
  return [...found].slice(0, 4).map(([id, name]) => ({ id, name }))
}

const q = (s) => JSON.stringify(s)

/**
 * Display copy, keyed by primary-source URL. Researched summaries are written
 * to explain and run 150 to 250 characters; the rail needs a line readable at
 * a glance while scrubbing. See data/curated/copy.json.
 */
const CURATED = (() => {
  try {
    return read("data/curated/copy.json")
  } catch {
    return {}
  }
})()
const COPY = CURATED.copy || {}

/**
 * Source lanes collapse to the five the legend shows. Eight colours would be
 * decoration; five are distinguishable at 6px and each one earns a word in the
 * legend. "institution" rides with policy because both describe what people
 * did about AI rather than what a machine did.
 */
const DISPLAY_LANE = {
  firsts: "firsts",
  research: "research",
  capability: "capability",
  compute: "capability",
  benchmark: "capability",
  product: "product",
  frontier: "product",
  policy: "policy",
  institution: "policy",
}

/** Lines longer than this are what made the rail a wall of text. */
const COPY_BUDGET = 110
const uncurated = []

/**
 * Object form rather than a bare segment array, so the event can carry its
 * lane alongside its text. That lane is what colours the dot in the margin.
 */
function laneWrapped(e, title, summary) {
  const lane = DISPLAY_LANE[e.lane]
  const segments =
    `[\n` +
    `            { type: "link", value: ${q(title)}, href: ${q(e.url)} },\n` +
    `            { type: "text", value: ${q(`. ${summary}`)} },\n` +
    `          ]`
  return [
    "        {",
    `          text: ${segments},`,
    ...(lane ? [`          lane: ${q(lane)},`] : []),
    "        },",
  ].join("\n")
}

function emitEvent(e) {
  const override = COPY[e.url]
  if (override) {
    // Deliberately does NOT write back onto `e`. It did, and since the pinned
    // audit runs after emit and matches on title, renaming "Generative
    // Adversarial Networks" to "GANs" made the audit report it missing while
    // it sat on the rail.
    // A curated line is final: appending the metric would undo the edit.
    return laneWrapped(e, override.title, override.summary)
  }
  if (e.title.length + e.summary.length > COPY_BUDGET) {
    uncurated.push(`${e.year}  ${e.title.length + e.summary.length}c  ${e.url}`)
  }

  let summary = e.summary.replace(/\s*\.\s*$/, ".")
  // The measurement rides along after the sentence when the sentence does not
  // already contain it, so a reader gets the story and the number without the
  // number replacing the story.
  // Compare on the NUMBER, not the leading characters. Matching "2.6e24 train"
  // against a summary reading "...record to 2.6e24, 1.3x..." failed on the
  // word "training", and the line shipped the figure twice.
  const figure = (e.metric.match(/[\d.,]+e?[\d]*/) || [""])[0]
  const alreadySaid =
    (figure.length > 2 && summary.includes(figure)) ||
    // A non-numeric metric can BE the summary. Epoch rows tagged only
    // "historical significance" with no usable note fell through to the metric
    // for both fields and rendered "historically significant. historically
    // significant."
    summary.toLowerCase().replace(/\.$/, "") === e.metric.toLowerCase().replace(/\.$/, "")
  if (e.metric && !alreadySaid) summary = `${summary} ${e.metric}.`
  // Title carries the citation. A reader scanning the rail sees what happened
  // and can click straight through to the primary source for that claim.
  return laneWrapped(e, e.title, summary)
}

function emit(chosen) {
  const lines = []
  lines.push("")
  lines.push("/**")
  lines.push(" * GENERATED by scripts/build-timeline.mjs. Edit the sources, not this file:")
  lines.push(" *   data/research/*.json      primary-sourced events (products, policy, papers, frontier)")
  lines.push(" *   data/derived/*.json       Epoch AI record-setters (CC-BY 4.0, epoch.ai)")
  lines.push(" *")
  lines.push(` * Budget: at most ${MAX_PER_YEAR} events per year, at most ${MAX_PER_LANE_PER_YEAR} from any one lane,`)
  lines.push(" * because the rail gives every year one marker and stacks its events vertically.")
  lines.push(" */")
  lines.push("const milestones: LifelineMilestones = {")

  for (let year = START_YEAR; year <= END_YEAR; year++) {
    const events = chosen.get(year) || []
    if (!events.length) continue
    const id = events[0].title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28)
    lines.push(`  ${year}: {`)
    lines.push(`    id: ${q(id || `year-${year}`)},`)
    const companies = companiesFor(events)
    if (companies.length) {
      lines.push(`    companies: [${companies.map((c) => `{ id: ${q(c.id)}, name: ${q(c.name)} }`).join(", ")}],`)
    }
    lines.push("    events: [")
    for (const e of events) lines.push(emitEvent(e))
    lines.push("    ],")
    lines.push("  },")
  }

  lines.push("}")
  return lines.join("\n")
}

/**
 * The monthly rail. The axis is an integer month index rather than a year, and
 * `label` carries the name: the rail's own comment says the axis is "a year, or
 * any sequential unit", which is what makes this possible without touching the
 * component.
 *
 * January prints its year and every other month prints only its name, so the
 * year reads as a band across the rail instead of repeating 55 times.
 */
function emitMonths(chosen) {
  const lines = []
  lines.push("const monthMilestones: LifelineMilestones = {")
  for (let i = 0; i <= MONTH_LAST_INDEX; i++) {
    const events = chosen.get(i) || []
    if (!events.length) continue
    const id = events[0].title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28)
    lines.push(`  ${i}: {`)
    lines.push(`    id: ${q(id || `m-${i}`)},`)
    const companies = companiesFor(events)
    if (companies.length) {
      lines.push(`    companies: [${companies.map((c) => `{ id: ${q(c.id)}, name: ${q(c.name)} }`).join(", ")}],`)
    }
    lines.push("    events: [")
    for (const e of events) lines.push(emitEvent(e))
    lines.push("    ],")
    lines.push("  },")
  }
  lines.push("}")
  return lines.join("\n")
}

/**
 * Every month carries its year, not just January.
 *
 * Printing it only at the year boundary looked tidy and was unusable: scroll
 * to "May Jun Jul" and the YEAR row above them is empty, so there is nothing
 * on screen saying which year you are in. The row is labelled YEAR; it should
 * have a year in it.
 */
const MONTH_LABELS = Array.from({ length: MONTH_LAST_INDEX + 1 }, (_, i) => ({
  label: MONTH_NAMES[i % 12],
  age: String(MONTH_START_YEAR + Math.floor(i / 12)),
}))

const pool = loadPool()
const deduped = dedupe(pool)
const chosen = selectByYear(deduped)
const chosenMonths = selectByBucket(
  deduped,
  (e) => monthIndex(e.date),
  MAX_PER_MONTH,
  MAX_PER_LANE_PER_MONTH,
)

const header = [
  `import { defineLifeline, type LifelineMilestones } from "@/lib/lifeline-data"`,
  "",
  "/**",
  " * GENERATED by scripts/build-timeline.mjs. Edit the sources, not this file:",
  " *   data/research/*.json      primary-sourced events",
  " *   data/derived/*.json       Epoch AI record-setters (CC-BY 4.0, epoch.ai)",
  " *   data/curated/copy.json    display copy and exclusions",
  " *",
  " * Two rails from one pool. The monthly one is the default because the story",
  " * since 2022 moves in weeks; the yearly one is the zoom-out that puts it in",
  " * the context of the decade before it.",
  " */",
].join("\n")

const footer = [
  "",
  "export const aiTimelineYears = defineLifeline({",
  `  slug: "ai-years",`,
  `  name: "Artificial Intelligence",`,
  `  birthYear: ${START_YEAR},`,
  `  endYear: ${END_YEAR},`,
  `  description: "From AlexNet to now, one year at a time.",`,
  "  milestones,",
  "})",
  "",
  "const monthRecord = defineLifeline({",
  `  slug: "ai-months",`,
  `  name: "Artificial Intelligence",`,
  "  birthYear: 0,",
  `  endYear: ${MONTH_LAST_INDEX},`,
  `  description: "Month by month, since ChatGPT.",`,
  "  milestones: monthMilestones,",
  "})",
  "",
  "/** Month names on the axis, the year only where it changes. */",
  `const MONTH_LABELS = ${JSON.stringify(MONTH_LABELS)}`,
  "",
  "export const aiTimelineMonths = {",
  "  ...monthRecord,",
  "  markers: monthRecord.markers.map((marker) => ({",
  "    ...marker,",
  "    label: MONTH_LABELS[marker.year]?.label ?? String(marker.year),",
  "    age: MONTH_LABELS[marker.year]?.age ?? \"\",",
  "  })),",
  "}",
  "",
].join("\n")

writeFileSync(
  resolve(ROOT, "lib/ai-timeline.ts"),
  header + "\n" + emit(chosen) + "\n" + emitMonths(chosenMonths) + "\n" + footer,
  "utf8",
)

let total = 0
console.log(`pool ${pool.length} -> deduped ${deduped.length}\n`)
for (let y = START_YEAR; y <= END_YEAR; y++) {
  const events = chosen.get(y) || []
  total += events.length
  const lanes = events.map((e) => e.lane[0].toUpperCase()).join("")
  console.log(`  ${y}  ${"#".repeat(events.length).padEnd(6)} ${String(events.length).padStart(2)}  ${lanes}`)
}
console.log(`\n${total} events on the rail -> lib/ai-timeline.ts`)
// Report with the SAME predicate the selector uses. A raw substring check
// reported AlexNet, Chinchilla and InstructGPT missing when all three were on
// the rail under the paper titles the merge had renamed them to.
const onRail = [...chosen.values()].flat()
const missing = PINNED.filter((p) => !onRail.some((e) => isPinned({ ...e, title: e.title }) && (canonicalKey(e.title) === canonicalKey(p) || e.title.toLowerCase().includes(p.toLowerCase()))))
console.log(missing.length ? `PINNED BUT MISSING: ${missing.join(", ")}` : "all pinned events present")
if (uncurated.length) {
  // Silence here would mean a long paragraph shipped unnoticed, which is the
  // exact failure this file exists to prevent.
  console.log(`\n${uncurated.length} events over ${COPY_BUDGET} chars with no entry in data/curated/copy.json:`)
  for (const u of uncurated) console.log("  " + u)
} else {
  console.log(`every line within ${COPY_BUDGET} chars`)
}
