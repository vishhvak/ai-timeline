"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

/**
 * Agentation's annotation toolbar, loaded only when someone asks for it.
 *
 * Two reasons this is not just `<Agentation />` in the layout:
 *
 * 1. This site is public. A feedback toolbar in the corner of a page meant for
 *    readers is noise for everyone who is not editing it.
 * 2. The package is heavy. `next/dynamic` with `ssr: false` puts it in its own
 *    chunk that is never fetched unless the gate below opens, so a normal
 *    visitor downloads none of it.
 *
 * It opens in development always, and on the deployed site for anyone who adds
 * `?annotate` to the URL. That second path is the point: the review that
 * matters happens against the real deployment, not localhost, and annotations
 * made there reach the agent through Agentation's MCP server.
 */
const Agentation = dynamic(
  () => import("agentation").then((m) => m.Agentation),
  { ssr: false },
)

export function AnnotationLayer() {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    // Read on the client only: the query string is not known during a static
    // prerender, and this page is statically generated.
    const asked = new URLSearchParams(window.location.search).has("annotate")
    setEnabled(process.env.NODE_ENV === "development" || asked)
  }, [])

  if (!enabled) return null
  return <Agentation />
}
