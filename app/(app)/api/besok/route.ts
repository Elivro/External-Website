import { after } from 'next/server'

/**
 * Takes a visit from our own pages and hands it to Basen (#5200). Nothing is stored or logged here,
 * and the visitor's address goes no further than this server, which runs in Stockholm
 * (vercel.json). Without BASEN_WEBSITE_URL and BASEN_WEBSITE_TOKEN it does nothing. Always the same
 * empty answer: the page has no use for more.
 */

export const runtime = 'nodejs'

const MAX_BODY_BYTES = 64 * 1024

/**
 * One address sends at most this many reports a minute, so a single script cannot use up what Basen
 * takes in. A visit sends about two. Kept in this server's memory only, for the running minute.
 */
const MAX_PER_MINUTE = 60
const seen = new Map<string, number>()
let minute = 0

function tooMany(request: Request): boolean {
  const current = Math.floor(Date.now() / 60_000)
  if (current !== minute) {
    minute = current
    seen.clear()
  }
  const address = request.headers.get('x-real-ip') ?? 'unknown'
  const count = (seen.get(address) ?? 0) + 1
  seen.set(address, count)
  return count > MAX_PER_MINUTE
}

function isOwnPage(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (origin === null) return false
  try {
    return new URL(origin).host === request.headers.get('host')
  } catch {
    return false
  }
}

export async function POST(request: Request): Promise<Response> {
  const done = new Response(null, { status: 204 })
  const url = process.env.BASEN_WEBSITE_URL
  const token = process.env.BASEN_WEBSITE_TOKEN
  if (!url || !token || !isOwnPage(request) || tooMany(request)) return done
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return done
  const body = await request.text()
  if (body === '' || Buffer.byteLength(body) > MAX_BODY_BYTES) return done

  after(async () => {
    try {
      const response = await fetch(new URL('/api/internal/website/visits', url), {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body,
        signal: AbortSignal.timeout(8_000),
      })
      // Every report carries the whole visit, so the next one makes up for a lost one.
      if (!response.ok) console.warn(`[besok] Basen svarade ${response.status}`)
    } catch {
      console.warn('[besok] Basen gick inte att nå')
    }
  })
  return done
}
