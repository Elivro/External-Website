/**
 * What one visit is, without a browser (Basen task #5199, site task #5200). Pure functions, so the
 * rules can be tested: `node --test lib/visit/visit.test.ts`. lib/visit/recorder.ts feeds them.
 *
 * `snapshot` is the contract with Basen (`lib/website/contract.ts` in the Intranet repo), which
 * refuses anything it does not recognise. Change it there first, then here.
 */

export type StepKind = 'page' | 'section' | 'click' | 'login' | 'demo_open' | 'demo_close' | 'demo_sent' | 'quiz_start' | 'quiz_answer' | 'quiz_sent'

export interface Step {
  /** Milliseconds into the visit. */
  t: number
  k: StepKind
  /** The page, without query string. */
  p: string
  /** The site's own label: a button's text, a section's id, a question's number. Never what somebody typed. */
  n?: string
}

export type Device = 'phone' | 'tablet' | 'desktop'
export type Campaign = { source: string; medium: string | null } | null

export interface VisitStart {
  id: string
  now: number
  /** Milliseconds the page was open before the visitor said yes, at most READ_BEFORE_MS. */
  readBefore: number
  consent: number
  device: Device
  referrer: string | null
  campaign: Campaign
  visitNumber: number
  daysSinceLast: number | null
}

export interface Visit extends Omit<VisitStart, 'now' | 'readBefore'> {
  startedAt: number
  /** The last time the visitor did something. */
  activeAt: number
  seq: number
  activeMs: number
  sectionMs: Record<string, number>
  at: string | null
  /** The section last written down as a step. */
  noted: string | null
  events: Step[]
}

export interface Snapshot {
  v: 1
  visit: string
  seq: number
  consent: number
  elapsedMs: number
  activeMs: number
  device: Device
  referrer: string | null
  campaign: Campaign
  visitNumber: number
  daysSinceLast: number | null
  at: string | null
  sectionMs: Record<string, number>
  events: Step[]
}

const DAY_MS = 86_400_000
/** After this long without activity the next one is a new visit. */
export const VISIT_GAP_MS = 30 * 60_000
/** Reading without touching anything still counts for this long. */
const IDLE_MS = 30_000
/** As much of the time before the yes: without it, reading first and answering later looks like leaving at once. */
export const READ_BEFORE_MS = IDLE_MS
/** A tick never counts for more than this, however long the device slept. */
const MAX_TICK_MS = 2_000
const MAX_STEPS = 300
/** Clicks and sections stop here, so a demo request later in the visit still fits. */
const MAX_COMMON_STEPS = 260
const MAX_LABEL = 80

export function startVisit({ now, readBefore, ...start }: VisitStart): Visit {
  return { ...start, startedAt: now - readBefore, activeAt: now, seq: 0, activeMs: readBefore, sectionMs: {}, at: null, noted: null, events: [] }
}

function isVisit(value: unknown): value is Visit {
  if (typeof value !== 'object' || value === null) return false
  const visit = value as Partial<Visit>
  return typeof visit.id === 'string' && typeof visit.startedAt === 'number' && typeof visit.activeAt === 'number' && typeof visit.seq === 'number' && typeof visit.activeMs === 'number' && typeof visit.sectionMs === 'object' && Array.isArray(visit.events)
}

export function isOver(visit: Visit, now: number): boolean {
  return now - visit.activeAt > VISIT_GAP_MS || now - visit.startedAt >= DAY_MS
}

/** The visit a full page load interrupted, or a new one. */
export function continueOrStart(stored: string | null, start: VisitStart): Visit {
  try {
    const visit: unknown = stored === null ? null : JSON.parse(stored)
    if (isVisit(visit) && visit.consent === start.consent && !isOver(visit, start.now)) return visit
  } catch {
    // Not ours or cut off: start over.
  }
  return startVisit(start)
}

export function addStep(visit: Visit, step: Omit<Step, 't'>, now: number): Visit {
  const common = step.k === 'click' || step.k === 'section'
  if (visit.events.length >= (common ? MAX_COMMON_STEPS : MAX_STEPS)) return { ...visit, activeAt: now }
  return { ...visit, activeAt: now, events: [...visit.events, { t: Math.max(0, now - visit.startedAt), ...step }] }
}

interface Tick {
  now: number
  /** Milliseconds since the last tick. */
  elapsed: number
  visible: boolean
  /** Milliseconds since the visitor last did something. */
  idleMs: number
  /** The start page section in the middle of the screen; null on other pages. */
  section: string | null
}

/** Called about once a second. */
export function tick(visit: Visit, { now, elapsed, visible, idleMs, section }: Tick): Visit {
  if (!visible || idleMs > IDLE_MS) return visit
  const spent = Math.min(Math.max(0, elapsed), MAX_TICK_MS)
  const next: Visit = { ...visit, activeAt: Math.max(visit.activeAt, now - idleMs), activeMs: visit.activeMs + spent, at: section }
  if (section === null) return next
  next.sectionMs = { ...visit.sectionMs, [section]: (visit.sectionMs[section] ?? 0) + spent }
  // In view on two ticks in a row: the visitor stopped here and is not just passing.
  if (visit.at === section && visit.noted !== section) return { ...addStep(next, { k: 'section', p: '/', n: section }, now), activeAt: next.activeAt, noted: section }
  return next
}

/** The whole visit so far. Basen keeps the one with the highest `seq`. */
export function snapshot(visit: Visit, now: number): Snapshot {
  return {
    v: 1,
    visit: visit.id,
    seq: visit.seq + 1,
    consent: visit.consent,
    elapsedMs: Math.min(DAY_MS, Math.max(0, Math.round(now - visit.startedAt))),
    activeMs: Math.min(DAY_MS, Math.round(visit.activeMs)),
    device: visit.device,
    referrer: visit.referrer,
    campaign: visit.campaign,
    visitNumber: visit.visitNumber,
    daysSinceLast: visit.daysSinceLast,
    at: visit.at,
    sectionMs: Object.fromEntries(Object.entries(visit.sectionMs).map(([id, spent]) => [id, Math.round(spent)])),
    events: visit.events,
  }
}

/** A button's words on one line, without arrows and icons; null when nothing is left. */
export function cleanLabel(text: string): string | null {
  const label = text
    .replace(/[\p{Cc}\p{Cf}←-⇿✀-➿]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_LABEL)
    .trim()
  return label === '' ? null : label
}

/** The site a visitor came from: the host only, null for our own pages or nothing. */
export function referrerHost(referrer: string, ownHost: string): string | null {
  try {
    const { hostname } = new URL(referrer)
    return hostname === '' || hostname === ownHost || !/^[a-z0-9.-]{1,253}$/i.test(hostname) ? null : hostname.toLowerCase()
  } catch {
    return null
  }
}

/** `utm_` tags from a link we put out ourselves. */
export function campaignFrom(search: string): Campaign {
  const params = new URLSearchParams(search)
  const tag = (name: string): string | null => cleanLabel(params.get(name) ?? '')
  const source = tag('utm_source')
  return source === null ? null : { source, medium: tag('utm_medium') }
}

export interface VisitMemory {
  visitNumber: number
  daysSinceLast: number | null
  /** What the device should remember now. */
  next: string
}

/** Which visit in order this is, as the visitor's own device remembers it. `today` is YYYY-MM-DD. */
export function visitMemory(stored: string | null, today: string): VisitMemory {
  let before = 0
  let last: string | null = null
  try {
    const memory: unknown = stored === null ? null : JSON.parse(stored)
    if (typeof memory === 'object' && memory !== null && 'n' in memory && 'last' in memory && Number.isInteger(memory.n) && typeof memory.last === 'string' && !Number.isNaN(Date.parse(memory.last))) {
      before = Math.min(99_999, Math.max(0, Number(memory.n)))
      last = memory.last
    }
  } catch {
    // Unreadable: this counts as the first visit.
  }
  const visitNumber = before + 1
  const daysSinceLast = last === null ? null : Math.min(3_650, Math.max(0, Math.round((Date.parse(today) - Date.parse(last)) / DAY_MS)))
  return { visitNumber, daysSinceLast, next: JSON.stringify({ n: visitNumber, last: today }) }
}
