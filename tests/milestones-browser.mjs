import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {createGame, defaults} from '../src/simulation/game.ts'
import {begin} from '../src/simulation/life.ts'

const dir=process.env.QA_EVIDENCE||'evidence/fast07e'
const url=process.env.QA_URL||'http://127.0.0.1:4175/'
const key='valleybound.v1'
const errors=[]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
await mkdir(dir,{recursive:true})
console.log('Chrome',browser.version())
try {
  for(const [label,width,height,touch,income] of [
    ['desktop',1366,768,false,'middle'],['portrait',390,844,true,'low']
  ]){
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    page.setDefaultTimeout(6000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
    const click=selector=>touch?page.locator(selector).tap():page.locator(selector).click()
    const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
    const shot=(name,target=page)=>target.screenshot({path:dir+'/'+label+'-'+name+'.png'})
    const initial={...begin(createGame({...defaults,income}),27),day:8,elapsed:7,block:1,
      flags:{peer:1,feedback:1},progress:[5,0,0],skill:15,trust:2}
    await page.goto(url)
    await page.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[key,initial])
    await page.reload()
    await click('#continue')
    assert.ok(await page.locator('canvas').evaluate(c=>!!c.getContext('webgl2')))
    if(touch) await click('[data-action=code]')
    else await page.keyboard.press('2')
    await page.locator('#milestoneToast').getByText('First portfolio release',{exact:false}).waitFor()
    assert.ok((await save()).milestones.includes('trustedPeer'))
    assert.equal(await page.locator('#milestoneToast .milestone-note').count(),1)
    if(touch) assert.ok(await page.locator('#overnight').isVisible())
    await shot('milestone-room')
    await shot('hud',page.locator('#stats'))
    if(!touch) await page.keyboard.press('l')
    else await click('#openLaptop')
    await click('#laptop nav [data-page=career]')
    await click('[data-page=journey]')
    await page.getByRole('heading',{name:'Your journey',exact:true}).waitFor()
    assert.ok(await page.locator('#screen').getByText('First portfolio release',{exact:true}).isVisible())
    assert.ok(await page.locator('#screen').getByText('Reach 65 programming',{exact:false}).isVisible())
    assert.ok(await page.locator('#screen').getByText('Choose a problem',{exact:false}).isVisible())
    await shot('journey')
    if(!touch){
      await page.locator('.journey-earned li').last().scrollIntoViewIfNeeded()
      await shot('milestone-history')
    }
    if(touch){
      await page.setViewportSize({width:568,height:320})
      assert.ok(await page.locator('#screen').evaluate(el=>el.scrollWidth<=el.clientWidth))
      await shot('journey-landscape')
      await page.setViewportSize({width,height})
    }
    await click('[data-invitation=warmIntro]')
    await page.locator('[data-opportunity=warmIntro][data-response="0"]').waitFor()
    assert.match(await page.locator('[data-opportunity=warmIntro][data-response="0"]').textContent(),/\+6 reputation/)
    await click('[data-opportunity=warmIntro][data-response="0"]')
    await page.locator('#screen .milestone-note').getByText('Portfolio in front of a team',{exact:false}).waitFor()
    const recorded=await save()
    assert.equal(recorded.reputation,9)
    assert.equal(recorded.opportunityHistory.answers.warmIntro,0)
    await shot('reward')
    await page.keyboard.press('2')
    assert.deepEqual(await save(),recorded)
    await click('#laptop nav [data-page=career]')
    await click('[data-page=journey]')
    assert.equal(await page.locator('[data-invitation=warmIntro]').count(),0)
    await page.reload()
    await click('#continue')
    assert.equal(await page.locator('#milestoneToast .milestone-note').count(),0)
    assert.deepEqual(await save(),recorded)
    if(touch){
      const {milestones,...historical}={...initial,block:0,skill:30,english:8,communication:8,progress:[0,0,0],
        career:{...initial.career,problem:'stock',mvp:true}}
      await page.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[key,historical])
      await page.reload()
      await click('#continue')
      assert.equal(await page.locator('#milestoneToast .milestone-note').count(),0)
      await click('#openLaptop')
      await click('#laptop nav [data-page=career]')
      await click('[data-page=journey]')
      assert.ok(await page.getByText('Working MVP',{exact:true}).isVisible())
      assert.ok(await page.getByText(/Run a live trial .*Pay for a pilot/).isVisible())
      await shot('founder-journey')
      await click('[data-invitation=demoNight]')
      await click('[data-opportunity=demoNight][data-response="0"]')
      await page.locator('#screen .milestone-note').getByText('MVP in front of an audience').waitFor()
      const demo=await save()
      assert.equal(demo.reputation,7)
      assert.equal(demo.career.proof,null)
      assert.ok(demo.milestones.includes('demo'))
      await shot('founder-reward')
      console.log('portrait historical founder journey and demo reward passed')
    }
    await page.close()
    console.log(label,'WebGL, grouped milestones, route guidance, referral shortcut and reward, reload, input gate passed')
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
