/**
 * The visitor's answer about statistics (#5200). Kept on their own device; nothing about a visit is
 * recorded or sent before a yes (lagen om elektronisk kommunikation 9 kap. 28 §). The answer can be
 * changed from the footer of every page.
 */

export type Answer = 'ja' | 'nej'

/** Raise it when what we record changes: everyone is asked again, and an old yes no longer counts. */
export const CONSENT_VERSION = 1
const KEY = 'elivro-samtycke'
const CHANGED = 'elivro:samtycke'
/** A page back from the cache sees what other pages stored about 10 ms late (measured in Chrome). */
const STORAGE_SETTLES_MS = 250
/** `<html data-samtycke>`: "fraga" shows the banner (app/globals.css). */
const ATTRIBUTE = 'samtycke'

/**
 * Runs in <head> before the first paint, so the banner is there from the start for those who have
 * not answered and never flashes for those who have. Kept in step with `readAnswer`.
 */
export const CONSENT_SCRIPT = `(function(){var a='fraga';try{var s=JSON.parse(localStorage.getItem('${KEY}'));if(s&&s.v===${CONSENT_VERSION}&&(s.svar==='ja'||s.svar==='nej'))a=s.svar}catch(e){}document.documentElement.dataset.${ATTRIBUTE}=a})()`

export function readAnswer(): Answer | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (typeof stored !== 'object' || stored === null || !('v' in stored) || !('svar' in stored)) return null
    return stored.v === CONSENT_VERSION && (stored.svar === 'ja' || stored.svar === 'nej') ? stored.svar : null
  } catch {
    return null
  }
}

export function saveAnswer(svar: Answer): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: CONSENT_VERSION, svar, dag: new Date().toISOString().slice(0, 10) }))
  } catch {
    // Storage is off: the answer holds until the page is left.
  }
  document.documentElement.dataset[ATTRIBUTE] = svar
  window.dispatchEvent(new CustomEvent<Answer>(CHANGED, { detail: svar }))
}

/** Shows the question again, from the footer or the privacy policy. */
export function askAgain(): void {
  document.documentElement.dataset[ATTRIBUTE] = 'fraga'
  document.querySelector<HTMLElement>('.consent-banner')?.focus({ preventScroll: true })
}

/**
 * Calls back when the answer changes, also when it was given in another tab or while this page lay in
 * the browser's back/forward cache: a no has to stop every open page.
 */
export function onAnswer(listener: (answer: Answer | null) => void): () => void {
  const listening = new AbortController()
  const { signal } = listening
  const lookAgain = (): void => {
    const answer = readAnswer()
    document.documentElement.dataset[ATTRIBUTE] = answer ?? 'fraga'
    listener(answer)
  }
  window.addEventListener(CHANGED, (event) => listener((event as CustomEvent<Answer>).detail), { signal })
  window.addEventListener('storage', (event) => (event.key === KEY || event.key === null) && lookAgain(), { signal })
  window.addEventListener('pageshow', (event) => event.persisted && window.setTimeout(lookAgain, STORAGE_SETTLES_MS), { signal })
  return () => listening.abort()
}

const GOOGLE_COOKIES = ['_ga', '_ga_J9PTC943YB']

/** Takes away what the old banner and Google Analytics left on the device (removed in #5200). */
export function clearOldTracking(): void {
  try {
    localStorage.removeItem('cookie-consent')
  } catch {
    // Storage is off: nothing was left there either.
  }
  const domain = window.location.hostname.replace(/^www\./, '')
  for (const name of GOOGLE_COOKIES) {
    if (document.cookie.includes(`${name}=`)) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${domain}`
  }
}
