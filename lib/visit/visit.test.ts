import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { addStep, cleanLabel, continueOrStart, referrerHost, snapshot, startVisit, tick, visitMemory, type Visit, type VisitStart } from './visit.ts'

const T0 = Date.parse('2026-12-23T10:00:00Z')
const start: VisitStart = { id: '4f7c1f1e-8f0e-4b53-9a53-0d3a7c1b2e11', now: T0, readBefore: 0, consent: 1, device: 'phone', referrer: 'www.google.se', campaign: null, visitNumber: 1, daysSinceLast: null }
const fresh = (): Visit => startVisit(start)

describe('visit', () => {
  it('counts time only while the page is in view and the visitor is active', () => {
    let visit = fresh()
    visit = tick(visit, { now: T0 + 1_000, elapsed: 1_000, visible: true, idleMs: 0, section: 'top' })
    visit = tick(visit, { now: T0 + 2_000, elapsed: 1_000, visible: false, idleMs: 0, section: 'top' })
    visit = tick(visit, { now: T0 + 60_000, elapsed: 1_000, visible: true, idleMs: 45_000, section: 'top' })
    assert.equal(snapshot(visit, T0 + 60_000).activeMs, 1_000)
    assert.deepEqual(snapshot(visit, T0 + 60_000).sectionMs, { top: 1_000 })
  })

  it('counts what was read before the yes, so a late yes does not look like leaving at once', () => {
    const visit = addStep(startVisit({ ...start, readBefore: 20_000 }), { k: 'page', p: '/' }, T0)
    const sent = snapshot(visit, T0 + 1_000)
    assert.equal(sent.activeMs, 20_000)
    assert.equal(sent.elapsedMs, 21_000)
    assert.equal(sent.events[0].t, 20_000)
  })

  it('does not count the hours a computer slept as one long second', () => {
    const visit = tick(fresh(), { now: T0 + 3_600_000, elapsed: 3_600_000, visible: true, idleMs: 0, section: 'top' })
    assert.ok(snapshot(visit, T0 + 3_600_000).activeMs <= 2_000)
  })

  it('records a section once the visitor has stayed, not one that flew past', () => {
    let visit = fresh()
    const at = (second: number, section: string): void => {
      visit = tick(visit, { now: T0 + second * 1_000, elapsed: 1_000, visible: true, idleMs: 0, section })
    }
    at(1, 'top')
    at(2, 'top')
    at(3, 'features')
    at(4, 'product')
    at(5, 'product')
    at(6, 'product')
    const names = snapshot(visit, T0 + 6_000).events.filter((event) => event.k === 'section').map((event) => event.n)
    assert.deepEqual(names, ['top', 'product'])
  })

  it('keeps room for the steps that matter when a visitor clicks a lot', () => {
    let visit = fresh()
    for (let i = 0; i < 400; i += 1) visit = addStep(visit, { k: 'click', p: '/', n: 'Schema' }, T0 + i)
    visit = addStep(visit, { k: 'demo_sent', p: '/' }, T0 + 500)
    const { events } = snapshot(visit, T0 + 500)
    assert.ok(events.length <= 300)
    assert.equal(events[events.length - 1]?.k, 'demo_sent')
  })

  it('sends a rising sequence number', () => {
    const first = snapshot(fresh(), T0)
    assert.equal(first.seq, 1)
    assert.equal(snapshot({ ...fresh(), seq: 4 }, T0).seq, 5)
  })

  it('continues the same visit within half an hour and starts a new one after that', () => {
    const visit = addStep(fresh(), { k: 'page', p: '/' }, T0)
    const soon = continueOrStart(JSON.stringify(visit), { ...start, id: 'other', now: T0 + 10 * 60_000 })
    assert.equal(soon.id, start.id)
    const later = continueOrStart(JSON.stringify(visit), { ...start, id: 'other', now: T0 + 31 * 60_000 })
    assert.equal(later.id, 'other')
  })

  it('starts over when what was stored cannot be read or was agreed to on other terms', () => {
    assert.equal(continueOrStart('{broken', start).id, start.id)
    assert.equal(continueOrStart('{"id":"x"}', start).id, start.id)
    assert.equal(continueOrStart(JSON.stringify({ ...fresh(), id: 'old', consent: 0 }), start).id, start.id)
  })
})

describe('labels and sources', () => {
  it('keeps the words of a button and drops arrows and line breaks', () => {
    assert.equal(cleanLabel('  Boka demo\n   → '), 'Boka demo')
    assert.equal(cleanLabel('Logga in ↗'), 'Logga in')
    assert.equal(cleanLabel(' → '), null)
    assert.equal(cleanLabel('x'.repeat(200))?.length, 80)
  })

  it('keeps only the host of where the visitor came from, never the search', () => {
    assert.equal(referrerHost('https://www.google.se/search?q=mitt+namn', 'elivro.se'), 'www.google.se')
    assert.equal(referrerHost('https://elivro.se/quiz', 'elivro.se'), null)
    assert.equal(referrerHost('', 'elivro.se'), null)
    assert.equal(referrerHost('android-app://com.google.android.gm/', 'elivro.se'), 'com.google.android.gm')
  })
})

describe('visitMemory', () => {
  it('counts visits and days on the device', () => {
    assert.deepEqual(visitMemory(null, '2026-12-23'), { visitNumber: 1, daysSinceLast: null, next: '{"n":1,"last":"2026-12-23"}' })
    assert.deepEqual(visitMemory('{"n":2,"last":"2026-12-18"}', '2026-12-23'), { visitNumber: 3, daysSinceLast: 5, next: '{"n":3,"last":"2026-12-23"}' })
  })

  it('starts over on something it cannot read', () => {
    assert.equal(visitMemory('{"n":"många"}', '2026-12-23').visitNumber, 1)
  })
})
