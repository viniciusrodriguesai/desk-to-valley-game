import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium, firefox, webkit} from 'playwright-core'

const url=process.env.QA_URL||'http://127.0.0.1:4175/'
const dir=process.env.QA_EVIDENCE||'evidence/fast07g/browser'
const engine=process.env.QA_ENGINE||'chromium'
const browser=await {chromium,firefox,webkit}[engine].launch(engine==='chromium'?{channel:process.env.BROWSER||'chrome'}:{})
const key='valleybound.v1'
const archive='valleybound.journeys.v1'
const errors=[]
await mkdir(dir,{recursive:true})

function observe(page){
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error') errors.push(message.text())})
  page.on('request',request=>assert.equal(new URL(request.url()).origin,new URL(url).origin))
}

try{
  console.log(engine,browser.version())
  const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce',hasTouch:true})
  observe(page)
  await page.goto(url)
  assert.ok(await page.locator('canvas').evaluate(canvas=>!!canvas.getContext('webgl2')))
  for(const [width,height] of [[320,568],[568,320],[390,844],[1366,768]]){
    await page.setViewportSize({width,height})
    const boxes=await page.locator('#menu button').evaluateAll(buttons=>buttons.map(b=>{
      const {left,top,right,bottom}=b.getBoundingClientRect()
      return {id:b.id,left,top,right,bottom}
    }))
    console.log(width,height,boxes)
    for(const {id,left,top,right,bottom} of boxes){
      assert.ok(left>=0&&right<=width&&top>=0&&bottom<=height,id+' leaves the viewport')
    }
  }
  // Blocked storage must still allow a local session through creation, play and pause.
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}}))
  await page.reload()
  await page.getByText('Progress lasts this session.',{exact:true}).waitFor()
  await page.keyboard.press('Enter')
  await page.locator('#creator [type=submit]').click()
  await page.getByRole('button',{name:'Play now',exact:true}).click()
  await page.keyboard.press('2')
  assert.equal(await page.locator('#skill').innerText(),'3')
  await page.keyboard.press('Escape')
  await page.locator('#openHistory').click()
  await page.getByText(/History changes could not be saved/).waitFor()
  await page.screenshot({path:dir+'/blocked-storage.png'})
  await page.keyboard.press('Escape')
  await page.locator('#continue').click()
  assert.equal(await page.locator('#skill').innerText(),'3')
  await page.close()

  const corrupt=await browser.newPage({viewport:{width:568,height:320},reducedMotion:'reduce',hasTouch:true})
  observe(corrupt)
  await corrupt.goto(url)
  await corrupt.evaluate(([save,history])=>{
    localStorage.setItem(save,'{bad save')
    localStorage.setItem(history,'{bad history')
  },[key,archive])
  await corrupt.reload()
  assert.ok(await corrupt.locator('#continue').isDisabled())
  await corrupt.getByText(/Save unreadable/).waitFor()
  await corrupt.locator('#openHistory').tap()
  await corrupt.getByText('Your Bay Area finishes will appear here.').waitFor()
  await corrupt.locator('#journeyHistory button').first().tap()
  await corrupt.locator('#new').tap()
  await corrupt.locator('#creator [type=submit]').tap()
  await corrupt.locator('#confirm [value=cancel]').tap()
  assert.equal(await corrupt.evaluate(key=>localStorage.getItem(key),key),'{bad save')
  await corrupt.locator('#creator [type=submit]').tap()
  await corrupt.locator('#confirm [value=replace]').tap()
  await corrupt.getByRole('button',{name:'Play now',exact:true}).tap()
  assert.equal(await corrupt.evaluate(key=>JSON.parse(localStorage.getItem(key)).version,key),3)
  assert.equal(await corrupt.evaluate(key=>localStorage.getItem(key),archive),'{bad history')
  await corrupt.screenshot({path:dir+'/landscape-room.png'})
  await corrupt.locator('#stats').screenshot({path:dir+'/landscape-hud.png'})
  assert.deepEqual(errors,[])
  console.log('Menu bounds, blocked and corrupt storage, keyboard, touch and same-origin requests passed')
}finally{
  await browser.close()
}
