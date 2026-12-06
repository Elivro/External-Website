import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'

/**
 * The 404 page, for unmatched URLs and for `notFound()` in any route.
 *
 * It lives at the root, inside the root layout, so it gets `<html lang="sv">`,
 * the fonts and the stylesheet. Before this file existed an unknown URL was
 * answered with Next's English default and no <html> element at all, and an
 * unknown article slug with an error document carrying the homepage's title.
 *
 * Next adds `noindex` to every 404 response on its own.
 */
export const metadata: Metadata = {
  title: 'Sidan finns inte',
  description: 'Sidan du sökte finns inte. Gå till startsidan eller till Kunskap.',
}

export default function NotFound() {
  return (
    <main id="main-content" className="min-h-screen bg-paper text-ink">
      <Navbar />

      <div data-surface="light">
        <section className="mx-auto max-w-7xl px-6 lg:px-12 pt-20 pb-24 md:pt-28 md:pb-32">
          <div className="max-w-3xl">
            <p className="mb-6 font-display text-[12px] font-medium uppercase tracking-[0.18em] text-[var(--red)]">
              404
            </p>
            <h1 className="mb-7">
              Den här sidan finns <em>inte</em>.
            </h1>
            <p className="text-[17px] leading-[1.55] text-n-700 max-w-[58ch] mb-9">
              Adressen kan vara felskriven, eller så har sidan flyttat. Börja om från
              startsidan, eller läs vad vi har skrivit om regelverk och ersättning inom
              personlig assistans.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/"
                // Not `bg-ink text-paper`. Inside a light data-surface the legacy
                // override layer in globals.css turns .bg-ink transparent, and
                // the unlayered `a { color: inherit }` beats every text-colour
                // utility on a link. Together they left this primary button as
                // an empty outline. Same trap as the h1/em rules in CLAUDE.md.
                style={{ color: '#FAFAF7' }}
                className="inline-flex items-center rounded-full bg-[var(--ink)] px-[26px] py-[15px] text-[15px] font-semibold shadow-[0_6px_16px_-8px_rgba(17,17,17,0.4)] transition-all duration-200 hover:bg-[var(--n-900)] hover:shadow-[0_10px_24px_-8px_rgba(17,17,17,0.5)]"
              >
                Till startsidan
              </Link>
              <Link
                href="/kunskap"
                className="text-[15px] text-n-700 underline underline-offset-[3px] decoration-[var(--line-strong)] hover:text-ink hover:decoration-[var(--red)] transition-colors duration-200"
              >
                Kunskap
              </Link>
            </div>
          </div>
        </section>
      </div>

      <div data-surface="dark">
        <Footer />
      </div>
    </main>
  )
}
