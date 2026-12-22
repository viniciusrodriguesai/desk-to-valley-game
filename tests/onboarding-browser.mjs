import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server=process.env.QA_URL?null:await preview({preview:{host:'127.0.0.1',port:0}})
const url=process.env.QA_URL||server.resolvedUrls.local[0]
const dir=process.env.QA_EVIDENCE||'evidence/fast07b'
const key='valleybound.v1'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const errors=[]

try {
  await mkdir(dir,{recursive:true})
  console.log('Chrome',browser.version())
  for(const [device,width,height,touch,choice] of [
    ['portrait',390,844,true,'Code'],['landscape',568,320,true,'Study'],['desktop',1366,768,false,'Study']
  ]){
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
    page.setDefaultTimeout(6000)
    const button=name=>page.getByRole('button',{name,exact:typeof name==='string'})
    const raw=()=>page.evaluate(k=>localStorage.getItem(k),key)
    const save=async()=>JSON.parse(await raw())
    const hit=loc=>touch?loc.tap():loc.click()
    const shot=(name,loc=page)=>loc.screenshot({path:dir+'/after-'+device+'-'+name+'.jpg',animations:'disabled',quality:85})
    const intro=page.getByRole('dialog',{name:'Start your day'})
    const start=async()=>{
      assert.equal(await raw(),null)
      await hit(button('New Game'))
      await hit(button('Start game'))
      assert.ok(await button('Play now').isVisible(),'New players need a direct Play now action')
      return await raw()
    }
    await page.goto(url)
    assert.ok(await page.locator('canvas').evaluate(c=>!!c.getContext('webgl2')))
    const initial=await start()
    let inputs=2
    async function act(name){await hit(button(name));inputs++}
    async function fits(){
      assert.equal(await intro.evaluate(dialog=>dialog.scrollHeight>dialog.clientHeight+1||
        [...dialog.querySelectorAll('button')].filter(b=>b.getClientRects().length).some(b=>{
          const {left,top,right,bottom,height}=b.getBoundingClientRect()
          return left<0||top<0||right>innerWidth+1||bottom>innerHeight+1||height<44
        })),false)
    }
    await fits()
    await shot('offer')
    await page.keyboard.press('2')
    assert.equal(await raw(),initial)
    await act('Try essentials')
    await fits()
    assert.match(await button(/^Study ·/).innerText(),/\+1 Skill/)
    assert.match(await button(/^Code ·/).innerText(),/\+3 Skill.*1 build/s)
    await shot('choice')
    const practice=button(new RegExp('^'+choice+' ·'))
    const {x,y,width:w,height:h}=await practice.boundingBox()
    if(touch) await page.touchscreen.tap(x+w/2,y+h/2)
    else await page.keyboard.press('Enter')
    inputs++
    const result=page.getByRole('status').filter({hasText:/blocks left.*Energy.*Skill/s})
    const expected=choice==='Code'?/2 blocks left.*Energy 60.*Skill 3.*1 build/s:/2 blocks left.*Energy 80.*Skill 1/s
    assert.match(await result.innerText(),expected)
    assert.equal(await raw(),initial)
    await fits()
    await shot('result')
    const play=button('Play now')
    assert.ok(await play.evaluate(b=>document.activeElement===b))
    await act('Play now')
    assert.equal(await raw(),initial)
    await shot('play')
    await shot('stats',page.locator('#stats'))
    await shot('actions',page.locator('#actions'))
    await act('Code')
    assert.equal(inputs,6)
    const live=await save()
    assert.deepEqual([live.day,live.block,live.energy,live.skill,live.progress[0]],[1,1,60,3,1])
    const liveRaw=await raw()
    await hit(button('Laptop'))
    await hit(button('Projects'))
    const projects=page.getByText('Code adds progress to your active project.',{exact:false})
    assert.ok(await projects.isVisible())
    assert.equal(await page.locator('progress').first().getAttribute('value'),'1')
    await shot('projects')
    await hit(button('Career'))
    assert.ok(await page.getByText('Choose an engineering job or startup path.',{exact:false}).isVisible())
    await shot('career')
    await hit(button('Projects'))
    assert.equal(await projects.count(),0)
    await hit(button('Close laptop'))
    assert.equal(await raw(),liveRaw)
    await page.reload()
    await hit(button('Continue'))
    assert.equal(await intro.count(),0)
    assert.equal(await raw(),liveRaw)
    if(touch&&device==='portrait'){
      await page.setViewportSize({width:568,height:320})
      await shot('resize')
      await page.setViewportSize({width,height})
    }

    await page.evaluate(k=>localStorage.removeItem(k),key)
    await page.reload()
    const skipped=await start()
    inputs=2
    await act('Play now')
    assert.equal(await raw(),skipped)
    await act('Study')
    assert.equal(inputs,4)
    assert.equal((await save()).energy,80)

    await page.evaluate(k=>localStorage.removeItem(k),key)
    await page.reload()
    const exited=await start()
    await hit(button('Try essentials'))
    if(touch) await hit(button('Exit practice'))
    else await page.keyboard.press('Escape')
    assert.equal(await intro.count(),0)
    assert.equal(await raw(),exited)

    await page.evaluate(k=>localStorage.removeItem(k),key)
    await page.reload()
    const rapid=await start()
    await hit(button('Try essentials'))
    const code=button(/^Code ·/)
    const box=await code.boundingBox()
    if(touch){
      const tap=()=>page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
      await tap()
      await tap()
    }else await code.dblclick()
    assert.match(await result.innerText(),/2 blocks left.*Energy 60.*Skill 3.*1 build/s)
    assert.equal(await raw(),rapid)
    await page.close()
    console.log(device,'6 inputs via essentials, 4 via Play now. Focus, exit, rapid input, contextual views and exact save isolation passed.')
  }
  assert.deepEqual(errors,[])
  console.log('No game console or page errors')
} finally {
  await browser.close()
  if(server) await new Promise(resolve=>server.httpServer.close(resolve))
}
