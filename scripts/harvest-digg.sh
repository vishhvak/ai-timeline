#!/usr/bin/env bash
#
# Harvest Digg's tech/AI archive as a LEAD LIST.
#
# Digg is an aggregator, so nothing it says ever becomes a citation on the
# rail. Its value is different and real: it ranks stories by how many people
# posted about them, per day, going back indefinitely. That is a signal for
# "what did the field think mattered on this date", which no primary source
# publishes and which our other inputs cannot supply.
#
# Its headlines are also wrong sometimes. Its Jacobian Conjecture headline
# credits Victor Taelin; Fortune, reporting the same weekend, names Levent
# Alpoge, an Anthropic employee whose own post announced the result. Every
# lead out of here gets clicked through and cited to a primary source, or it
# does not ship.
#
# Usage: ./scripts/harvest-digg.sh [clicks]   (default 20, about 1.5 days each)
set -euo pipefail
cd "$(dirname "$0")/.."
CLICKS="${1:-20}"
OUT="data/raw/digg/leads.json"
mkdir -p "$(dirname "$OUT")"

ego-browser nodejs <<EOF
const task = await useOrCreateTaskSpace('digg-harvest')
await openOrReuseTab('https://digg.com/tech', { wait: true, timeout: 45 })
await new Promise(r => setTimeout(r, 6000))

// The loop lives here in Node, not inside one evaluate call: a single
// long-running async expression trips Runtime.evaluate's timeout.
for (let i = 0; i < ${CLICKS}; i++) {
  const clicked = await js(String.raw\`(() => {
    const b = [...document.querySelectorAll('button,a')].find(x => /load older/i.test(x.textContent||''))
    if (!b) return 'none'
    b.scrollIntoView({ block: 'center' }); b.click(); return 'ok'
  })()\`)
  if (clicked === 'none') break
  await new Promise(r => setTimeout(r, 2600))
}

// Walk the document in order so each story inherits the date header above it.
const payload = await js(String.raw\`(() => {
  const out = []
  let currentDate = null
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT)
  const seen = new Set()
  while (walker.nextNode()) {
    const el = walker.currentNode
    if (el.childElementCount === 0) {
      const t = (el.textContent || '').trim()
      if (/^\w{3} \d{1,2}, 20\d\d$/.test(t)) currentDate = t
      continue
    }
    if (el.tagName !== 'A') continue
    const href = el.getAttribute('href') || ''
    if (!/^\/(tech|ai)\/[a-z0-9]+$/.test(href)) continue
    const title = (el.textContent || '').trim()
    if (!title) continue
    const block = (el.closest('article,li,div[class]')?.textContent || '')
    const posts = (block.match(/(\d[\d,]*) posts/) || [])[1] || ''
    const key = href + '|' + title
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ date: currentDate, title, href: 'https://digg.com' + href, posts: posts.replace(/,/g, '') })
  }
  return JSON.stringify(out)
})()\`)

const rows = JSON.parse(payload)
cliLog('HARVEST_JSON_START')
cliLog(JSON.stringify({
  source: 'digg.com/tech — LEADS ONLY, never a citation',
  harvested_clicks: ${CLICKS},
  count: rows.length,
  leads: rows,
}, null, 2))
cliLog('HARVEST_JSON_END')
await completeTaskSpace('digg-harvest', { keep: false })
EOF
