import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

// Run against a production preview with QA_URL and an optional QA_EVIDENCE directory.
const url = process.env.QA_URL || 'http://127.0.0.1:4175/'
const evidence = process.env.QA_EVIDENCE || 'test-results/camera'
const baseline = process.argv.includes('--baseline')
const desktop = { width: 1366, height: 768 }
const phone = { width: 390, height: 844 }
const landscape = { width: 568, height: 320 }
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const errors = []
await mkdir(evidence, { recursive: true })

async function open(viewport, mobile = false, blockWebGL = false) {
  const context = await browser.newContext({
    viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: mobile ? 'reduce' : 'no-preference'
  })
  await context.addInitScript(blocked => {
    window.sceneDraws = 0
    const acquire = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, options) {
      if (kind !== 'webgl2') return acquire.call(this, kind, options)
      return blocked ? null : acquire.call(this, kind, { ...options, preserveDrawingBuffer: true })
    }
    for (const method of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) {
      const draw = WebGL2RenderingContext.prototype[method]
      WebGL2RenderingContext.prototype[method] = function (...args) {
        window.sceneDraws++
        return draw.apply(this, args)
      }
    }
  }, blockWebGL)
  const page = await context.newPage()
  page.setDefaultTimeout(7000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  const response = await page.goto(url)
  assert.equal(response?.status(), 200)
  if (!blockWebGL) await page.waitForFunction(() => window.sceneDraws > 0)
  return page
}

const shot = (page, name) => page.screenshot({ path: `${evidence}/${name}.png`, animations: 'disabled' })
const canvas = page => page.locator('canvas')
const frame = async page => createHash('sha256').update(await canvas(page).evaluate(element => element.toDataURL())).digest('hex')
const slot = page => page.evaluate(() => [localStorage.getItem('valleybound.v1'), localStorage.getItem('valleybound.journeys.v1')])
const button = (page, name) => page.getByRole('button', { name, exact: true })
const left = page => button(page, 'Rotate room left')
const right = page => button(page, 'Rotate room right')
const reset = page => button(page, 'Reset view')
const draws = page => page.evaluate(() => window.sceneDraws)
const beat = page => page.evaluate(() => new Promise(resolve => {
  requestAnimationFrame(() => requestAnimationFrame(resolve))
}))

async function firstScreen(page, name) {
  const stats = await canvas(page).evaluate(element => {
    const gl = element.getContext('webgl2')
    const { drawingBufferWidth: w, drawingBufferHeight: h } = gl
    const pixels = new Uint8Array(w * h * 4)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    const menu = document.getElementById('menu').getBoundingClientRect()
    let visible = 0, covered = 0
    const bounds = [w, h, 0, 0]
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (pixels[((h-y-1)*w + x)*4 + 3] < 128) continue
      visible++
      const cssX = x * innerWidth / w, cssY = y * innerHeight / h
      if (cssX >= menu.left && cssX <= menu.right && cssY >= menu.top && cssY <= menu.bottom) covered++
      bounds[0] = Math.min(bounds[0], x)
      bounds[1] = Math.min(bounds[1], y)
      bounds[2] = Math.max(bounds[2], x)
      bounds[3] = Math.max(bounds[3], y)
    }
    return { version: gl.getParameter(gl.VERSION), draws: window.sceneDraws, visible, covered, bounds, viewport: [w, h] }
  })
  console.log(name, JSON.stringify(stats))
  assert.match(stats.version, /^WebGL 2\.0/)
  assert.ok(stats.visible > stats.viewport[0] * stats.viewport[1] * .07, 'Opening draws a substantial room')
  assert.ok(stats.covered / stats.visible < .08, 'Menu leaves the room visible')
  assert.ok(await button(page, 'New Game').isVisible())
  assert.deepEqual(await slot(page), [null, null])
  await shot(page, name)
}

async function start(page) {
  const press = async name => {
    const target = button(page, name)
    await (page.viewportSize().width < 500 ? target.tap() : target.click())
  }
  await press('New Game')
  await press('Start game')
  await press('Play now')
}

async function cameraLayout(page, neighbors) {
  const onScreen = await page.locator('#roomCamera').evaluate((element, selectors) => {
    const box = element.getBoundingClientRect()
    const clear = selectors.every(selector => {
      const other = document.querySelector(selector).getBoundingClientRect()
      return box.right <= other.left || box.left >= other.right || box.bottom <= other.top || box.top >= other.bottom
    })
    return clear && box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight
  }, neighbors)
  assert.ok(onScreen, `Camera controls fit beside ${neighbors.join(', ')} at ${JSON.stringify(page.viewportSize())}`)
}

async function angle(page, control, keyboard = false) {
  const previous = await frame(page)
  if (keyboard) {
    await control.focus()
    await page.keyboard.press('Enter')
  } else await control.click()
  await beat(page)
  assert.notEqual(await frame(page), previous, 'Camera changes the rendered room')
}

async function tapAngle(page, control) {
  const before = await draws(page)
  await control.tap()
  await page.waitForFunction(previous => window.sceneDraws > previous, before)
}

async function drag(page, from, to) {
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(...to, { steps: 6 })
  await page.mouse.up()
  await beat(page)
}

async function swipe(page, from, to) {
  const session = await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] })
  for (let step = 1; step <= 6; step++) {
    const [x, y] = from.map((value, i) => value + (to[i]-value)*step/6)
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
    await beat(page)
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await session.detach()
  await beat(page)
}

try {
  const page = await open(desktop)
  const mobile = await open(phone, true)
  await firstScreen(page, baseline ? 'published-desktop' : 'menu-desktop')
  await firstScreen(mobile, baseline ? 'published-mobile' : 'menu-mobile')
  if (!baseline) {
    await page.bringToFront()
    assert.ok(await left(page).isVisible(), 'The main menu exposes accessible camera controls')
    assert.ok(await reset(page).isVisible(), 'The Reset view control uses its visible label as its accessible name')
    await cameraLayout(page, ['#menu'])
    const opening = await frame(page)
    const initialDraws = await draws(page)
    await beat(page)
    assert.equal(await draws(page), initialDraws, 'The idle menu does not redraw')
    await angle(page, left(page), true)
    console.log('Opening draw calls:', initialDraws, 'single button rotation:', await draws(page) - initialDraws)
    await shot(page, 'menu-left')
    await reset(page).click()
    await beat(page)
    assert.equal(await frame(page), opening, 'Reset restores the initial frame')
    await drag(page, [1020, 390], [940, 390])
    const dragged = await frame(page)
    assert.notEqual(dragged, opening, 'A mouse drag turns the menu room')
    assert.deepEqual(await slot(page), [null, null])
    await shot(page, 'menu-dragged')
    await button(page, 'Settings').click()
    await drag(page, [1020, 390], [950, 390])
    assert.equal(await frame(page), dragged, 'A modal gates drag input')
    await button(page, 'Done').click()
    await reset(page).click()
    await start(page)
    await cameraLayout(page, ['#stats', '#controls'])
    const saved = await slot(page)
    assert.ok(saved[0])
    await shot(page, 'room-desktop')
    const room = await frame(page)
    await angle(page, right(page))
    const turned = await frame(page)
    await shot(page, 'room-right')
    assert.deepEqual(await slot(page), saved)
    await button(page, 'Pause').click()
    await button(page, 'Continue').click()
    assert.equal(await frame(page), turned, 'Pause and Continue retain the camera angle')
    assert.deepEqual(await slot(page), saved)
    await page.keyboard.press('l')
    assert.ok(await page.locator('#laptop').isVisible())
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 800, height: 600 })
    await page.waitForFunction(() => document.querySelector('canvas').clientWidth === innerWidth)
    await cameraLayout(page, ['#stats', '#controls'])
    assert.notEqual(await frame(page), turned)
    await page.setViewportSize(desktop)
    await page.waitForFunction(() => document.querySelector('canvas').clientWidth === innerWidth)
    assert.equal(await frame(page), turned, 'Resize retains the selected angle')
    assert.deepEqual(await slot(page), saved)
    await reset(page).click()
    await beat(page)
    assert.equal(await frame(page), room)
    await angle(page, right(page))
    // This point is on the quilt. Start a drag there to check drag/pick isolation.
    await page.mouse.move(543, 425)
    assert.match(await page.locator('#hint').innerText(), /Rest/)
    await drag(page, [543, 425], [571, 425])
    assert.deepEqual(await slot(page), saved, 'A drag over a prop does not spend an action')
    await reset(page).click()
    await beat(page)
    await angle(page, right(page))
    // The laptop mesh should perform Code at its new screen position.
    await page.mouse.move(762, 307)
    assert.match(await page.locator('#hint').innerText(), /Code/)
    await page.mouse.click(762, 307)
    const coded = await slot(page)
    assert.equal(JSON.parse(coded[0]).block, JSON.parse(saved[0]).block + 1)
    assert.equal(JSON.parse(coded[0]).pose, 'code')
    await page.keyboard.press('1')
    assert.equal(JSON.parse((await slot(page))[0]).pose, 'study', 'The Study shortcut still commits a move')
    await shot(page, 'room-after-study')
    await page.context().close()

    await mobile.bringToFront()
    await cameraLayout(mobile, ['#menu'])
    const portrait = await frame(mobile)
    await swipe(mobile, [202, 560], [130, 560])
    assert.notEqual(await frame(mobile), portrait, 'A finger drag turns the menu room')
    await shot(mobile, 'menu-mobile-swiped')
    await tapAngle(mobile, reset(mobile))
    assert.equal(await frame(mobile), portrait, 'Touch reset restores the opening angle')
    await mobile.setViewportSize(landscape)
    await mobile.waitForFunction(() => document.querySelector('canvas').clientWidth === innerWidth)
    await firstScreen(mobile, 'menu-mobile-landscape')
    await cameraLayout(mobile, ['#menu'])
    await mobile.setViewportSize(phone)
    await mobile.waitForFunction(() => document.querySelector('canvas').clientWidth === innerWidth)
    await start(mobile)
    const mobileSave = await slot(mobile)
    await cameraLayout(mobile, ['#stats', '#controls'])
    await mobile.locator('#stats').screenshot({ path: `${evidence}/hud-mobile.png` })
    await mobile.locator('#actions').screenshot({ path: `${evidence}/actions-mobile.png` })
    await shot(mobile, 'room-mobile')
    const mobileRoom = await frame(mobile)
    await tapAngle(mobile, left(mobile))
    assert.notEqual(await frame(mobile), mobileRoom)
    await shot(mobile, 'room-mobile-left')
    await mobile.setViewportSize(landscape)
    await mobile.waitForFunction(() => document.querySelector('canvas').clientWidth === innerWidth)
    await shot(mobile, 'room-mobile-landscape')
    await cameraLayout(mobile, ['#stats', '#controls'])
    assert.ok(await reset(mobile).isVisible())
    await mobile.setViewportSize(phone)
    await mobile.waitForFunction(() => document.querySelector('canvas').clientWidth === innerWidth)
    await tapAngle(mobile, reset(mobile))
    assert.equal(await frame(mobile), mobileRoom)
    assert.deepEqual(await slot(mobile), mobileSave)
    await canvas(mobile).evaluate(element => element.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
    await mobile.getByRole('alert').waitFor()
    assert.equal(await reset(mobile).isVisible(), false)
    assert.deepEqual(await slot(mobile), mobileSave)
    await shot(mobile, 'context-lost')
    await mobile.reload()
    assert.ok(await button(mobile, 'Continue').isEnabled())
    assert.deepEqual(await slot(mobile), mobileSave)
    await mobile.context().close()
  }
  const blocked = await open(phone, true, true)
  await blocked.getByRole('alert').waitFor()
  assert.match(await blocked.getByRole('alert').innerText(), /WebGL 2 is unavailable/)
  assert.equal(await canvas(blocked).isVisible(), false)
  assert.equal(await reset(blocked).isVisible(), false)
  await shot(blocked, baseline ? 'published-webgl-unavailable' : 'webgl-unavailable')
  assert.deepEqual(errors, [])
  console.log(baseline ? 'Published baseline and blocked WebGL checks passed.' : 'Camera, gameplay, resize, save, and WebGL checks passed.')
} finally {
  await browser.close()
}
