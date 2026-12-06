// Renders public/og-image.jpg: the first fold of the real homepage at exactly
// 1200x630, the size Open Graph and LinkedIn expect.
//
//   npm run build && npm run start      (in another terminal)
//   node audit/og-image.mjs [baseUrl]   (default http://localhost:3000)
//
// Re-run it when the hero changes, so the share image keeps matching the page.
import { chromium } from 'playwright'

const base = process.argv[2] ?? 'http://localhost:3000'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.emulateMedia({ reducedMotion: 'reduce' })
await page.goto(base + '/', { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
// Strip what belongs to a visit and not to a share card: the offer ribbon, the
// nav links and buttons, the cookie dialog, the scroll cue. What is left is the
// logo, the headline, the lead and the brand object.
await page.addStyleTag({
  content: `
    .hero-banner, [role="dialog"], .cookie-consent, .hero-scroll-cue,
    nav .nav-link, nav a[href^="https://login"], nav button,
    .hero-cta-row, .hero-proof-list { display: none !important; }
    /* With the buttons gone the hero is shorter than the card. */
    #top { min-height: 700px !important; }
  `,
})
await page.waitForTimeout(400)
await page.screenshot({ path: 'public/og-image.jpg', type: 'jpeg', quality: 88 })
await browser.close()
console.log('wrote public/og-image.jpg')
