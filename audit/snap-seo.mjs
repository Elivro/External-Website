// Full-page screenshots of the pages touched by the SEO pass (#4306), at the
// two widths the brief asks for.
//
//   node audit/snap-seo.mjs [baseUrl] [outDir]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:3000'
const out = process.argv[3] ?? 'audit/seo-4306'
mkdirSync(out, { recursive: true })

const pages = [
  ['kunskap-hub', '/kunskap'],
  ['artikel-redovisning', '/kunskap/redovisa-utford-assistans-forsakringskassan'],
  ['artikel-sanktionsavgift', '/kunskap/sanktionsavgift-assistansersattning'],
  ['artikel-genomforandeplan', '/kunskap/genomforandeplan-personlig-assistans'],
  ['404', '/finns-inte'],
]
const widths = [390, 1280]

const browser = await chromium.launch()
for (const width of widths) {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 600 ? 844 : 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  })
  // Consent already given, so the cookie dialog does not cover the page.
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('cookie-consent', 'declined')
      localStorage.setItem('cookieConsent', 'declined')
    } catch {}
  })
  const page = await ctx.newPage()
  for (const [name, path] of pages) {
    await page.goto(base + path, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    // Scroll through once so scroll-reveal sections are in their final state.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 40))
      }
      window.scrollTo(0, 0)
    })
    await page.waitForTimeout(300)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    await page.screenshot({ path: `${out}/${name}-${width}.png`, fullPage: true })
    console.log(`${name} @${width}: overflow ${overflow}px`)
  }
  await ctx.close()
}
await browser.close()
