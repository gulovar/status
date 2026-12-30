import { day, dayStart, duration, history, labels, shortDate, type Interval } from './status'

function setupDialog(trigger: string, id: string) {
  const dialog = document.querySelector<HTMLDialogElement>(id)
  if (!dialog) return
  const button = document.querySelector<HTMLElement>(trigger)!
  button.setAttribute('aria-haspopup', 'dialog')
  button.onclick = (e) => {
    e.preventDefault()
    dialog.showModal()
  }
  dialog.querySelector<HTMLButtonElement>('.close')!.onclick = () => dialog.close()
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
      dialog.close()
  })
}
setupDialog('#subscribe', '#rss')
setupDialog('.help', '#method')
const feed = document.querySelector<HTMLInputElement>('.feed input')!
feed.onclick = () => feed.select()
document.querySelector<HTMLButtonElement>('.feed button')!.onclick = async () => {
  const status = document.querySelector<HTMLElement>('#rss [role="status"]')!
  try {
    await navigator.clipboard.writeText(feed.value)
    status.textContent = 'Copied'
  } catch {
    feed.select()
    status.textContent = 'Select and copy'
  }
  setTimeout(() => {
    status.textContent = ''
  }, 2400)
}

function setupChart(root: HTMLElement) {
  const bars = root.querySelector<HTMLElement>('.bars')!
  const tip = root.querySelector<HTMLElement>('.tip')!
  const axis = root.querySelector<HTMLElement>('.axis')!
  const since = root.dataset.since!
  const issues: Interval[] = JSON.parse(root.dataset.issues!)
  let days: ReturnType<typeof history>['days']
  let selected = 0
  function hide() {
    tip.hidden = true
    bars.children[selected]?.classList.remove('selected')
  }
  function display(index: number, show = true) {
    hide()
    selected = Math.max(0, Math.min(index, days.length - 1))
    const d = days[selected]
    const date = shortDate(d.at)
    const status = labels[d.state]
    bars.setAttribute('aria-valuenow', String(selected + 1))
    bars.setAttribute('aria-valuetext', [date, status, d.issue?.title].filter(Boolean).join(', '))
    if (!show) return
    const bar = bars.children[selected] as HTMLElement
    bar.classList.add('selected')
    tip.querySelector('time')!.textContent = date
    tip.querySelector('b')!.textContent = status
    tip.querySelector('span')!.textContent = d.issue?.title ?? ''
    tip.hidden = false
    const left = bar.offsetLeft + (bar.offsetWidth - tip.offsetWidth) / 2
    tip.style.left = Math.max(0, Math.min(left, root.clientWidth - tip.offsetWidth)) + 'px'
  }
  function atPointer(event: PointerEvent) {
    const rect = bars.getBoundingClientRect()
    display(Math.floor(((event.clientX - rect.left) / rect.width) * days.length))
  }
  bars.onpointermove = atPointer
  bars.onpointerdown = atPointer
  bars.onpointerleave = (e) => {
    if (e.pointerType === 'mouse') hide()
  }
  bars.onblur = hide
  bars.onfocus = () => display(selected)
  bars.onkeydown = (e) => {
    const positions: Record<string, number> = {
      ArrowLeft: selected - 1,
      ArrowDown: selected - 1,
      ArrowRight: selected + 1,
      ArrowUp: selected + 1,
      Home: 0,
      End: days.length - 1,
    }
    if (e.key === 'Escape') hide()
    if (Object.hasOwn(positions, e.key)) {
      e.preventDefault()
      display(positions[e.key])
    }
  }
  document.addEventListener('pointerdown', (e) => {
    if (!bars.contains(e.target as Node)) hide()
  })
  return (now: number, length: number) => {
    const result = history(since, issues, now, length)
    days = result.days
    bars.replaceChildren(
      ...days.map((d) => {
        const bar = document.createElement('span')
        bar.dataset.state = d.state
        return bar
      }),
    )
    bars.setAttribute('aria-valuemax', String(length))
    display(length - 1, false)
    axis.querySelector('span')!.textContent = shortDate(days[0].at)
    const tracked = result.tracked
    axis.querySelector('strong')!.textContent =
      result.percent +
      ' uptime' +
      (tracked < length ? ' · ' + tracked + (tracked === 1 ? ' day' : ' days') + ' tracked' : '')
  }
}
const charts = Array.from(document.querySelectorAll<HTMLElement>('.chart'), setupChart)
const period = document.querySelector<HTMLSelectElement>('.period select')
let renderedDay: number
function update(force = false) {
  const now = Date.now()
  const start = dayStart(now)
  const running = document.querySelector<HTMLElement>('[data-start]')
  if (running) running.textContent = duration(now - Number(running.dataset.start))
  if (!period || (!force && renderedDay === start)) return
  renderedDay = start
  charts.forEach((render) => render(now, Number(period.value)))
  const cards = document.querySelectorAll<HTMLElement>('#recent .card')
  for (const card of cards) card.hidden = Number(card.dataset.ended) <= start - 13 * day
  document.querySelector<HTMLElement>('.no-reports')!.hidden = Array.from(cards).some((c) => !c.hidden)
}
period?.addEventListener('change', () => update(true))
update()
setInterval(() => update(), 60000)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) update()
})
