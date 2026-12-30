import type { Component, Incident } from './content'

export const day = 86400000
export const dayStart = (at: number) => Math.floor(at / day) * day
const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
export const shortDate = (at: number) => date.format(at)
export const dateTime = (at: number) =>
  shortDate(at) + ', ' + new Date(at).toISOString().slice(11, 16) + ' UTC'
export const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1)
export function duration(ms: number) {
  if (ms < 60000) return 'Under a minute'
  const minutes = Math.floor(ms / 60000)
  return [
    [Math.floor(minutes / 1440), 'd'],
    [Math.floor(minutes / 60) % 24, 'h'],
    [minutes % 60, 'm'],
  ]
    .filter(([n]) => n)
    .map(([n, unit]) => String(n) + unit)
    .join(' ')
}
export function serviceName(service: Component) {
  const version = new URL(service.url).pathname.slice(1)
  return [service.name, version].filter(Boolean).join(' ')
}
export const stage = (issue: Incident) =>
  issue.end !== undefined ? 'resolved' : issue.updates[0].status

export const labels = {
  missing: 'No data',
  operational: 'Operational',
  minor: 'Degraded performance',
  major: 'Partial outage',
  critical: 'Major outage',
}
export type Impact = Incident['impact']
export type Interval = Pick<Incident, 'start' | 'end' | 'impact' | 'id' | 'title'>
const severity = { minor: 1, major: 2, critical: 3 }
export function worst<T extends Interval>(issues: T[]) {
  return issues.reduce<T | undefined>(
    (top, i) => (!top || severity[i.impact] > severity[top.impact] ? i : top),
    undefined,
  )
}
export function current(issues: Interval[]) {
  return worst(issues.filter((i) => i.end === undefined))?.impact ?? 'operational'
}
export function recent(issues: Incident[], now: number) {
  const cutoff = dayStart(now) - 13 * day
  return issues
    .filter((i) => i.end === undefined || i.end > cutoff)
    .sort((a, b) => Number(!!a.end) - Number(!!b.end) || b.updates[0].at - a.updates[0].at)
}

// Each UTC day is counted once, at its worst reported impact. Intervals are [start, end).
export function history(since: string, issues: Interval[], now: number, length: number) {
  const first = Date.parse(since)
  const today = dayStart(now)
  const days = Array.from({ length }, (_, index) => {
    const at = today - (length - index - 1) * day
    const issue = worst(issues.filter((i) => i.start < at + day && (i.end === undefined || i.end > at)))
    const state: keyof typeof labels = at < first ? 'missing' : (issue?.impact ?? 'operational')
    return { at, state, issue }
  })
  const tracked = days.filter((d) => d.state !== 'missing').length
  const healthy = days.filter((d) => d.state === 'operational').length
  const percent = tracked ? ((healthy / tracked) * 100).toFixed(2) + '%' : '—'
  const coverage =
    tracked < length ? ' · ' + tracked + (tracked === 1 ? ' day' : ' days') + ' tracked' : ''
  return { days, tracked, percent, summary: percent + ' uptime' + coverage }
}
