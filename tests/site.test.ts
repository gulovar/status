import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium, type Page } from 'playwright'
import { readContent, validate } from '../src/content'
import { publish } from '../src/build'
import { origin } from '../src/Site'
import { day } from '../src/status'

async function local(page: Page, root: string) {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    const file = join(root, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '')
    await route.fulfill({ path: file })
  })
  page.setDefaultTimeout(5000)
  await page.goto(origin)
  return errors
}

test('published dashboard, themes, controls and archive', async (t) => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const p = await browser.newPage({ colorScheme: 'light' })
  const errors = await local(p, 'dist')
  const content = readContent()
  assert.deepEqual(
    await p.locator('.endpoint').allTextContents(),
    content.components.map((c) => c.url.slice(8)),
  )
  for (const width of [320, 390, 600, 691, 768, 1280]) {
    await p.setViewportSize({ width, height: 800 })
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
  }
  await p.getByRole('button', { name: 'Use dark theme' }).click()
  await p.reload()
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'dark')
  await p.locator('.period select').selectOption('7')
  const slider = p.getByRole('slider').first()
  assert.equal(await slider.locator('span').count(), 7)
  await slider.press('Home')
  assert.equal(await slider.getAttribute('aria-valuenow'), '1')
  await slider.press('ArrowRight')
  assert.equal(await slider.getAttribute('aria-valuenow'), '2')
  await slider.press('Escape')
  assert.ok(await p.locator('.tip').first().isHidden())
  await p.locator('.help').click()
  assert.ok(await p.getByRole('dialog').isVisible())
  await p.keyboard.press('Escape')
  await p.locator('#subscribe').click()
  assert.equal(await p.locator('.feed input').inputValue(), origin + '/feed.xml')
  await p.locator('#rss .close').click()
  await p.locator('nav .history').click()
  assert.equal(await p.locator('h1').innerText(), 'Incident history')
  await p.locator('.back').click()
  assert.equal(p.url(), origin + '/')
  assert.deepEqual(errors, [])
})

test('all endpoints reporting, multiple impacts, archive and update timeline', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'gulovar-fixtures-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const now = Date.now()
  const ago = (days: number) => new Date(now - days * day).toISOString()
  const components = readContent().components.map((c) => ({ ...c, since: ago(100).slice(0, 10) }))
  const issue = {
    id: 'example',
    title: 'Example report',
    affected: ['api-v1', 'wallet-v1beta'],
    impact: 'critical',
    start: ago(1),
    updates: [
      { at: ago(1), status: 'investigating', body: 'Checking for errors.' },
      { at: ago(0.5), status: 'identified', body: 'We found the cause.' },
    ],
  }
  const old = {
    ...issue,
    id: 'older',
    start: ago(20),
    updates: [{ at: ago(19), status: 'resolved', body: 'Service recovered.' }],
  }
  await publish(dir, validate({ components }, { incidents: [issue, old] }, now), now)
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const p = await browser.newPage({ viewport: { width: 375, height: 790 }, hasTouch: true })
  const errors = await local(p, dir)
  assert.equal(await p.locator('h1').innerText(), 'Major outage')
  assert.equal(await p.locator('.state [data-state=critical]').count(), 2)
  assert.equal(await p.locator('.bars span').count(), 450)
  assert.equal(await p.locator('.card').count(), 1)
  assert.equal(await p.locator('.active-report').getAttribute('href'), '/incidents/example/')
  await p.locator('.bars').nth(1).locator('span').last().tap()
  assert.match(await p.locator('.tip:visible').innerText(), /Example report/)
  await p.locator('#recent .link').click()
  assert.equal(await p.locator('.card').count(), 2)
  await p.locator('.card').first().click()
  assert.equal(await p.locator('h1').innerText(), 'Example report')
  assert.deepEqual(await p.locator('.tags span').allTextContents(), [
    'Inference API v1',
    'Wallet v1beta',
  ])
  assert.deepEqual(await p.locator('.updates h3').allTextContents(), ['Identified', 'Investigating'])
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 375)
  assert.deepEqual(errors, [])
})
