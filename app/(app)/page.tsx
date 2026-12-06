import TopBanner from '@/components/TopBanner'
import Navbar from '@/components/Navbar'
import Hero from '@/components/Hero'
import LogoStrip from '@/components/LogoStrip'
import Features from '@/components/Features'
import ProductShowcase from '@/components/ProductShowcase'
import AboutUs from '@/components/AboutUs'
import StartupOffer from '@/components/StartupOffer'
import Footer from '@/components/Footer'
import type { Metadata } from 'next'
import { ORG_ID, SITE_URL, pageMetadata } from '@/lib/seo'

const TITLE = 'Verksamhetssystem för personlig assistans · Elivro'
const DESCRIPTION =
  'Verksamhetssystem för personlig assistans. Schema, tidredovisning, rekrytering och kvalitetsledning i samma system. Byggt tillsammans med 2U Assistans.'

export const metadata: Metadata = {
  ...pageMetadata({ title: TITLE, description: DESCRIPTION, path: '/', absoluteTitle: true }),
  keywords: [
    'verksamhetssystem personlig assistans',
    'system för assistansbolag',
    'assistansanordnare',
    'schemaläggning personlig assistans',
    'tidredovisning assistansersättning',
    'kvalitetsledningssystem',
    'rekrytering personliga assistenter',
  ],
}

/**
 * The product, described once, on the page that presents it. These used to
 * sit in the shared layout and were therefore repeated on the privacy policy
 * and on every article, where they describe nothing on the page.
 */
const softwareLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': `${SITE_URL}/#software`,
  name: 'Elivro',
  url: SITE_URL,
  applicationCategory: 'BusinessApplication',
  applicationSubCategory: 'Verksamhetssystem för personlig assistans',
  operatingSystem: 'Web',
  description:
    'Verksamhetssystem för svenska assistansanordnare. Tio funktioner i samma system. AI-import av era befintliga rutiner.',
  inLanguage: 'sv-SE',
  publisher: { '@id': ORG_ID },
  audience: {
    '@type': 'BusinessAudience',
    audienceType: 'Assistansanordnare i Sverige',
  },
  featureList: [
    'Rekrytering och anställning',
    'Schema och bemanning',
    'Tid, lön och FK-räkning',
    'Kunder',
    'Kvalitet och regelefterlevnad',
    'Avvikelser och förbättring',
    'Processer och årshjul',
    'Kompetens och delegationer',
    'AI-assistent',
    'Säkerhet och plattform',
  ],
  offers: {
    '@type': 'Offer',
    description: 'Pilot i 90 dagar med pengarna tillbaka. Inga uppstartsavgifter.',
  },
}

const serviceLd = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  serviceType: 'Verksamhetssystem för personlig assistans',
  provider: { '@id': ORG_ID },
  areaServed: { '@type': 'Country', name: 'Sverige' },
  audience: {
    '@type': 'BusinessAudience',
    audienceType: 'Assistansanordnare',
  },
  description:
    'Verksamhetssystem byggt inifrån för svenska assistansanordnare. AI:n läser era Word-rutiner och bygger strukturerade processer ni styr.',
}

/**
 * Landing-page composition — Brand Kit v4
 *
 * Light/dark alternation; Hero light, Susanne opens dark. StartupOffer
 * runs light-soft after AboutUs to keep the decision path compact. data-surface drives the
 * v4 palette override layer.
 *
 *   Hero            light
 *   LogoStrip       dark   ← Susanne reference
 *   Features        light
 *   ProductShowcase dark   ← carousel
 *   AboutUs         light
 *   StartupOffer    light-soft
 *   Footer          dark
 *
 * Hidden for now: Manifesto, CaseProof, FAQSection. Removed earlier: QuizCTA,
 * standalone CTA.
 */
export default function Home() {
  return (
    <main id="main-content" className="min-h-screen bg-paper text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }}
      />
      <TopBanner />
      <Navbar />

      <div data-surface="light">
        <Hero />
      </div>

      <div data-surface="dark">
        <LogoStrip />
      </div>

      <div data-surface="light">
        <Features />
      </div>

      <div data-surface="dark">
        <ProductShowcase />
      </div>

      <div data-surface="light">
        <AboutUs />
      </div>

      <div data-surface="light-soft">
        <StartupOffer />
      </div>

      <div data-surface="dark">
        <Footer />
      </div>
    </main>
  )
}
