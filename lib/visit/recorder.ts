import { CONSENT_VERSION } from './consent'
import { addStep, campaignFrom, cleanLabel, continueOrStart, isOver, READ_BEFORE_MS, referrerHost, snapshot, tick, visitMemory, type Device, type StepKind, type Visit, type VisitStart } from './visit'

/**
 * Records a visit in the browser once the visitor has said yes (#5200): pages, start page sections,
 * clicks on our own buttons and links, and the demo form and quiz as steps. Never form fields,
 * which quiz answer was picked, or anything the visitor typed. Sent to our own /api/besok.
 */

const VISIT_KEY = 'elivro-besok'
const MEMORY_KEY = 'elivro-besok-tidigare'
const INTERNAL_COOKIE = 'elivro_intern'
const ENDPOINT = '/api/besok'
const TICK_MS = 1_000
/** A safety net for browsers that close without telling; leaving the page always sends. */
const SEND_EVERY_MS = 30_000
const SECTIONS = ['top', 'reference-customers', 'features', 'product', 'about-us', 'startup-offer']
const LOGIN_HOST = 'login.elivro.se'

function deviceKind(): Device {
  if (Math.min(window.screen.width, window.screen.height) < 600) return 'phone'
  return window.matchMedia('(pointer: coarse)').matches ? 'tablet' : 'desktop'
}

function stored(storage: 'localStorage' | 'sessionStorage', key: string): string | null {
  try {
    return window[storage].getItem(key)
  } catch {
    return null
  }
}

function store(storage: 'localStorage' | 'sessionStorage', key: string, value: string | null): void {
  try {
    if (value === null) window[storage].removeItem(key)
    else window[storage].setItem(key, value)
  } catch {
    // Storage is off or full: the visit then ends with the page.
  }
}

/** The section in the middle of the screen; null off the start page or between sections. */
function sectionInView(): string | null {
  if (window.location.pathname !== '/') return null
  const middle = window.innerHeight / 2
  for (const id of SECTIONS) {
    const box = document.getElementById(id)?.getBoundingClientRect()
    if (box && box.top <= middle && box.bottom > middle) return id
  }
  return null
}

class Recorder {
  private visit: Visit
  private lastTick = Date.now()
  private lastTouch = Date.now()
  private lastSent = Date.now()
  private changed = true
  private readonly timer: number
  private readonly listening = new AbortController()

  constructor() {
    const now = Date.now()
    // The page can have been read for a while before the yes; the browser's own clock says since when.
    this.visit = this.open(stored('sessionStorage', VISIT_KEY), Math.min(Math.round(performance.now()), READ_BEFORE_MS))
    this.visit = addStep(this.visit, { k: 'page', p: window.location.pathname }, this.visit.events.length === 0 ? this.visit.startedAt : now)
    const { signal } = this.listening
    for (const type of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart']) window.addEventListener(type, this.touched, { passive: true, signal })
    document.addEventListener('click', this.clicked, { capture: true, signal })
    document.addEventListener('visibilitychange', this.hidden, { signal })
    window.addEventListener('pagehide', this.close, { signal })
    this.timer = window.setInterval(this.beat, TICK_MS)
  }

  stop(): void {
    window.clearInterval(this.timer)
    this.listening.abort()
  }

  step(k: StepKind, n?: string): void {
    this.visit = addStep(this.visit, n === undefined ? { k, p: window.location.pathname } : { k, p: window.location.pathname, n }, Date.now())
    this.changed = true
  }

  send(): void {
    if (!this.changed) return
    const now = Date.now()
    const body = JSON.stringify(snapshot(this.visit, now))
    this.visit = { ...this.visit, seq: this.visit.seq + 1 }
    this.changed = false
    this.lastSent = now
    store('sessionStorage', VISIT_KEY, JSON.stringify(this.visit))
    if (!navigator.sendBeacon?.(ENDPOINT, body)) void fetch(ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => undefined)
  }

  /** The visit this tab was in the middle of, or a new one, counted once on the device. */
  private open(previous: string | null, readBefore = 0): Visit {
    const now = Date.now()
    const memory = visitMemory(stored('localStorage', MEMORY_KEY), new Date(now).toISOString().slice(0, 10))
    const start: VisitStart = {
      id: crypto.randomUUID(),
      now,
      readBefore,
      consent: CONSENT_VERSION,
      device: deviceKind(),
      referrer: referrerHost(document.referrer, window.location.hostname),
      campaign: campaignFrom(window.location.search),
      visitNumber: memory.visitNumber,
      daysSinceLast: memory.daysSinceLast,
    }
    const visit = continueOrStart(previous, start)
    if (visit.id === start.id) store('localStorage', MEMORY_KEY, memory.next)
    return visit
  }

  private readonly touched = (): void => {
    const now = Date.now()
    this.lastTouch = now
    if (!isOver(this.visit, now)) return
    // Back after a long break with the page still open.
    this.send()
    this.visit = { ...this.open(null), referrer: null, campaign: null }
    this.step('page')
  }

  private readonly beat = (): void => {
    const now = Date.now()
    const before = this.visit
    this.visit = tick(before, { now, elapsed: now - this.lastTick, visible: document.visibilityState === 'visible', idleMs: now - this.lastTouch, section: sectionInView() ?? (window.location.pathname === '/' ? before.at : null) })
    this.lastTick = now
    if (this.visit !== before) this.changed = true
    if (now - this.lastSent >= SEND_EVERY_MS) this.send()
  }

  private readonly clicked = (event: MouseEvent): void => {
    const target = event.target instanceof Element ? event.target.closest('a, button, [role="button"]') : null
    if (!target || target.closest('[data-besok="nej"]')) return
    if (target instanceof HTMLAnchorElement && target.hostname === LOGIN_HOST) {
      this.step('login')
      this.send()
      return
    }
    const label = cleanLabel(target.getAttribute('aria-label') ?? target.textContent ?? '')
    if (label !== null) this.step('click', label)
  }

  private readonly hidden = (): void => {
    if (document.visibilityState === 'hidden') this.leave()
  }

  private readonly leave = (): void => {
    this.beat()
    this.send()
  }

  /**
   * The page is going away. Other pages may carry the visit on from here, so this recorder ends: if the
   * browser brings the page back, a new one picks up where the visit then is (`onAnswer`, `pageshow`).
   */
  private readonly close = (): void => {
    this.leave()
    this.stop()
    if (recorder === this) recorder = null
  }
}

let recorder: Recorder | null = null

export function startRecording(): void {
  if (recorder !== null || document.cookie.split('; ').includes(`${INTERNAL_COOKIE}=1`)) return
  recorder = new Recorder()
}

/** The visitor changed their mind: stop, and take away what is on the device. */
export function stopRecording(): void {
  recorder?.stop()
  recorder = null
  store('sessionStorage', VISIT_KEY, null)
  store('localStorage', MEMORY_KEY, null)
}

/** A step in the demo form or the quiz. Does nothing without a yes. */
export function recordStep(kind: StepKind, label?: string): void {
  recorder?.step(kind, label)
  if (kind === 'demo_open' || kind === 'demo_sent' || kind === 'quiz_sent') recorder?.send()
}

/**
 * Our own visits would drown the few real ones: opening the site with ?intern=1 leaves this device
 * out of the statistics, ?intern=0 takes it back in. proxy.ts reads the same cookie.
 */
export function rememberInternal(): void {
  const asked = new URLSearchParams(window.location.search).get('intern')
  if (asked !== '1' && asked !== '0') return
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${INTERNAL_COOKIE}=1; path=/; SameSite=Lax; Max-Age=${asked === '1' ? 34_560_000 : 0}${secure}`
}
