import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'vite'

const server=process.env.QA_URL?null:await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server?.listen()
const url=process.env.QA_URL||server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const errors=[]
const dir=process.env.QA_EVIDENCE||'evidence/fast07a'
await mkdir(dir,{recursive:true})
try {
  console.log(browser.version(),url)
  for(const income of ['middle','low','high']){
    const touch=income==='low'
    const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},
      isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
    const hit=l=>touch?l.tap():l.click()
    const click=name=>hit(p.getByRole('button',{name,exact:true}))
    const shot=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:86})
    const toast=p.locator('#overnight')
    await p.goto(url)
    await click('New Game')
    await p.locator('[name=income][value='+income+']').check()
    await click('Start game')
    await click('Play now')
    assert.ok(await p.locator('canvas').first().evaluate(c=>!!c.getContext('webgl2')))
    await click('Study')
    if(!touch) await click('Study')
    assert.equal(await toast.isVisible(),false)
    assert.match(await p.innerText('#blocks'),/last block/i)
    await click('Study')
    assert.ok(await toast.isVisible(),'Last Study needs a visible new-day summary')
    const text=await toast.innerText()
    console.log(income,text)
    assert.match(text,/Day 1 → 2/)
    assert.match(text,touch?/2 blocks restored/:/3 blocks restored/)
    assert.match(text,touch?/\+40 energy/:/\+60 energy/)
    assert.match(text,/100/)
    assert.match(text,/Living −12¢/)
    assert.equal(await toast.evaluate(e=>getComputedStyle(e).pointerEvents),'none')
    await shot(income)
    await toast.screenshot({path:dir+'/'+income+'-hud.png'})
    if(touch){
      await p.setViewportSize({width:844,height:390})
      await shot('landscape')
    }
    if(income==='high'){
      await toast.waitFor({state:'hidden',timeout:9000})
      await click('Laptop')
      await click('Plans')
      await p.selectOption('#routine','shifts')
      assert.equal(await p.locator('#screen .overnight').count(),0)
      await click('Run plan')
      assert.match(await p.locator('#screen').innerText(),/\+64¢/)
      await shot('plan')
      await p.locator('[data-choice="1"]').click()
      await click('Plans')
      await click('Run plan')
      const rows=await p.locator('#screen .overnight').allInnerTexts()
      assert.equal(rows.length,7)
      assert.match(rows[0],/Day 9 → 10/)
      assert.match(rows.join(' '),/Support \+300¢/)
      console.log('Seven nights including weekly support',rows.find(row=>row.includes('Support')))
    }else{
      await hit(p.locator('[data-action=study]'))
      assert.equal(await p.innerText('#energy'),'80')
      assert.equal(await toast.isVisible(),false)
      await click('Rest')
      assert.match(await p.locator('#screen').innerText(),/Day 2 → 3.*\+20 energy/s)
      await shot('inbox-'+income)
      if(touch){
        await p.setViewportSize({width:390,height:844})
        await p.locator('[data-choice="1"]').tap()
        await p.evaluate(()=>{
          const key='valleybound.v1',s=JSON.parse(localStorage.getItem(key))
          localStorage.setItem(key,JSON.stringify({...s,money:5,energy:20}))
        })
        await p.reload()
        await click('Continue')
        await click('Rest')
        assert.match(await toast.innerText(),/\+80 energy · Chores −15 → 85\s+Living −5¢/)
        await shot('chores')
      }
    }
    await p.close()
  }
  assert.deepEqual(errors,[])
  console.log('Day notifications passed, no page or console errors')
} finally {await browser.close();await server?.close()}
