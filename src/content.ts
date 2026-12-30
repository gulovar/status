import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { z } from 'zod'

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const label = z.string().trim().min(1)
const timestamp = z.iso.datetime().transform(Date.parse)

const component = z.strictObject({
  id: slug,
  name: label,
  url: z.url({ protocol: /^https$/ }),
  icon: z.enum(['globe', 'server', 'wallet']),
  since: z.iso.date().nullable(),
})

const update = z.strictObject({
  at: timestamp,
  status: z.enum(['investigating', 'identified', 'monitoring', 'resolved']),
  body: label,
})

const incident = z.strictObject({
  id: slug,
  title: label,
  start: timestamp,
  end: timestamp.optional(),
  impact: z.enum(['minor', 'major', 'critical']),
  affected: z.array(slug).min(1),
  updates: z.array(update).min(1),
})

const componentsFile = z.strictObject({ components: z.array(component).min(1) })
const incidentsFile = z.strictObject({ incidents: z.array(incident) })

function unique(values: string[], label: string) {
  if (new Set(values).size !== values.length) throw Error('Duplicate ' + label)
}

export function validate(services: unknown, reports: unknown, now = Date.now()) {
  const { components } = componentsFile.parse(services)
  const { incidents } = incidentsFile.parse(reports)
  unique(
    components.map((c) => c.id),
    'component ID',
  )
  unique(
    incidents.map((i) => i.id),
    'incident ID',
  )
  for (const service of components) {
    if (service.since && Date.parse(service.since) > now)
      throw Error(service.id + ' starts in the future')
  }
  for (const issue of incidents) {
    const fail = (reason: string) => {
      throw Error(issue.id + ' — ' + reason)
    }
    unique(issue.affected, 'affected component in ' + issue.id)
    for (const id of issue.affected) {
      const service = components.find((c) => c.id === id)
      if (!service) fail('Unknown component ' + id)
      if (!service?.since || Date.parse(service.since) > issue.start)
        fail('Reporting has not started for ' + id)
    }
    issue.updates.sort((a, b) => b.at - a.at)
    const [latest, ...older] = issue.updates
    if (latest.at > now || issue.updates.some((u) => u.at < issue.start)) fail('Invalid update time')
    if (older.some((u) => u.status === 'resolved')) fail('Resolution must be the last update')
    if (issue.end !== undefined && (issue.end <= issue.start || issue.end > now))
      fail('Invalid end time')
    if (latest.status === 'resolved') issue.end ??= latest.at
    if (issue.end !== undefined && issue.end <= issue.start) fail('Resolution must follow the start')
  }
  incidents.sort((a, b) => b.start - a.start)
  return { components, incidents }
}

export function readContent() {
  const read = (name: string) =>
    parse(readFileSync('content/' + name + '.yaml', 'utf8'), { maxAliasCount: 0 })
  return validate(read('components'), read('incidents'))
}

export type Content = ReturnType<typeof validate>
export type Component = Content['components'][number]
export type Incident = Content['incidents'][number]
