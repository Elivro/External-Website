import type { Metadata } from 'next'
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
    </div>
  )
}
