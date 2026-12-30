import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { readContent, type Content } from './content'
import { Archive, Details, Home, NotFound, Site, incidentPath, origin } from './Site'
import { capitalize, serviceName, stage } from './status'

const escapeXml = (input: string) =>
  input.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function feed({ components, incidents }: Content, baseUrl = origin) {
  const items = incidents
    .toSorted((a, b) => b.updates[0].at - a.updates[0].at)
    .map((issue) => {
      const url = baseUrl + incidentPath(issue)
      const latest = issue.updates[0]
      const affected = components
        .filter((c) => issue.affected.includes(c.id))
        .map(serviceName)
        .join(', ')
      const body = '[' + capitalize(stage(issue)) + '] ' + latest.body + ' — ' + affected
      return `<item>
      <title>${escapeXml(issue.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="false">${url}#${latest.at}</guid>
      <pubDate>${new Date(latest.at).toUTCString()}</pubDate>
      <description>${escapeXml(body)}</description>
    </item>`
    })
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${baseUrl === origin ? '' : 'Demo · '}Gulovar Status</title>
    <link>${baseUrl}/</link>
    <description>Gulovar service incidents and updates</description>
    <atom:link href="${baseUrl}/feed.xml" rel="self" type="application/rss+xml"/>
    <language>en</language>
    ${items.join('\n    ')}
  </channel>
</rss>
`
}

export async function publish(output: string, content: Content, now = Date.now(), baseUrl = origin) {
  cpSync('public', output, { recursive: true })
  await build({
    entryPoints: ['src/client.ts'],
    bundle: true,
    format: 'esm',
    target: 'es2022',
    minify: true,
    outfile: join(output, 'client.js'),
  })
  function page(path: string, title: string, children: ReactNode) {
    const html = renderToStaticMarkup(
      <Site baseUrl={baseUrl} path={path} title={title}>
        {children}
      </Site>,
    )
    const file = join(output, path, path.endsWith('/') ? 'index.html' : '')
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, '<!doctype html>' + html)
  }
  page('/', 'Gulovar Status', <Home content={content} now={now} />)
  page('/history/', 'Incident history · Gulovar Status', <Archive {...content} />)
  for (const issue of content.incidents)
    page(
      incidentPath(issue),
      issue.title + ' · Gulovar Status',
      <Details issue={issue} components={content.components} />,
    )
  page('/404.html', 'Page not found · Gulovar Status', <NotFound />)
  writeFileSync(join(output, 'feed.xml'), feed(content, baseUrl))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const content = readContent()
  rmSync('dist', { recursive: true, force: true })
  await publish('dist', content)
}
