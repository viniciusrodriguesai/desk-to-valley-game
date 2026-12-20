import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {decide,advance} from './journeys.mjs'
import {start} from './policies.mjs'

const server=process.env.QA_URL ? null : await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server?.listen()
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const dir='evidence/fast04d.1'
await mkdir(dir,{recursive:true})
const desktop={width:1366,height:768},phone={width:390,height:844}
const errors=[],warnings=[]
async function run(route,mobile,seed){
  const viewport=mobile?phone:desktop
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
  page.setDefaultTimeout(10000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error') errors.push(m.text())
    if(m.type()==='warning') warnings.push(m.text())
  })
  await page.addInitScript(()=>{
    document.addEventListener('click',()=>sessionStorage.clicks=Number(sessionStorage.clicks||0)+1,true)
  })
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('valleybound.v1')))
  const click=async selector=>{
    const button=page.locator(selector)
    await (mobile?button.tap():button.click())
  }
  const tab=name=>click('nav [data-page='+name+']')
  const shot=async name=>{
    for(const [suffix,size] of [['desktop',desktop],['mobile',phone]]){
      await page.setViewportSize(size)
      await page.waitForFunction(()=>document.querySelector('canvas').style.width===innerWidth+'px')
      const bounds=await page.evaluate(()=>{
        const el=document.querySelector('#laptop'),b=el.getBoundingClientRect(),screen=document.querySelector('#screen')
        return {width:b.width,height:b.height,overflow:screen.scrollWidth-screen.clientWidth,webgl:!!document.querySelector('canvas').getContext('webgl2')}
      })
      assert.ok(bounds.webgl&&bounds.width<=size.width&&bounds.height<=size.height&&bounds.overflow<2,JSON.stringify(bounds))
      await page.screenshot({path:dir+'/'+route+'-'+name+'-'+suffix+'.png'})
    }
    await page.setViewportSize(viewport)
  }
  await page.goto(process.env.QA_URL || server.resolvedUrls.local[0])
  const began=Date.now()
  await click('#new')
  await page.selectOption('[name=residence]','US')
  assert.ok(await page.locator('[name=bay]').isVisible(),'Explicit Bay residence selection')
  await page.selectOption('[name=residence]','BR')
  await click('[name=income][value=low]')
  // Replace only the initial seed draw, before game creation. All play uses screen inputs.
  await page.evaluate(seed=>{
    document.querySelector('#creator').addEventListener('submit',()=>{
      const random=Math.random
      Math.random=()=>{Math.random=random;return seed/4294967296}
    },{capture:true,once:true})
  },seed)
  await click('[type=submit]')
  await click('#leaveGuide')
  await click('#guideLeave')
  let s=start(seed)
  assert.deepEqual(await saved(),s)
  await click('#openLaptop')
  for(const tabName of ['journal','inbox']){
    await tab(tabName)
    assert.ok(await page.locator('#screen [data-page=career]').isVisible())
  }
  const steps=[]
  let selects=2,keys=0
  while(!s.career.win&&steps.length<100){
    const [kind,key]=decide(s,route)
    if(kind==='plan'){
      if(!await page.locator('#runPlan').isVisible()) await tab('plans')
      if(await page.inputValue('#routine')!==key){await page.selectOption('#routine',key);selects++}
      await click('#runPlan')
    }else if(kind==='choice') await click('[data-choice="'+key+'"]')
    else if(kind==='move'){
      await tab('today')
      await click('[data-move='+key+']')
    }else{
      await tab('career')
      if(['stock','mvp','partner','trial','founder0'].includes(key)) await click('#screen [data-page=startup]')
      if(key==='remote0'||key==='employee1'||key==='founder0'){
        await click('#screen [data-page='+key.slice(0,-1)+']')
        const stage=key==='employee1'?'interview':key==='founder0'?'pitch':'remote'
        if(!s.career.applications[key.slice(0,-1)]){
          await page.keyboard.press('2')
          keys++
          assert.deepEqual(await saved(),s)
          await shot(stage)
        }
      }
      await click('[data-career='+key+']')
    }
    const previous=s
    s=advance(s,[kind,key])
    assert.notEqual(previous,s)
    assert.deepEqual(await saved(),s)
    steps.push({kind,key,elapsed:s.elapsed,credits:s.money,receipt:s.journal.at(-1),screen:(await page.innerText('#screen')).slice(0,220)})
    if(key==='stock') await shot('startup')
    if(key==='trial') await shot('validation')
    if(key==='founder0'||key==='employee1'){
      const offered=s.career.applications[route].accepted
      await shot(offered?'offer':'decline')
      assert.equal(s.career.win,null)
    }
    if(key==='trial'||key==='remote0'){
      await page.reload()
      await click('#continue')
      assert.deepEqual(await saved(),s)
      if(!await page.locator('#laptop').isVisible()) await click('#openLaptop')
    }
  }
  assert.equal(s.career.win?.route,route)
  assert.ok(await page.locator('canvas[aria-label*="Bay Area"]').isVisible())
  await shot('arrival')
  await page.setViewportSize({width:844,height:390})
  await page.waitForFunction(()=>document.querySelector('canvas').style.width==='844px')
  await page.screenshot({path:dir+'/'+route+'-landscape.png'})
  await page.setViewportSize(viewport)
  await click('#story')
  assert.match(await page.innerText('#screen'),/Brazil.*low/is)
  assert.match(await page.innerText('#screen'),mobile?/Copper Skylark Foundry/:/LarkSpline/)
  await shot('victory')
  const report={route,seed,viewport,elapsed:s.elapsed,ms:Date.now()-began,
    clicks:await page.evaluate(()=>Number(sessionStorage.clicks)),selects,keys,steps}
  console.log({...report,steps:steps.length})
  await writeFile(dir+'/'+route+'.json',JSON.stringify(report,null,2))
  await page.reload()
  await click('#continue')
  assert.deepEqual(await saved(),s)
  await click('#story')
  await click('#keep')
  assert.ok((await saved()).career.win.continued)
  assert.ok(await page.locator('canvas[aria-label*="bedroom"]').isVisible())
  await page.reload()
  await click('#continue')
  assert.ok((await saved()).career.win.continued)
  assert.ok(await page.locator('#stats').isVisible())
  await page.close()
}
try{
  await run('employee',false,2026)
  await run('founder',true,27)
  assert.deepEqual(errors,[])
  console.log('Career checks passed')
}finally{
  console.log({errors,warnings:[...new Set(warnings)]})
  await browser.close()
  await server?.close()
}
