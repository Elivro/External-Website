import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server'

/**
 * Counts how often our pages are opened, for everyone (#5200): only the page's path goes to Basen,
 * nothing about who. It runs in front of the cached pages, so it is kept this small, only runs when
 * a page is opened (see `matcher`), and never waits for Basen. Delete the file to stop counting;
 * nothing else depends on it.
 */
export function proxy(request: NextRequest, event: NextFetchEvent): NextResponse {
  const url = process.env.BASEN_WEBSITE_URL
  const token = process.env.BASEN_WEBSITE_TOKEN
  if (url && token) {
    event.waitUntil(
      fetch(`${url.replace(/\/$/, '')}/api/internal/website/page-loads`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ path: request.nextUrl.pathname }),
        signal: AbortSignal.timeout(5_000),
      }).catch(() => undefined),
    )
  }
  return NextResponse.next()
}

export const config = {
  matcher: [
    {
      // Every page: not our routes, Next's own files or anything with a file ending.
      source: '/((?!api/|_next/|.*\\.).*)',
      // Only somebody opening a page: not a prefetch, a crawler or one of our own devices.
      has: [{ type: 'header', key: 'sec-fetch-dest', value: 'document' }],
      missing: [
        { type: 'header', key: 'sec-purpose' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
        { type: 'cookie', key: 'elivro_intern' },
      ],
    },
  ],
}
