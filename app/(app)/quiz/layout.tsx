import type { Metadata } from 'next'
import { ConsentLink } from '@/components/ConsentBanner'
import { pageMetadata } from '@/lib/seo'

// The page itself is a client component, so its metadata lives here.
export const metadata: Metadata = pageMetadata({
  title: 'Är Elivro rätt för er assistansverksamhet?',
  description:
    'Svara på sex frågor och få en personlig bedömning av hur Elivro kan hjälpa er assistansverksamhet med rekrytering, schemaläggning och kvalitetsledning.',
  path: '/quiz',
})

export default function QuizLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-ink">
      {children}
      {/* The quiz has no footer, and the answer must be as easy to change here as anywhere. */}
      <p className="pb-24 text-center text-xs text-fg-muted sm:pb-6">
        <ConsentLink className="min-h-[44px] px-4 underline underline-offset-2 transition-colors hover:text-fg">Ditt val om statistik</ConsentLink>
      </p>
    </div>
  )
}
