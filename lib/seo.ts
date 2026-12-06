import type { Metadata } from 'next'

/**
 * One place for the things every page's <head> has to agree on.
 *
 * Next merges metadata shallowly: a page that sets `openGraph` replaces the
 * layout's whole `openGraph` object, and a page that sets none inherits the
 * layout's, URL included. Both went wrong here. /integritetspolicy shared
 * with og:url pointing at the homepage, and /quiz and /kunskap shared with no
 * image and the homepage's twitter:title. `pageMetadata` builds the complete
 * set from one title, one description and one path, so the canonical, the
 * Open Graph tags and the Twitter tags cannot drift apart.
 */

export const SITE_URL = 'https://elivro.se'
export const SITE_NAME = 'Elivro'

/** Stable ids so JSON-LD blocks on different pages point at the same entity. */
export const ORG_ID = `${SITE_URL}/#organization`
export const WEBSITE_ID = `${SITE_URL}/#website`

/**
 * The share image. A real 1200×630 JPEG: LinkedIn, where this buyer shares
 * links, does not reliably render WebP, and the dimensions declared in the
 * tags have to be the file's true dimensions.
 */
export const OG_IMAGE = {
  url: '/og-image.jpg',
  width: 1200,
  height: 630,
  alt: 'Elivro, verksamhetssystem för svenska assistansanordnare',
} as const

export const ORG_LOGO = `${SITE_URL}/brand-assets/elivro_logo2.png`

type PageMetadataInput = {
  /** Without the " · Elivro" suffix; the layout's title template adds it. */
  title: string
  description: string
  /** Site-relative path, e.g. "/kunskap". */
  path: string
  /** Use the title exactly as given, skipping the layout's template. */
  absoluteTitle?: boolean
  type?: 'website' | 'article'
  publishedTime?: string
  modifiedTime?: string
  /** Defaults to index, follow. */
  noindex?: boolean
}

export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  type = 'website',
  publishedTime,
  modifiedTime,
  noindex = false,
}: PageMetadataInput): Metadata {
  const url = path === '/' ? SITE_URL : `${SITE_URL}${path}`
  const shareTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    // Declared per page, never in a layout. A canonical in a layout is
    // inherited by every child route, which is the bug that once had /quiz
    // reporting itself as a duplicate of the homepage.
    alternates: { canonical: path },
    robots: noindex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },
    openGraph: {
      type,
      url,
      siteName: SITE_NAME,
      locale: 'sv_SE',
      title: shareTitle,
      description,
      images: [OG_IMAGE],
      ...(type === 'article' ? { publishedTime, modifiedTime } : null),
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description,
      images: [OG_IMAGE.url],
    },
  }
}
