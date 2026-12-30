import type { ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleAlert,
  Copy,
  Globe,
  History,
  Info,
  Moon,
  Rss,
  Server,
  Sun,
  Wallet,
  X,
} from 'lucide-react'
import type { Component, Content, Incident } from './content'
import {
  capitalize,
  current,
  dateTime,
  duration,
  history,
  labels,
  recent,
  serviceName,
  shortDate,
  stage,
  type Interval,
} from './status'

export const origin = 'https://status.gulovar.com'
export const incidentPath = (issue: Incident) => '/incidents/' + issue.id + '/'

export function Site({
  title,
  path,
  children,
  baseUrl,
}: {
  title: string
  path: string
  children: ReactNode
  baseUrl: string
}) {
  const demo = baseUrl !== origin
  const description =
    'Current service status, uptime and incident history for the Gulovar website, inference API and wallet.'
  return (
    <html lang="en-GB">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          httpEquiv="Content-Security-Policy"
          content="default-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'"
        />
        <meta name="referrer" content="no-referrer" />
        <meta name="description" content={description} />
        <meta name="theme-color" content="#041c15" />
        <title>{demo ? 'Demo · ' + title : title}</title>
        <link rel="icon" href="/favicon.svg" />
        <link rel="canonical" href={baseUrl + path} />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Gulovar incident updates"
          href="/feed.xml"
        />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={baseUrl + '/scout.webp'} />
        <meta property="og:url" content={baseUrl + path} />
        <script src="/theme.js"></script>
        <link rel="stylesheet" href="/style.css" />
        <script type="module" src="/client.js"></script>
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="top">
          <div className="wrap">
            <a className="brand" href="/" aria-label="Gulovar status home">
              <img className="light" width="136" height="39" src="/compact-pine.svg" alt="Gulovar" />
              <img className="dark" width="136" height="39" src="/compact-ivory.svg" alt="Gulovar" />
              <span>{demo ? 'Demo' : 'Status'}</span>
            </a>
            <nav aria-label="Status">
              <a
                className="history"
                href="/history/"
                aria-label="Incident history"
                aria-current={path === '/history/' ? 'page' : undefined}
              >
                <History size={18} />
                <span>History</span>
              </a>
              <button className="icon js" id="theme" aria-label="Switch theme">
                <Moon className="light" size={19} />
                <Sun className="dark" size={20} />
              </button>
              <a className="subscribe" id="subscribe" href="/feed.xml" aria-label="Subscribe to updates">
                <Rss size={16} />
                <span>Subscribe</span>
              </a>
            </nav>
          </div>
        </header>
        <main className="wrap" id="main">
          {children}
        </main>
        <footer className="wrap">
          <a href="https://gulovar.com">
            Gulovar.com <ArrowUpRight size={15} />
          </a>
          <div>
            <a href="https://gulovar.com/docs/">Docs</a>
            <a href="https://github.com/gulovar/status">GitHub</a>
            <a href="/feed.xml">
              <Rss size={14} />
              RSS feed
            </a>
          </div>
        </footer>
        <dialog id="rss" aria-labelledby="rss-title">
          <button className="icon close" aria-label="Close">
            <X size={20} />
          </button>
          <Rss className="accent" size={24} />
          <h2 id="rss-title">Subscribe to updates</h2>
          <p>Paste this address into your RSS reader to follow new incidents and updates.</p>
          <div className="feed">
            <input aria-label="RSS feed address" value={baseUrl + '/feed.xml'} readOnly />
            <button className="icon" aria-label="Copy feed address">
              <Copy size={18} />
            </button>
          </div>
          <div className="row">
            <a className="link" href="/feed.xml">
              Open RSS feed <ArrowUpRight size={16} />
            </a>
            <span role="status" />
          </div>
        </dialog>
      </body>
    </html>
  )
}

function Banner({ content, now }: { content: Content; now: number }) {
  const status = current(content.incidents)
  const active = content.incidents.filter((issue) => !issue.end)
  const pending = content.components.some((c) => !c.since)
  return (
    <section className="banner" data-state={status}>
      <div className="art">
        <img src="/scout.webp" width="800" height="640" fetchPriority="high" alt="" />
      </div>
      <div className="message">
        <h1>
          <span className="signal" />
          {status === 'operational'
            ? pending
              ? 'No active incidents'
              : 'All systems operational'
            : labels[status]}
        </h1>
        <p className="asof">
          Last updated <Time at={now} />
        </p>
        {active.length > 0 && (
          <a
            className="link active-report"
            href={active.length === 1 ? incidentPath(active[0]) : '#recent'}
          >
            {active.length === 1 ? 'View incident' : 'View incidents'} <ArrowRight size={16} />
          </a>
        )}
      </div>
    </section>
  )
}

function Time({ at }: { at: number }) {
  return <time dateTime={new Date(at).toISOString()}>{dateTime(at)}</time>
}
const icons = { globe: Globe, server: Server, wallet: Wallet }
function Service({ group, issues, now }: { group: Component[]; issues: Incident[]; now: number }) {
  const service = group[0]
  const Icon = icons[service.icon]
  const rows = group.length + group.filter((c) => c.since).length
  return (
    <tbody className="service">
      {group.map((endpoint, index) => (
        <Endpoint
          key={endpoint.id}
          service={endpoint}
          issues={issues.filter((i) => i.affected.includes(endpoint.id))}
          now={now}
          grouped={group.length > 1}
        >
          {index === 0 && (
            <th scope="rowgroup" rowSpan={group.length > 1 ? rows : 1}>
              <div className="identity">
                <Icon size={20} />
                {service.name}
              </div>
            </th>
          )}
        </Endpoint>
      ))}
    </tbody>
  )
}

function Endpoint({
  service,
  issues,
  now,
  grouped,
  children,
}: {
  service: Component
  issues: Incident[]
  now: number
  grouped: boolean
  children: ReactNode
}) {
  const status = service.since ? current(issues) : 'missing'
  const version = new URL(service.url).pathname.slice(1)
  const intervals: Interval[] = issues.map(({ start, end, impact, id, title }) => ({
    start,
    end,
    impact,
    id,
    title,
  }))
  const chart = service.since && history(service.since, intervals, now, 90)
  return (
    <>
      <tr>
        {children}
        <td className="endpoint">{service.url.slice(8)}</td>
        <td className="version">
          {version ? (
            <span className={version.includes('beta') ? 'beta' : ''}>{version}</span>
          ) : (
            <span className="none">—</span>
          )}
        </td>
        <td className="state">
          <span className="badge" data-state={status}>
            {service.since ? labels[status] : 'Not reporting'}
          </span>
        </td>
      </tr>
      {chart && (
        <tr className="chart-row">
          <td colSpan={grouped ? 3 : 4}>
            <div className="chart" data-since={service.since} data-issues={JSON.stringify(intervals)}>
              <div
                className="bars"
                role="slider"
                aria-label={serviceName(service) + ' daily status'}
                aria-valuemin={1}
                aria-valuemax={90}
                aria-valuenow={90}
                tabIndex={0}
              >
                {chart.days.map((d) => (
                  <span key={d.at} data-state={d.state} />
                ))}
              </div>
              <div className="tip" hidden>
                <time />
                <b />
                <span />
              </div>
              <div className="axis">
                <span>{shortDate(chart.days[0].at)}</span>
                <strong>{chart.summary}</strong>
                <span>Today</span>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

function Services({ content, now }: { content: Content; now: number }) {
  return (
    <section>
      <div className="section-head">
        <h2>
          Services{' '}
          <button className="icon help js" aria-label="How uptime is calculated">
            <Info size={16} />
          </button>
        </h2>
        <label className="period js">
          <CalendarDays size={16} />
          <select aria-label="Uptime period" defaultValue="90">
            {[7, 30, 90].map((n) => (
              <option key={n} value={n}>
                Last {n} days
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
      </div>
      <dialog id="method" aria-labelledby="method-title">
        <button className="icon close" aria-label="Close">
          <X size={20} />
        </button>
        <h2 id="method-title">How we calculate uptime</h2>
        <p>
          Each bar shows one UTC day and the most severe incident we reported that day. Uptime is the
          share of tracked days without a reported incident.
        </p>
        <p>
          We exclude days before reporting began. Services marked “Not reporting” have no published
          status yet.
        </p>
        <ul className="legend">
          {Object.entries(labels).map(([state, label]) => (
            <li key={state} data-state={state}>
              {label}
            </li>
          ))}
        </ul>
      </dialog>
      <table className="services" aria-label="Service status">
        <thead>
          <tr>
            {['Service', 'Endpoint', 'Version', 'Status'].map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        {Object.values(Object.groupBy(content.components, (c) => c.name)).map(
          (group) =>
            group && <Service key={group[0].name} group={group} issues={content.incidents} now={now} />,
        )}
      </table>
    </section>
  )
}

function Empty({ recentOnly = false }: { recentOnly?: boolean }) {
  return (
    <div className="empty">
      <img src="/sleep.webp" alt="" width="68" height="68" />
      <p>{recentOnly ? 'No incidents reported in the last 14 days.' : 'No incidents reported yet.'}</p>
    </div>
  )
}

type IssueProps = { issue: Incident; components: Component[] }

function Tags({ issue, components }: IssueProps) {
  return (
    <div className="tags">
      {components
        .filter((c) => issue.affected.includes(c.id))
        .map((c) => (
          <span key={c.id}>{serviceName(c)}</span>
        ))}
    </div>
  )
}

function Impact({ issue }: { issue: Incident }) {
  const resolved = stage(issue) === 'resolved'
  const Icon = resolved ? CircleCheck : CircleAlert
  return (
    <div className="impact">
      <span className="badge" data-state={resolved ? 'operational' : issue.impact}>
        <Icon size={15} />
        {capitalize(stage(issue))}
      </span>
      {capitalize(issue.impact)} impact
    </div>
  )
}

function Card({ issue, components }: IssueProps) {
  return (
    <a className="card panel" href={incidentPath(issue)} data-ended={issue.end}>
      <Impact issue={issue} />
      <h3>
        {issue.title}
        <ChevronRight size={19} />
      </h3>
      <p className="meta">
        Started <Time at={issue.start} />
        {issue.end && ' · ' + duration(issue.end - issue.start)}
      </p>
      <p className="body">{issue.updates[0].body}</p>
      <Tags issue={issue} components={components} />
    </a>
  )
}

export function Home({ content, now }: { content: Content; now: number }) {
  const reports = recent(content.incidents, now)
  return (
    <>
      <Banner content={content} now={now} />
      <Services content={content} now={now} />
      <section id="recent">
        <div className="section-head">
          <h2>Recent incidents</h2>
          <a className="link" href="/history/">
            View history <ArrowRight size={16} />
          </a>
        </div>
        {reports.map((issue) => (
          <Card key={issue.id} issue={issue} components={content.components} />
        ))}
        <div className="no-reports" hidden={reports.length > 0}>
          <Empty recentOnly />
        </div>
      </section>
    </>
  )
}

function Back({ history = false }: { history?: boolean }) {
  return (
    <a className="link back" href={history ? '/history/' : '/'}>
      <ArrowLeft size={16} />
      {history ? 'Incident history' : 'Back to status'}
    </a>
  )
}

export function Archive({ components, incidents }: Content) {
  const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const groups = Object.groupBy(incidents, (i) => month.format(i.start))
  return (
    <div className="inner">
      <Back />
      <h1>Incident history</h1>
      {Object.entries(groups).map(([heading, group]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {group?.map((issue) => (
            <Card key={issue.id} issue={issue} components={components} />
          ))}
        </section>
      ))}
      {!incidents.length && <Empty />}
    </div>
  )
}

export function Details({ issue, components }: IssueProps) {
  return (
    <article className="inner">
      <Back history />
      <Impact issue={issue} />
      <h1>{issue.title}</h1>
      <h2>Affected services</h2>
      <Tags issue={issue} components={components} />
      <h2>Timeline</h2>
      <dl className="panel timeline">
        <div>
          <dt>Started</dt>
          <dd>
            <Time at={issue.start} />
          </dd>
        </div>
        <div>
          <dt>Ended</dt>
          <dd>{issue.end ? <Time at={issue.end} /> : 'Ongoing'}</dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>
            {issue.end ? (
              duration(issue.end - issue.start)
            ) : (
              <span data-start={issue.start}>Ongoing</span>
            )}
          </dd>
        </div>
      </dl>
      <h2>Updates</h2>
      <ol className="updates">
        {issue.updates.map((u) => (
          <li key={u.at} data-state={u.status === 'resolved' ? 'operational' : issue.impact}>
            <h3>{capitalize(u.status)}</h3>
            <Time at={u.at} />
            <p className="body">{u.body}</p>
          </li>
        ))}
      </ol>
    </article>
  )
}

export function NotFound() {
  return (
    <div className="inner">
      <Back />
      <h1>Page not found</h1>
      <a className="link" href="/history/">
        View incident history <ArrowRight size={16} />
      </a>
    </div>
  )
}
