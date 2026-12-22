import './ui/game.css'
import { isNight, defaults, type Action } from './simulation/game.ts'
import { begin, readLife, step, pending, finished, reason, type Life, type Overnight } from './simulation/life.ts'
import { laptop } from './ui/laptop'
import { tutorial } from './ui/tutorial'
import { essentials } from './ui/essentials'
import { createView } from './render/app/view'
import { bind } from './input/controls'
import { show, el, feedback, update, newDay } from './ui/hud'
import { drawSky } from './ui/sky'
import { webglNotice } from './diagnostics/notice'

import { draft, populate, preview, form, bayHome } from './ui/creator'

const key='valleybound.v1'
function start() {
  drawSky()
  const canvas=document.querySelector('canvas')!
  const view=createView(canvas,webglNotice)
  if (!view) return webglNotice()
  let raw:string|null=null
  let storage=true
  try { raw=localStorage.getItem(key) }
  catch { storage=false }
  let state=readLife(raw)
  const resumeButton=el('continue') as HTMLButtonElement
  function menu(){
    const fromCreator=!form.hidden
    show('menu')
    canvas.style.cursor='default'
    resumeButton.disabled=!state
    resumeButton.classList.toggle('primary',!!state)
    el('new').classList.toggle('primary',!state)
    el('slot').textContent=!storage ? 'Progress lasts this session.' :
      state ? `${state.character.name} · Day ${state.day}` : raw!==null ? 'Save unreadable. New Game requires confirmation.' : ''
    view!.draw('menu',state?.character.income ?? defaults.income,'idle',state?.look)
    if(fromCreator) el('new').focus()
    else if(state) resumeButton.focus({preventScroll:true})
  }
  function render(){
    if(!state) return
    update(state)
    const arriving=!!state.career.win&&finished(state)
    el('hud').hidden=arriving
    view!.draw(arriving?'bay':'hud',state.character.income,state.pose,state.look,isNight(state))
  }
  function save(){
    raw=JSON.stringify(state)
    if(storage) try { localStorage.setItem(key,raw) }
    catch { storage=false }
    if(!storage) feedback('Could not save. Progress lasts this session.')
  }
  function commit(next:Life){
    newDay()
    state=next
    render()
    feedback(next.journal.at(-1)?.split(' · ').slice(1,4).join(' · ')??'')
    save()
  }
  const open=laptop(commit,()=>create(false))
  const guide=tutorial()
  const introduce=essentials()
  function resume(){
    if(!state) return
    show('hud')
    render()
    feedback(state.career.win?'Keep building in the Bay Area':'Open Laptop → Career for your next step')
    if(pending(state)||finished(state)) open(state)
  }
  function perform(action:Action){
    if(!state) return
    if(pending(state)||finished(state)) return open(state)
    const nights:Overnight[]=[]
    const next=step(state,action,nights)
    if(next===state) return feedback(reason(state,action))
    commit(next)
    if(pending(next)||finished(next)) open(next,nights)
    else if(nights.length) newDay(nights[0])
  }
  function refresh(){
    const {income,look}=preview()
    view!.draw('creator',income,'idle',look)
  }
  function create(random:boolean){
    show('creator')
    populate(random)
    refresh()
    if(!random) form.querySelector('input')!.select()
  }
  bind(canvas,view.pick,{
    menu,resume,perform,quality:view.quality,preview:refresh,create,guide,
    laptop:()=>{if(state) open(state)},
    submit(confirmed=false){
      const next=draft()
      if(!next) return
      if(!confirmed && (raw!==null || state)){
        ;(el('confirm') as HTMLDialogElement).showModal()
        return
      }
      state=begin(next,Math.floor(Math.random()*4294967296),bayHome())
      resume()
      save()
      introduce()
    }
  })
  menu()
}
start()
