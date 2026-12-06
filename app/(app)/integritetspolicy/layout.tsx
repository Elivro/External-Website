import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

// The page itself is a client component, so its metadata lives here.
export const metadata: Metadata = pageMetadata({
  title: 'Integritetspolicy',
  description:
    'Hur Elivro samlar in, använder och skyddar personuppgifter: behandling, rättslig grund, lagringstid och dina rättigheter enligt GDPR.',
  path: '/integritetspolicy',
})

export default function IntegritetspolicyLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
