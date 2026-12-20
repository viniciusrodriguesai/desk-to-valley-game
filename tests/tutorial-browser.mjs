import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

import { actions as objectives, costs as moves, lessons } from './tutorial-lessons.mjs'

const url=process.env.QA_URL || 'http://127.0.0.1:4175/'
const dir='evidence/fast04d.7'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const errors=[]
const key='valleybound.v1'
const desktop={width:1366,height:768}, mobile={width:390,height:844}
async function check(touch){
  const viewport=touch?mobile:desktop, device=touch?'mobile':'desktop'
  const p=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{
    if(m.type()==='error') errors.push(m.text())
    if(m.type()==='warning') console.warn(m.text())
  })
  p.setDefaultTimeout(10000)
  const shot=name=>p.screenshot({path:dir+'/'+name+'-'+device+'.png',animations:'disabled'})
  const raw=()=>p.evaluate(k=>localStorage.getItem(k),key)
  const press=k=>p.keyboard.press(k)
  const button=name=>p.getByRole('button',{name,exact:true})
  const click=name=>touch?button(name).tap():button(name).click()
  const focused=el=>el.evaluate(b=>b===document.activeElement)
  const guide=p.locator('#guide')
  const guided=name=>guide.getByRole('button',{name,exact:true})
  const choose=name=>touch?guided(name).tap():guided(name).click()
  const stage=async n=>{
    const indicator=guide.locator('#stage')
    assert.match(await indicator.innerText(),new RegExp('^Practice · '+n+'\\s*/\\s*'+objectives.length+'$'))
    assert.ok(await indicator.evaluate(el=>el.tabIndex<0&&!el.closest('button, a, [role=button]')))
    assert.equal(await guide.getByRole('button',{name:/^(Step |Resume|Back$|Next$|\d+$)/}).count(),0)
  }
  const values=async()=>(await guide.locator('#sample').innerText()).match(/\d+/g).map(Number)
  async function fits(locator){
    for(const item of await locator.all()){
      assert.ok(await item.evaluate(el=>{
        const b=el.getBoundingClientRect()
        return b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight+1&&
          el.scrollWidth<=el.clientWidth+1
      }), 'Clipped '+await item.innerText())
    }
  }
  await p.goto(url)
  assert.equal(await p.title(),'Desk to Valley — Alpha 0.1')
  assert.ok(await p.evaluate(()=>!!document.querySelector('canvas').getContext('webgl2')))
  await click('New Game')
  await click('Start game')
  assert.ok(await button('Start tutorial').isVisible(),'New players must be offered practice before spending actions')
  const dayOne=await raw()
  const stats=s=>[s.day,s.block,s.energy,s.skill,s.money,s.progress[0]]
  assert.deepEqual(stats(JSON.parse(dayOne)),[1,0,100,0,350,0])
  assert.ok(await focused(button('Start tutorial')))
  await fits(guide.locator('button:visible'))
  await shot('offer')
  for(const k of ['1','2','3','l']) await press(k)
  assert.equal(await raw(),dayOne)
  assert.ok(await button('Start tutorial').isVisible())
  if(touch) await click('Start tutorial')
  else await press('Enter')
  const checkpoints=[[1,3,100,0,350],[1,2,80,1,350],[1,1,40,4,350],[2,3,100,4,338],[2,2,85,4,338]]
  const primary=guide.locator('#guideAction')
  const resume='Return to current lesson'
  const caption=label=>label==='Journal'?'Finish tutorial':moves.includes(label)?'Practice '+label:'Continue'
  let position
  async function checkProgress(index,selected=objectives[index]){
    const target=objectives[index]
    await stage(index+1)
    const available=await guide.locator('button[aria-pressed]:enabled').evaluateAll(items=>
      items.map(b=>b.getAttribute('aria-label')||b.textContent))
    assert.deepEqual(available.sort(),objectives.slice(0,index+1).sort(),'Unlocked during '+selected)
    const spent=objectives.slice(0,index).filter(name=>moves.includes(name)).length
    assert.deepEqual(await values(),checkpoints[spent])
    assert.equal(await raw(),dayOne)
    const expected=selected===target?caption(target):resume
    assert.ok(await guided(expected).isVisible(),selected+' needs '+expected)
    assert.equal(await primary.innerText(),expected)
    const rect=await primary.evaluate(b=>[b.offsetLeft,b.offsetTop+b.offsetParent.offsetTop,b.offsetWidth,b.offsetHeight])
    position??=rect
    assert.deepEqual(rect,position,selected+' button moved')
    assert.equal(await guide.locator('#lesson').innerText(),selected)
    assert.equal(await guided(selected).getAttribute('aria-pressed'),'true')
    assert.match(await guide.locator('#instruction').innerText(),lessons[selected],selected)
    assert.equal(await guide.locator('[aria-current=step]').evaluate(b=>b.getAttribute('aria-label')||b.textContent),target)
  }
  async function perform(label,keyboard=false){
    if(keyboard){
      assert.ok(await focused(guided(caption(label))),label)
      await press(moves.includes(label)?'Space':'Enter')
    }else await choose(caption(label))
  }
  async function layout(name){
    await fits(guide.locator('button:visible, #sample:visible, #instruction'))
    assert.ok(await guide.evaluate(d=>d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth+1),name)
    await shot(name)
  }
  for(const k of ['1','2','3','l','ArrowLeft','ArrowRight']) await press(k)
  if(!touch){
    const burst=()=>primary.evaluate(async button=>{
      await new Promise(requestAnimationFrame)
      for(let n=0;n<20;n++) button.click()
    })
    await burst()
    await checkProgress(1)
    await click('Restart tutorial')
    for(const label of objectives.slice(0,6)) await perform(label)
    await burst()
    await checkProgress(7)
    const {x,y,width,height}=await primary.boundingBox()
    await p.mouse.move(x+width/2,y+height/2)
    await p.mouse.down()
    await press('1')
    await p.mouse.up()
    await checkProgress(7,'Study')
    await choose(resume)
    await checkProgress(7)
    console.log('20-click bursts on Continue and Practice Study, interrupted press and return passed')
    await click('Restart tutorial')
    // Playwright's ordinary click() always sends count 1, unlike a stationary mouse.
    await p.mouse.move(x+width/2,y+height/2)
    for(let clickCount=1;clickCount<=20;clickCount++){
      await p.evaluate(()=>new Promise(requestAnimationFrame))
      await p.mouse.down({clickCount})
      await p.mouse.up({clickCount})
      await checkProgress(clickCount)
    }
    console.log('20 successive mouse counts advanced 20 displayed lessons')
    await click('Restart tutorial')
  }
  for(const [i,label] of objectives.entries()){
    await checkProgress(i)
    if(i){
      await choose('Day')
      await checkProgress(i,'Day')
      await choose(resume)
      await checkProgress(i)
    }
    await perform(label)
  }
  await click('Cancel')
  await checkProgress(objectives.length-1)
  console.log(device,'single activations with review and return at every later lesson passed')
  await click('Restart tutorial')
  await layout('hud-lesson')
  for(const [i,label] of objectives.entries()){
    await checkProgress(i)
    assert.ok(await guided(label).isVisible(),label)
    await choose(label)
    await checkProgress(i)
    if(label==='Study'){
      for(const k of ['2','3','l']) await press(k)
      await checkProgress(i)
      assert.ok(await guided('Today').isHidden())
      await layout('study')
    }
    if(label==='Code'){
      if(touch) await choose('Study')
      else await press('1')
      await checkProgress(i,'Study')
      await press('Escape')
      assert.ok(await focused(button('Cancel')))
      await press('2')
      await press('Escape')
      assert.ok(await focused(guided('Study')))
      if(!touch){
        await press('Tab')
        assert.ok(await focused(guided('Code')))
        await press('Tab')
        assert.ok(await focused(guided(resume)))
        await p.keyboard.down('Enter')
        await p.keyboard.down('Enter')
        await p.keyboard.up('Enter')
      }else await choose(resume)
      await checkProgress(i)
    }
    if(label==='Network'||label==='Routine'||label==='Pitch your startup'){
      await choose('Energy')
      await checkProgress(i,'Energy')
      if(label==='Network') await layout('review')
      await choose(resume)
      await checkProgress(i)
    }
    if(label==='Plans'||label==='Journal'){
      await choose('Today')
      await choose('Network')
      await checkProgress(i,'Network')
      await choose(label)
      await checkProgress(i)
    }
    if(['Laptop','Network','Practice English','University lab','Plans','Career','Inbox','Journal'].includes(label)) await layout(label.toLowerCase().replace(' ','-'))
    if(label==='LarkSpline'){
      await p.setViewportSize({width:568,height:320})
      await layout('small-landscape')
      await p.setViewportSize(viewport)
    }
    if(label==='Pitch your startup'){
      await choose('Today')
      await checkProgress(i,'Today')
      await choose(resume)
      await checkProgress(i)
      await choose('Today')
      await choose('Career')
      await choose('Start a company')
      await checkProgress(i,'Start a company')
      await choose(label)
      await checkProgress(i)
      await p.setViewportSize({width:844,height:390})
      await layout('landscape')
      await p.setViewportSize({width:320,height:568})
      await layout('narrow')
      await p.setViewportSize(viewport)
    }
    if(label==='Journal') break
    if(!touch&&label==='Study') await primary.dblclick()
    else await perform(label)
  }
  const end=objectives.length-1
  await checkProgress(end)
  for(const name of ['Today','Withdraw','Plans','Run plan','Projects','Switch project','Career','LarkSpline','Inbox','Journal','Day']){
    await choose(name)
    await checkProgress(end,name)
  }
  await choose(resume)
  await checkProgress(end)
  await perform('Journal')
  await click('Cancel')
  await checkProgress(end)
  await click('Restart tutorial')
  await checkProgress(0)
  assert.ok(await guided('Today').isHidden())
  for(const label of objectives.slice(0,end)) await perform(label,!touch)
  await checkProgress(end)
  await perform('Journal',!touch)
  console.log(device,objectives.length,'primary buttons, explanations, locks, reviews and practice costs passed',position)
  await p.locator('#guideConfirm').getByRole('button',{name:'Finish tutorial'}).click()
  assert.ok(await focused(p.locator('#hud')))
  assert.equal(await raw(),dayOne)
  await shot('hud')
  for(const [name,k,want] of [['Study','1',[1,1,80,1,350,0]],['Code','2',[1,2,40,4,350,1]],['Rest','3',[2,0,100,4,338,1]]]){
    if(touch) await click(name)
    else await press(k)
    assert.deepEqual(stats(JSON.parse(await raw())),want)
  }
  if(touch) await click('Laptop')
  else await press('l')
  assert.ok(await p.locator('[data-move=network]').isVisible())
  await click('Projects')
  assert.equal(await p.locator('progress').first().getAttribute('value'),'1')
  await click('Career')
  await click('Close laptop')
  await click('Pause')
  const saved=await raw()
  await fits(p.locator('#menu button, #slot'))
  await shot('pause')
  async function replay(exit){
    const before=await raw()
    await click('Tutorial')
    if(exit!=='Skip tutorial'){
      await click('Start tutorial')
      for(const name of objectives.slice(0,objectives.indexOf('Study')+1)) await perform(name)
      assert.equal(await raw(),before)
    }
    if(exit==='Escape') await press(exit)
    else await click(exit)
    await click('Cancel')
    assert.equal(await raw(),before)
    if(exit==='Escape') await press(exit)
    else await click(exit)
    await click('Leave tutorial')
    assert.ok(await focused(button('Tutorial')))
    assert.equal(await raw(),before)
  }
  for(const exit of ['Escape','Exit tutorial','Skip tutorial']) await replay(exit)
  await click('Continue')
  assert.equal(await raw(),saved)
  assert.equal(await p.innerText('#day'),'2')
  await click('Pause')
  await click('New Game')
  await p.check('[name=income][value=low]')
  await click('Start game')
  assert.equal(await raw(),saved)
  await click('Replace save')
  await button('Skip tutorial').waitFor()
  const low=await raw()
  await click('Skip tutorial')
  await shot('confirm')
  await click('Leave tutorial')
  assert.ok(await focused(p.locator('#hud')))
  assert.equal(await raw(),low)
  assert.equal(await p.innerText('#blocks'),'· 2 left')
  await click('Code')
  await click('Study')
  assert.deepEqual(stats(JSON.parse(await raw())),[2,0,100,4,68,1])
  const legacy='{"version":1, "day":4,"energy":80,"skill":8}'
  await p.evaluate(([k,s])=>localStorage.setItem(k,s),[key,legacy])
  await p.reload()
  await replay('Exit tutorial')
  await click('Continue')
  assert.equal(await raw(),legacy)
  await click('Study')
  const migrated=JSON.parse(await raw())
  assert.deepEqual([migrated.version,migrated.day,migrated.energy,migrated.skill],[3,4,60,9])
  await p.evaluate(k=>localStorage.removeItem(k),key)
  await p.reload()
  await replay('Escape')
  assert.equal(await raw(),null)
  // Start at a qualifying application, then play through the real offer and move.
  const route=touch?'founder':'employee'
  const ready=JSON.parse(await readFile(new URL('./fast04-save.json',import.meta.url),'utf8'))
  Object.assign(ready,{block:0,money:700,rng:27,skill:75,english:12,progress:[6,18,0],active:2})
  ready.career.applications={}
  await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,ready])
  await p.reload()
  await replay('Exit tutorial')
  await click('Continue')
  await click('Laptop')
  await click('Career')
  const select=async selector=>touch?p.tap(selector):p.click(selector)
  if(touch) await select('#screen [data-page=startup]')
  await select('#screen [data-page='+route+']')
  await select('[data-career='+route+'0]')
  const offer=JSON.parse(await raw()).career
  assert.equal(offer.applications[route].accepted,true)
  assert.equal(offer.win,null)
  await click('Career')
  await select(touch?'[data-career=moveFounder]':'[data-career=moveEmployee]')
  assert.equal(JSON.parse(await raw()).career.win.route,route)
  await click('See your journey')
  await shot(route)
  console.log(route,'offer, move and victory passed')
  await p.close()
  console.log(device,'direct review, ordered practice, keyboard, restart, confirmation, skip, legacy and empty slots passed')
}
try{
  console.log('Browser',browser.version())
  for(const touch of [false,true]) await check(touch)
  const fallback=await browser.newPage({viewport:desktop})
  await fallback.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.includes('webgl')?null:get.call(this,type,...args)
    }
  })
  await fallback.goto(url)
  assert.match(await fallback.getByRole('alert').innerText(),/WebGL/)
  assert.equal(await fallback.locator('button:visible').count(),0)
  await fallback.screenshot({path:dir+'/fallback.png'})
  console.log('WebGL fallback passed')
  assert.deepEqual(errors,[])
  console.log('No game console or page errors')
}finally{
  if(errors.length) console.error(errors)
  await browser.close()
}
