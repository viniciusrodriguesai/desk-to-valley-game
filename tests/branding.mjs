import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'

// FAST 04, seed 27, just after the second pitch. Never use a player's slot.
const raw=readFileSync(new URL('./fast04-save.json',import.meta.url),'utf8')
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try {
  const p=await browser.newPage({reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(['warning','error'].includes(m.type())) errors.push(m.text())})
  await p.goto(process.env.QA_URL||'http://127.0.0.1:4175/')
  await p.evaluate(data=>localStorage.setItem('valleybound.v1',data),raw)
  await p.reload()
  for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
    await p.setViewportSize({width,height})
    const box=await p.locator('h1').boundingBox()
    console.log(width,height,box)
    assert.ok(box.x>=0 && box.x+box.width<=width && box.y>=0 && box.y+box.height<=height)
  }
  await p.click('#continue')
  assert.equal(await p.innerText('#day'),'26')
  await p.click('#openLaptop')
  await p.click('nav [data-page=journal]')
  const journal=await p.innerText('#screen ol')
  assert.equal(await p.evaluate(()=>localStorage.getItem('valleybound.v1')),raw)
  console.log(await p.title(),await p.textContent('h1'),journal.split('\n')[0])
  assert.match(journal,/Copper Skylark Foundry .*Offer!/)
  assert.match(journal,/Copper Skylark Foundry .*Declined/)
  assert.doesNotMatch(journal,/Novalume/)
  // Simulate earlier employer and project receipts without altering the original fixture.
  const legacy=JSON.parse(raw)
  legacy.journal.splice(-3,3,'Day 24 · Fernbyte · Offer!','Day 25 · Copperkite · Declined','Day 26 · Move for Copperkite')
  legacy.journal.splice(-7,4,'Day 20 · Pocket Pantry prototype','Day 21 · Night Bus released',
    'Day 22 · Open Bench prototype','Day 23 · Tideweft · Offer!')
  const saved=JSON.stringify(legacy)
  await p.evaluate(data=>localStorage.setItem('valleybound.v1',data),saved)
  await p.reload()
  await p.click('#continue')
  await p.click('#openLaptop')
  await p.click('nav [data-page=journal]')
  const entries=await p.innerText('#screen ol')
  assert.match(entries,/AlderPivot · Offer!/)
  assert.match(entries,/LarkSpline · Declined/)
  assert.match(entries,/Move for LarkSpline/)
  assert.match(entries,/BrackenSpoke · Offer!/)
  assert.match(entries,/LadleWisp prototype/)
  assert.match(entries,/DuskHitch released/)
  assert.match(entries,/MendPerch prototype/)
  assert.equal(await p.evaluate(()=>localStorage.getItem('valleybound.v1')),saved)
  await p.click('#dismiss')
  await p.keyboard.press('Escape')
  assert.equal(await p.title(),'Desk to Valley — Alpha 0.1.1')
  assert.ok(await p.getByRole('main',{name:'Desk to Valley',exact:true}).isVisible())
  assert.equal(await p.innerText('h1'),'Desk to Valley')
  assert.match(await p.locator('meta[name=description]').getAttribute('content'),/Desk to Valley/)
  assert.deepEqual(errors,[])
  console.log('Old slot unchanged, current journal labels, title and metadata verified')
} finally {
  await browser.close()
}
