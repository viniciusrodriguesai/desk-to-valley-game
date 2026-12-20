import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'

const live = process.argv[2] === '--live'
const approved = process.argv[3]
if (live) assert.match(approved ?? '', /^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+\/viewform$/)
const dir = live ? 'evidence/fast04d.1/live' : 'test-results/feedback'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const errors = []
const external = []
const fixture = 'https://forms.gle/Example123'
const save = page => page.evaluate(() => localStorage.getItem('valleybound.v1'))
const shot = (page, name) => page.screenshot({ path: dir + '/' + name + '.png', animations: 'disabled' })
const button = (page, name) => page.getByRole('button', { name, exact: true })
const focused = locator => locator.evaluate(el => el === document.activeElement)

async function checkLayout(locator) {
  for (const el of await locator.all()) {
    const visible = await el.evaluate(node => {
      const b = node.getBoundingClientRect()
      return b.width > 0 && b.left >= 0 && b.right <= innerWidth && b.top >= 0 &&
        b.bottom <= innerHeight && node.scrollWidth <= node.clientWidth + 1
    })
    assert.ok(visible, 'Clipped ' + await el.innerText())
  }
}

async function check(url, device, mode) {
  const touch = device === 'mobile'
  const viewport = touch ? { width: 390, height: 844 } : { width: 1366, height: 768 }
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch,
    reducedMotion: touch ? 'reduce' : 'no-preference' })
  const context = page.context()
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text())
    if (m.type() === 'warning') console.warn(m.text())
  })
  // Offline by default. Only the explicit live run can load the public form.
  await context.route('**/*', route => {
    const request = route.request()
    if (new URL(request.url()).origin === new URL(url).origin) return route.continue()
    if (live && !request.isNavigationRequest() && request.frame().page() !== page) {
      return request.method() === 'GET' ? route.continue() : route.abort()
    }
    external.push(request.url())
    if (live) return request.url() === approved && request.method() === 'GET' ? route.continue() : route.abort()
    return route.fulfill({ contentType: 'text/html', body: '<title>Offline fixture</title>' })
  })
  await page.goto(url)
  const trigger = button(page, 'Feedback')
  const dialog = page.getByRole('dialog', { name: /feedback/i })
  const cancel = button(page, 'Cancel')
  const activate = el => touch ? el.tap() : el.click()
  const capture = name => shot(page, name + '-' + device)
  assert.ok(await button(page, 'New Game').isVisible())
  assert.ok(await trigger.isVisible(), 'Feedback missing on main menu')
  await checkLayout(page.locator('#menu h1, #menu button'))
  if (live || mode === 'missing') await capture('menu')
  if (touch) await trigger.tap()
  else {
    await button(page, 'Settings').focus()
    await page.keyboard.press('Tab')
    assert.ok(await focused(trigger))
    await page.keyboard.press('Enter')
  }
  assert.ok(await dialog.isVisible())
  assert.ok(await focused(cancel))
  assert.equal(await dialog.locator('dt').count(), 6)
  assert.match(await dialog.innerText(), /Google Forms/)
  assert.equal(await dialog.locator('input, textarea, select').count(), 0)
  await checkLayout(dialog.locator('button:visible, a:visible, dl'))
  assert.equal(await save(page), null)
  assert.deepEqual(external, [])
  async function openForm(source) {
    const expected = live ? approved : fixture
    const link = dialog.getByRole('link', { name: 'Open feedback form', exact: true })
    assert.ok(await link.isVisible(), 'Expected an enabled feedback link in the built game')
    assert.equal(await link.getAttribute('href'), expected)
    assert.equal(await link.getAttribute('target'), '_blank')
    assert.deepEqual((await link.getAttribute('rel')).split(' ').sort(), ['noopener', 'noreferrer'])
    await capture(live ? 'dialog-' + source : 'fixture')
    assert.deepEqual(external, [])
    if (!touch) {
      await cancel.focus()
      await page.keyboard.press('Tab')
      assert.ok(await focused(link))
    }
    const [tab] = await Promise.all([context.waitForEvent('page'), touch ? link.tap() : page.keyboard.press('Enter')])
    await tab.waitForURL(expected, { waitUntil: 'domcontentloaded' })
    assert.equal(tab.url(), expected)
    assert.deepEqual(external.splice(0), [expected])
    assert.ok(await tab.evaluate(() => !opener && !document.referrer))
    if (live) {
      assert.match(await tab.title(), /Desk to Valley.*Player Feedback/i)
      await tab.getByText('Feedback category', { exact: true }).first().waitFor({ state: 'visible' })
      // Google enables the choices after its scripts initialize. Trial performs no click.
      await tab.getByRole('radio', { name: 'Report a bug', exact: true }).click({ trial: true })
      assert.ok(await tab.getByRole('textbox').first().isEditable(), 'Description field is unavailable')
      await shot(tab, 'form-' + source + '-' + device)
      console.log(device, source, 'signed-out form open, editable, no opener or referrer')
    }
    await tab.close()
    assert.ok(await dialog.isVisible())
    assert.ok(await focused(link))
  }
  if (live || mode === 'enabled') await openForm('main')
  else {
    assert.match(await dialog.innerText(), /unavailable/i)
    assert.equal(await dialog.locator('a[href]').count(), 0)
    assert.ok(await button(page, 'Open feedback form').isDisabled())
  }
  await page.keyboard.press('Escape')
  assert.ok(await focused(trigger))
  assert.equal(await save(page), null)
  if (live || mode === 'missing') {
    await activate(button(page, 'Settings'))
    await page.selectOption('[name=quality]', 'low')
    await activate(button(page, 'Done'))
    await activate(button(page, 'New Game'))
    await page.fill('[name=name]', 'Alex')
    await activate(button(page, 'Start game'))
    await activate(button(page, 'Skip tutorial'))
    await activate(button(page, 'Leave tutorial'))
    await activate(button(page, 'Study'))
    const before = await save(page)
    assert.equal(JSON.parse(before).skill, 1)
    await capture('hud')
    if (touch) await button(page, 'Pause').tap()
    else await page.keyboard.press('Escape')
    assert.ok(await trigger.isVisible(), 'Feedback missing on pause')
    await checkLayout(page.locator('#menu button, #slot'))
    await capture('pause')
    await activate(trigger)
    for (const key of ['1', '2', '3', 'l']) await page.keyboard.press(key)
    if (touch) await page.touchscreen.tap(10, 10)
    else await page.mouse.click(20, 20)
    assert.ok(await dialog.isVisible())
    assert.ok(await page.locator('#hud').isHidden())
    assert.equal(await page.locator('dialog[open]').count(), 1)
    if (live) {
      assert.ok(await save(page) === before, 'Save changed while paused')
      await openForm('pause')
      assert.ok(await save(page) === before, 'Opening the form changed the save')
      assert.ok(await page.locator('#hud').isHidden())
    } else await capture('feedback')
    await page.setViewportSize({ width: 844, height: 390 })
    await checkLayout(dialog)
    await page.setViewportSize(viewport)
    await activate(cancel)
    assert.ok(await focused(trigger))
    assert.ok(await button(page, 'Continue').isVisible())
    assert.equal(await page.inputValue('[name=quality]'), 'low')
    await activate(button(page, 'Continue'))
    assert.equal(await page.innerText('#skill'), '1')
    assert.ok(await save(page) === before, 'Save changed after resuming')
  }
  assert.deepEqual(external, [])
  await context.close()
  console.log(device, mode, 'passed')
}

try {
  if (live) {
    const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
    try {
      for (const device of ['desktop', 'mobile']) await check(server.resolvedUrls.local[0], device, 'live')
    } finally { await server.close() }
  } else for (const [mode, value] of [['missing', ''], ['invalid', 'https://example.invalid/private'], ['enabled', fixture]]) {
    process.env.DESK_FEEDBACK_URL = value
    const dev = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
    try {
      await dev.listen()
      for (const device of ['desktop', 'mobile']) await check(dev.resolvedUrls.local[0], device, mode)
    } finally { await dev.close() }
  }
  assert.deepEqual(errors, [])
  console.log('No game console or page errors.', live ? 'Live form opened without submission.' : 'External navigation intercepted locally.')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
