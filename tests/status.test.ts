import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validate } from '../src/content'
import { current, day, duration, history, recent, stage } from '../src/status'
import { feed } from '../src/build'

const now = Date.parse('2026-02-02T18:00:00Z')
const service = {
  name: 'Website',
  id: 'site',
  icon: 'globe',
  url: 'https://example.com',
  since: '2026-01-30',
}
const issue = {
  id: 'example',
  title: 'Errors & timeouts',
  affected: ['site'],
  impact: 'minor',
  start: '2026-01-31T23:30:00Z',
  updates: [
    { status: 'investigating', at: '2026-01-31T23:40:00Z', body: 'Checking reports.' },
    { status: 'resolved', at: '2026-02-01T00:00:00Z', body: 'Requests take <1s.' },
  ],
}
const content = validate({ components: [service] }, { incidents: [issue] }, now)
const [closed] = content.incidents
test('resolution closes an incident and a midnight boundary is exclusive', () => {
  assert.equal(closed.end, Date.parse('2026-02-01T00:00:00Z'))
  assert.equal(stage(closed), 'resolved')
  assert.equal(current([closed]), 'operational')
  assert.equal(duration(closed.end! - closed.start), '30m')
  const result = history(service.since, [closed], now, 7)
  assert.deepEqual(
    result.days.map((d) => d.state),
    ['missing', 'missing', 'missing', 'operational', 'minor', 'operational', 'operational'],
  )
  assert.equal(result.percent, '75.00%')
  assert.equal(result.tracked, 4)
})
test('overlapping incidents count each day once at the highest impact', () => {
  const major = { ...closed, impact: 'major' as const, end: undefined }
  const outage = { ...major, impact: 'critical' as const, start: now - 60000 }
  assert.equal(current([major, closed, outage]), 'critical')
  const result = history(service.since, [closed, major, outage], now, 90)
  assert.equal(result.percent, '25.00%')
  assert.deepEqual(
    result.days.slice(-3).map((d) => d.state),
    ['major', 'major', 'critical'],
  )
  assert.equal(recent([closed, major], now + 30 * day).length, 1)
  assert.equal(recent([closed], now + 12 * day).length, 0)
})
test('the RSS feed escapes XML and points at the latest update', () => {
  const xml = feed(content)
  assert.match(xml, /Errors &amp; timeouts/)
  assert.match(xml, /Requests take &lt;1s/)
  assert.match(xml, /Resolved/)
  assert.match(xml, /https:\/\/status\.gulovar\.com\/incidents\/example\//)
})
test('invalid content cannot go live', () => {
  const submit = (incident: object) =>
    validate({ components: [service] }, { incidents: [incident] }, now)
  for (const overrides of [
    { id: '../oops' },
    { affected: ['unknown'] },
    { updates: [] },
    { end: issue.start },
    { affected: ['site', 'site'] },
    { impact: 'bad' },
    { start: '2026-01-01T00:00:00Z' },
    { updates: [{ ...issue.updates[0], at: '2030-01-01T00:00:00Z' }] },
  ])
    assert.throws(() => submit({ ...issue, ...overrides }))
  assert.throws(
    () => validate({ components: [service] }, { incidents: [issue, issue] }, now),
    /Duplicate/,
  )
})
