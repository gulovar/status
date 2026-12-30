import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview } from 'vite'
import { readContent, validate } from './content'
import { publish } from './build'
import { day } from './status'

// Build only in a temporary directory, separate from the Pages artifact.
const dir = mkdtempSync(join(tmpdir(), 'gulovar-demo-'))
process.on('exit', () => rmSync(dir, { recursive: true, force: true }))
const now = Date.now()
const ago = (minutes: number) => new Date(now - minutes * 60000).toISOString()
const components = readContent().components.map((c) => ({
  ...c,
  since: new Date(now - 100 * day).toISOString().slice(0, 10),
}))
const incidents = [
  {
    id: 'inference-latency',
    title: 'Slower responses from the inference API',
    impact: 'minor',
    affected: ['api-v1', 'api-v1beta'],
    start: ago(48),
    updates: [
      {
        at: ago(45),
        status: 'investigating',
        body: 'Some chat requests are taking longer than usual to start streaming. We are checking the request queues.',
      },
      {
        at: ago(16),
        status: 'identified',
        body: 'We found a backlog on one group of inference servers. We are moving requests to spare capacity.',
      },
    ],
  },
  {
    id: 'wallet-access',
    title: 'Some wallets were slow to open',
    impact: 'major',
    affected: ['wallet-v1'],
    start: ago(4 * 1440 + 35),
    updates: [
      {
        at: ago(4 * 1440 + 33),
        status: 'investigating',
        body: 'We are investigating timeouts when opening a wallet.',
      },
      {
        at: ago(4 * 1440 + 10),
        status: 'monitoring',
        body: 'Wallet requests are succeeding again. We are monitoring response times.',
      },
      {
        at: ago(4 * 1440),
        status: 'resolved',
        body: 'Wallet access has returned to normal. Balances were unaffected.',
      },
    ],
  },
  {
    id: 'model-library',
    title: 'Model pages were unavailable',
    impact: 'critical',
    affected: ['website'],
    start: ago(39 * 1440 + 21),
    updates: [
      {
        at: ago(39 * 1440 + 18),
        status: 'investigating',
        body: 'The model library is returning errors.',
      },
      { at: ago(39 * 1440), status: 'resolved', body: 'All model pages are available again.' },
    ],
  },
]
const content = validate({ components }, { incidents }, now)
await publish(dir, content, now, 'http://127.0.0.1:4174')
const server = await preview({
  configFile: false,
  root: dir,
  build: { outDir: dir },
  preview: { host: '127.0.0.1', port: 4174, strictPort: true },
})
server.printUrls()
