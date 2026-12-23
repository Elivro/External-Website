import type { Metadata } from 'next'
import { Inter, Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import ConsentBanner from '@/components/ConsentBanner'
import VisitRecorder from '@/components/VisitRecorder'
import { SiteProvider } from '@/components/SiteContext'
import { getArticles } from '@/lib/kunskap'
import { OG_IMAGE, ORG_ID, ORG_LOGO, SITE_NAME, SITE_URL, WEBSITE_ID } from '@/lib/seo'
import { CONSENT_SCRIPT } from '@/lib/visit/consent'

/* =============================================================
   FONT LOADING — Brand Kit v4
   - Plus Jakarta Sans (display, headings) via next/font/google.
   - Inter (body / UI) via next/font/google.
   - Fraunces (italic accent inside <em>) via next/font/google.
     Italic-only, weights 500 + 700 — globals.css `em { font-weight: 700 }`
     and `.about-title / .about-card-lead / .about-card-sig { font-weight: 500 }`
     are the only consumers.
   - JetBrains Mono (code / URLs) via next/font/google.
   ============================================================= */

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  // Swap in the display face once it loads so the heading has the same weight
  // on cold production visits and on cached local visits.
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
})

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500', '700'],
  style: ['italic'],
  variable: '--font-fraunces',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

const fontVariables = [
  jakarta.variable,
  inter.variable,
  fraunces.variable,
  jetbrainsMono.variable,
].join(' ')

/**
 * Site-wide defaults only. Everything that describes one specific page (its
 * canonical, its Open Graph URL, its title) is set by that page through
 * `pageMetadata` in lib/seo.ts. Nothing here may carry a URL: a page that
 * forgets to set its own would inherit it and point at the wrong place.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Verksamhetssystem för personlig assistans · Elivro',
    template: '%s · Elivro',
  },
  description:
    'Verksamhetssystem för personlig assistans. Schema, tidredovisning, rekrytering och kvalitetsledning i samma system. Byggt tillsammans med 2U Assistans.',
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  applicationName: SITE_NAME,
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
    other: [
      { rel: 'icon', url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { rel: 'icon', url: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
  },
  // Fallback share tags for a page that sets none of its own (the 404 page).
  openGraph: {
    type: 'website',
    locale: 'sv_SE',
    siteName: SITE_NAME,
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    images: [OG_IMAGE.url],
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
}

/**
 * Structured data that is true on every page: who publishes the site, and
 * what the site is. Page-specific entities live with their page: the product
 * (SoftwareApplication, Service) on the homepage, Article and BreadcrumbList
 * on each article, FAQPage inside FAQSection so it only exists where the
 * questions are actually visible.
 */
const organizationLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': ORG_ID,
  name: SITE_NAME,
  legalName: 'Elivro AB',
  url: SITE_URL,
  logo: ORG_LOGO,
  description:
    'Verksamhetssystem för svenska assistansanordnare: schema, tidredovisning, rekrytering och kvalitetsledning i samma system.',
  email: 'daniel@elivro.se',
  areaServed: { '@type': 'Country', name: 'Sverige' },
  address: {
    '@type': 'PostalAddress',
    addressCountry: 'SE',
    addressLocality: 'Västerås',
  },
  // sameAs is for profiles that are the same organisation elsewhere
  // (LinkedIn, allabolag). Add them here when they exist; the login URL that
  // used to sit here is not one.
}

const websiteLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: 'sv-SE',
  publisher: { '@id': ORG_ID },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Drafts do not count: on a preview deployment they render, but the hub is
  // still noindex and the navbar should look the way production will.
  const hasKunskap = (await getArticles('kunskap')).some((a) => !a.draft)

  return (
    <html
      lang="sv"
      data-scroll-behavior="smooth"
      className={fontVariables}
      style={{ backgroundColor: '#FAFAF7', colorScheme: 'light' }}
      // CONSENT_SCRIPT sets data-samtycke before React starts.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: CONSENT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd) }}
        />
      </head>
      <body style={{ backgroundColor: '#FAFAF7', color: '#111111' }}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:px-4 focus:py-2 focus:bg-paper-card focus:text-ink focus:rounded-md focus:border focus:border-line-strong"
        >
          Hoppa till innehåll
        </a>
        <SiteProvider value={{ hasKunskap }}>{children}</SiteProvider>
        <ConsentBanner />
        <VisitRecorder />
      </body>
    </html>
  )
}
