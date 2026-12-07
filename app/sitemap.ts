import type { MetadataRoute } from 'next'
import { getArticles } from '@/lib/kunskap'

const BASE = 'https://elivro.se'

// Regenerated hourly so a newly published article appears without a deploy.
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // No lastModified on the static routes. The value used to be "now", which
  // changed on every hourly regeneration whether or not the page had. A
  // lastmod that is always fresh teaches a crawler to ignore the field,
  // including on the articles below, where it is real.
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${BASE}/quiz`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE}/integritetspolicy`, changeFrequency: 'yearly', priority: 0.3 },
  ]

  // Articles flagged noindex stay out — a URL that is in the sitemap and
  // noindex at the same time is a contradictory signal to a crawler.
  const articles = (await getArticles('kunskap')).filter((a) => !a.seo?.noindex && !a.draft)

  // The index only enters the sitemap once it has something on it. An empty
  // hub submitted for crawling is a thin page, not a landing surface.
  if (articles.length === 0) return staticRoutes

  return [
    ...staticRoutes,
    {
      url: `${BASE}/kunskap`,
      // getArticles sorts by updatedAt, so the first one is the latest change.
      lastModified: new Date(articles[0].updatedAt),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...articles.map((article) => ({
      url: `${BASE}/kunskap/${article.slug}`,
      lastModified: new Date(article.updatedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ]
}
