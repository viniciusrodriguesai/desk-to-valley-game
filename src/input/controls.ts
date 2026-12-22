import type { Action } from '../simulation/game.ts'
import { buttons, el, hint } from '../ui/hud'
import { form } from '../ui/creator'

const shortcuts:Record<string,Action> = { '1':'study', '2':'code', '3':'rest' }

export function bind(canvas:HTMLCanvasElement, pick:(e:MouseEvent)=>Action|undefined, commands:{
  laptop:()=>void, menu:()=>void, resume:()=>void, create:(random:boolean)=>void, preview:()=>void,
  submit:(confirmed?:boolean)=>void, perform:(action:Action)=>void, quality:(low:boolean)=>void,
  guide:(from:HTMLElement)=>void, orbit:(delta:number|null)=>void
}) {
  const modalOpen = ()=>!!document.querySelector('dialog[open]')
  const playing = ()=>!el('hud').hidden && !modalOpen()
  const cameraControls=el('roomCamera')
  const canOrbit=()=>!cameraControls.hidden && !modalOpen()
  for(const button of cameraControls.querySelectorAll('button')){
    button.onclick=()=>{if(canOrbit()) commands.orbit(button.dataset.angle ? Number(button.dataset.angle) : null)}
  }
  const settings=el('options') as HTMLDialogElement
  const confirm=el('confirm') as HTMLDialogElement
  el('openLaptop').onclick=commands.laptop
  el('tutorial').onclick=()=>commands.guide(el('tutorial'))
  el('guide').onpointerdown=e=>{
    if(!(e.target as Element).closest('button')) e.preventDefault()
  }
  el('essentials').onkeydown=e=>{
    if(e.repeat && (e.key==='Enter'||e.key===' ')) e.preventDefault()
  }
  el('guide').onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey) return
    if(e.repeat && ['Enter',' '].includes(e.key)) e.preventDefault()
    const action=e.key.toLowerCase()==='l'?'laptop':shortcuts[e.key]
    if(action&&!e.repeat&&!el('practice').hidden)
      el('practice').querySelector<HTMLButtonElement>(`[data-try="${action}"]`)?.click()
  }
  el('settings').onclick=()=>settings.showModal()
  const feedbackDialog=el('feedbackDialog') as HTMLDialogElement
  const url=import.meta.env.FEEDBACK_URL
  if(url){
    const link=feedbackDialog.querySelector('a')!
    link.href=url
    link.hidden=false
    feedbackDialog.querySelector('button:disabled')!.remove()
    el('feedbackStatus').textContent='Opens Google Forms in a new tab. Your game stays paused.'
  }
  el('feedback').onclick=()=>{
    el('feedback').focus({preventScroll:true})
    feedbackDialog.showModal()
  }
  settings.querySelector('select')!.onchange=e=>commands.quality((e.target as HTMLSelectElement).value==='low')
  el('pause').onclick=el('back').onclick=commands.menu
  el('new').onclick=()=>commands.create(false)
  el('continue').onclick=commands.resume
  el('random').onclick=()=>commands.create(true)
  form.onchange=commands.preview
  form.onsubmit=e=>{
    e.preventDefault()
    if(!confirm.open) commands.submit()
  }
  confirm.onclose=()=>{
    if(confirm.returnValue==='replace' && !form.hidden && !canvas.hidden) commands.submit(true)
    confirm.returnValue=''
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector('dialog[open]')) return
    if(e.key==='Escape' && (playing() || !form.hidden)) commands.menu()
    else if(playing() && e.key.toLowerCase()==='l') commands.laptop()
    else if(playing() && shortcuts[e.key]) commands.perform(shortcuts[e.key])
    else if(!el('menu').hidden && e.key==='Enter' && !(e.target instanceof HTMLButtonElement)){
      e.preventDefault()
      el('menu').querySelector<HTMLButtonElement>('.primary')!.click()
    }
  })
  for (const b of buttons) {
    const action=b.dataset.action as Action
    b.onclick=()=>{if(playing()) commands.perform(action)}
    b.onpointerenter=b.onfocus=()=>hint(action)
    b.onpointerleave=b.onblur=()=>hint()
  }
  let press:{id:number,x:number,y:number,dragged:boolean}|undefined
  let suppressClick=false
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || !canOrbit()) return
    suppressClick=false
    press={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:false}
    canvas.setPointerCapture(e.pointerId)
  }
  function release(e:PointerEvent){
    if(press?.id!==e.pointerId) return
    press=undefined
    canvas.classList.remove('orbiting')
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release
  canvas.onclick=e=>{
    if(suppressClick || !playing()) return
    const action=pick(e)
    if(action) commands.perform(action)
  }
  canvas.onpointermove=e=>{
    if(press?.id===e.pointerId){
      if(!canOrbit()){
        suppressClick=true
        release(e)
        return
      }
      const dx=e.clientX-press.x
      if(press.dragged || Math.hypot(dx,e.clientY-press.y)>=7){
        press.dragged=true
        press.x=e.clientX
        suppressClick=true
        canvas.classList.add('orbiting')
        hint()
        commands.orbit(-dx*.2)
        return
      }
    }
    if(!playing()) return
    const action=pick(e)
    canvas.style.cursor=action?'pointer':''
    hint(action)
  }
  canvas.onpointerleave=()=>hint()
}
