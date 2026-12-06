import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import ArticleProse from '@/components/kunskap/ArticleProse'
import EmphasisTitle, { plainTitle } from '@/components/kunskap/EmphasisTitle'
import {
  CATEGORY_LABEL,
  authorName,
  formatDate,
  getArticleBySlug,
  getArticles,
  isRevised,
  metaDescription,
  metaTitle,
} from '@/lib/kunskap'
import { OG_IMAGE, ORG_ID, SITE_URL, pageMetadata } from '@/lib/seo'

const BASE = SITE_URL

export const revalidate = 1800
// An article is a file in the repo, so every article that exists is known at
// build time and a new one always arrives with a deploy. Any other slug is a
// plain 404, answered by app/not-found.tsx as a complete document. With
// dynamicParams on, an unknown slug was rendered on demand and came back as
// Next's client-rendered error shell instead.
export const dynamicParams = false

export async function generateStaticParams() {
  const articles = await getArticles('kunskap')
  return articles.map((a) => ({ slug: a.slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const article = await getArticleBySlug(slug)

  if (!article) {
    return { title: 'Sidan finns inte', robots: { index: false, follow: false } }
  }

  return pageMetadata({
    title: plainTitle(metaTitle(article)),
    description: metaDescription(article),
    path: `/kunskap/${article.slug}`,
    type: 'article',
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
    noindex: Boolean(article.seo?.noindex) || article.draft,
  })
}

export default async function KunskapArticle({ params }: Props) {
  const { slug } = await params
  const article = await getArticleBySlug(slug)

  if (!article) notFound()

  const url = `${BASE}/kunskap/${article.slug}`
  const title = plainTitle(article.title)
  const revised = isRevised(article.publishedAt, article.updatedAt)
  const category = CATEGORY_LABEL[article.category] ?? article.category

  // Every article links to the others. Without this each page's only way out
  // was the hub, and a page with one internal link in is close to an orphan.
  // Same category first, then most recently revised. Drafts never show here
  // on production because getArticles already hides them there.
  const related = (await getArticles('kunskap'))
    .filter((a) => a.slug !== article.slug)
    .sort((a, b) => Number(b.category === article.category) - Number(a.category === article.category))
    .slice(0, 3)

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: article.dek,
    inLanguage: 'sv-SE',
    image: `${BASE}${OG_IMAGE.url}`,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    articleSection: category,
    isAccessibleForFree: true,
    // An article with a named author keeps that name; the default byline is
    // the organisation itself, referenced by id so it is one entity site-wide.
    author: article.author?.trim()
      ? { '@type': 'Person', name: authorName(article) }
      : { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Elivro', item: BASE },
      { '@type': 'ListItem', position: 2, name: 'Kunskap', item: `${BASE}/kunskap` },
      { '@type': 'ListItem', position: 3, name: title, item: url },
    ],
  }

  return (
    <main id="main-content" className="min-h-screen bg-paper text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <Navbar />

      <div data-surface="light">
        <article className="mx-auto max-w-7xl px-6 lg:px-12 pt-14 pb-24 md:pt-20 md:pb-32">
          {/* ---- breadcrumb ---- */}
          <nav aria-label="Brödsmulor" className="mb-10 text-[13px] text-n-400">
            <Link
              href="/kunskap"
              className="hover:text-ink transition-colors duration-200"
            >
              Kunskap
            </Link>
            <span aria-hidden="true" className="mx-2">
              /
            </span>
            <span className="text-n-600">{category}</span>
          </nav>

          {/* ---- header ---- */}
          <header className="max-w-3xl mb-12 md:mb-16">
            <p className="kunskap-kicker mb-6">{category}</p>

            <h1 className="mb-6">
              <EmphasisTitle text={article.title} />
            </h1>

            <p className="text-[19px] leading-[1.5] text-n-700 max-w-[60ch] mb-8">
              {article.dek}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 kunskap-meta border-t border-[var(--line)] pt-5">
              {/* These pages are reference, not news. What a reader needs to
                  know is when the facts were last checked against the source,
                  so the revision date leads and the original publication date
                  becomes the quiet second line. A piece never revised shows
                  only "Publicerad". */}
              <span>{authorName(article)}</span>
              <span aria-hidden="true">·</span>
              {revised ? (
                <>
                  <span className="text-n-600">
                    Uppdaterad {formatDate(article.updatedAt)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Publicerad {formatDate(article.publishedAt)}</span>
                </>
              ) : (
                <span className="text-n-600">
                  Publicerad {formatDate(article.publishedAt)}
                </span>
              )}
            </div>
          </header>

          {/* ---- body ---- */}
          <ArticleProse html={article.html} />

          {/* ---- related ---- */}
          {related.length > 0 && (
            <nav aria-labelledby="kunskap-related" className="max-w-[68ch] mt-20">
              <h2 id="kunskap-related" className="kunskap-kicker mb-2">
                Läs också
              </h2>
              <ul className="border-t border-[var(--line-strong)]">
                {related.map((item) => (
                  <li key={item.slug} className="border-b border-[var(--line)]">
                    <Link href={`/kunskap/${item.slug}`} className="kunskap-row group block py-6">
                      <span className="kunskap-meta block mb-2">
                        {CATEGORY_LABEL[item.category] ?? item.category}
                      </span>
                      <span className="kunskap-related-title">{plainTitle(item.title)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {/* ---- close ---- */}
          <aside className="max-w-[68ch] mt-20 pt-10 border-t border-[var(--line-strong)]">
            <p className="kunskap-kicker mb-5">Elivro</p>
            <p className="text-[17px] leading-[1.55] text-n-700 mb-7 max-w-[58ch]">
              Elivro är verksamhetssystemet som håller ihop schema, tid, rekrytering och
              kvalitetsledning i samma data. Byggt tillsammans med 2u Assistans i Västerås.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/#startup-offer"
                // Not `bg-ink text-paper`. Inside a light data-surface the legacy
                // override layer in globals.css turns .bg-ink transparent, and
                // the unlayered `a { color: inherit }` beats every text-colour
                // utility on a link. Together they left this primary button as
                // an empty outline. Same trap as the h1/em rules in CLAUDE.md.
                style={{ color: '#FAFAF7' }}
                className="inline-flex items-center rounded-full bg-[var(--ink)] px-[26px] py-[15px] text-[15px] font-semibold shadow-[0_6px_16px_-8px_rgba(17,17,17,0.4)] transition-all duration-200 hover:bg-[var(--n-900)] hover:shadow-[0_10px_24px_-8px_rgba(17,17,17,0.5)]"
              >
                Boka demo
              </Link>
              <Link
                href="/kunskap"
                className="text-[15px] text-n-700 underline underline-offset-[3px] decoration-[var(--line-strong)] hover:text-ink hover:decoration-[var(--red)] transition-colors duration-200"
              >
                Mer kunskap
              </Link>
            </div>
          </aside>
        </article>
      </div>

      <div data-surface="dark">
        <Footer />
      </div>
    </main>
  )
}
