import type { Metadata } from "next"
import localFont from "next/font/local"
import { ThemeProvider } from "next-themes"
import "./globals.css"

/**
 * Satoshi for everything you read, Zodiak for the years and the title.
 *
 * Fontshare's own Satoshi page lists Zodiak among its suggested serif
 * pairings, and the contrast is the point: a rail of 14px factual lines wants
 * a neutral grotesque, while the year that heads each column wants a face with
 * an opinion. Two near-identical sans-serifs would have read as an accident.
 *
 * Self-hosted rather than loaded from Fontshare's CDN: no third-party request
 * on a page whose whole claim is that it is auditable, and no flash of
 * fallback text on a rail where the year column shifts if metrics change.
 *
 * Both are variable families; these are the static cuts, which is all this
 * page uses. Satoshi Light is deliberately absent, since nothing here sets
 * text below 18px at a weight under 400.
 */
const satoshi = localFont({
  variable: "--font-satoshi",
  display: "swap",
  src: [
    { path: "./fonts/satoshi-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/satoshi-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/satoshi-700.woff2", weight: "700", style: "normal" },
  ],
})

const zodiak = localFont({
  variable: "--font-zodiak",
  display: "swap",
  src: [
    { path: "./fonts/zodiak-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/zodiak-700.woff2", weight: "700", style: "normal" },
  ],
})

const TITLE = "A short history of AI"
const DESCRIPTION =
  "Every year from AlexNet to now, on one rail. Each line links to a primary source."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning is required by next-themes: it sets the theme
    // class on <html> before React hydrates, so server and client markup
    // legitimately differ on this one element.
    //
    // antialiased is Tailwind's -webkit-font-smoothing pair, applied once at
    // the root: macOS otherwise renders both faces heavier than drawn.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${satoshi.variable} ${zodiak.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
