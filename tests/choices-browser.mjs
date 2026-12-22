import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const dir=process.env.QA_EVIDENCE||'evidence/fast07d'
const url=process.env.QA_URL||'http://127.0.0.1:4175/'
const key='valleybound.v1'
const errors=[]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
await mkdir(dir,{recursive:true})
console.log('Chrome',browser.version())
async function setOpeningSeed(page,seed){
  await page.evaluate(value=>{
    document.querySelector('#creator').addEventListener('submit',()=>{
      const random=Math.random
      Math.random=()=>{Math.random=random;return value/4294967296}
    },{once:true,capture:true})
  },seed)
}
try{
  for(const [name,width,height,touch] of [
    ['desktop',1366,768,false],['portrait',390,844,true],['landscape',568,320,true]
  ]){
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
    page.setDefaultTimeout(6500)
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',message=>{if(message.type()==='error') errors.push(message.text())})
    const hit=selector=>touch?page.locator(selector).tap():page.locator(selector).click()
    const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
    const shot=(suffix,locator=page)=>locator.screenshot({path:`${dir}/${name}-${suffix}.png`,animations:'disabled'})
    await page.goto(url)
    assert.ok(await page.locator('canvas').evaluate(c=>!!c.getContext('webgl2')))
    await hit('#new')
    if(touch) await page.selectOption('[name=path]','university')
    if(name==='portrait') await hit('[name=income][value=low]')
    if(name==='landscape') await hit('[name=income][value=high]')
    await setOpeningSeed(page,0)
    await hit('button[type=submit]')
    await hit('#playNow')
    await shot('room')
    await shot('hud',page.locator('#stats'))
    await hit('#openLaptop')
    await hit('[data-page=alternatives]')
    await shot('alternatives')
    const learn=page.locator('[data-move=applied]')
    if(touch) await learn.tap()
    else{
      await learn.focus()
      await page.keyboard.press('Enter')
    }
    assert.deepEqual([...(await save()).progress,(await save()).skill,(await save()).english],[0,0,0,2,1])
    await page.keyboard.press('2')
    assert.equal((await save()).skill,2,'room shortcut must be gated while the laptop is open')
    await hit('#dismiss')
    await hit('[data-action=rest]')
    assert.equal((await save()).day,2)
    assert.ok(await page.locator('#overnight').isVisible())
    assert.ok(await page.locator('#openLaptop.unread').isVisible())
    assert.equal(await page.locator('#laptop').isVisible(),false)
    await hit('#openLaptop')
    await hit('#laptop nav [data-page=inbox]')
    const id=touch?'campusClinic':'codeCircle'
    const firstResponse=page.locator(`[data-opportunity="${id}"][data-response="0"]`)
    assert.ok(await firstResponse.isVisible())
    assert.ok(await page.locator('#screen').evaluate(el=>el.scrollWidth<=el.clientWidth))
    await shot('opportunity')
    if(name==='landscape'){
      await firstResponse.scrollIntoViewIfNeeded()
      await shot('responses')
    }
    if(name==='portrait'){
      await page.setViewportSize({width:568,height:320})
      assert.ok(await page.locator('canvas').evaluate(c=>!!c.getContext('webgl2')))
      assert.ok(await page.locator('[data-opportunity]').first().isVisible())
      await page.setViewportSize({width,height})
    }
    const index=name==='desktop'?2:name==='portrait'?1:0
    const before=await save()
    await hit(`[data-opportunity="${id}"][data-response="${index}"]`)
    const result=await save()
    assert.equal(result.opportunityHistory.answers[id],index)
    assert.equal(result.money,before.money-(index===0?16:0))
    assert.equal(result.block,before.block+(index===2?0:1))
    assert.ok(await page.locator('#screen .notice').isVisible())
    if(name==='portrait') await shot('receipt')
    await page.reload()
    await hit('#continue')
    assert.deepEqual(await save(),result)
    assert.equal(await page.locator('#openLaptop.unread').count(),0)
    assert.equal(await page.locator('#laptop').isVisible(),false)
    if(name==='desktop'){
      await hit('#openLaptop')
      await hit('#screen [data-move=code]')
      await hit('#screen [data-move=code]')
      await hit('[data-choice="0"]')
      await hit('[data-choice="1"]')
      await hit('#laptop nav [data-page=projects]')
      await shot('projects')
      const beforePair=await save()
      await hit('#screen [data-move=pair]')
      const paired=await save()
      assert.deepEqual([paired.progress[0],paired.money,paired.skill],[4,beforePair.money-10,beforePair.skill+1])
    }
    console.log(name,width,height,{touch,opportunity:id,response:index,day:result.day,credits:result.money,skill:result.skill})
    await page.close()
  }
  const page=await browser.newPage()
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error') errors.push(message.text())})
  const hit=selector=>page.locator(selector).click()
  await page.goto(url)
  await hit('#new')
  await setOpeningSeed(page,2026)
  await hit('#creator [type=submit]')
  await hit('#playNow')
  await hit('[data-action=rest]')
  await page.reload()
  await hit('#continue')
  assert.equal(await page.locator('#openLaptop.unread').count(),0)
  await hit('[data-action=rest]')
  await hit('[data-choice="1"]')
  await hit('#dismiss')
  assert.equal(await page.locator('#openLaptop.unread').count(),0)
  await hit('[data-action=rest]')
  await page.locator('#openLaptop.unread').waitFor()
  await hit('#openLaptop')
  await hit('#laptop nav [data-page=inbox]')
  await page.locator('[data-opportunity="codeCircle"][data-response="0"]').waitFor()
  assert.equal(await page.locator('#day').innerText(),'4')
  console.log('Seed 2026 delayed the code circle until day 4 across reload')
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
