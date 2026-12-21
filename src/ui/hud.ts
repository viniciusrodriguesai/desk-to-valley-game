import { blocks, pending, finished, previewMove, reason, type Life, type Overnight } from '../simulation/life.ts'
import { activities, type Action } from '../simulation/game.ts'

export const el = (id:string)=>document.getElementById(id)!
export const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-action]')]
export function show(screen:'menu'|'creator'|'hud') {
  newDay()
  for(const id of ['menu','creator','hud']) el(id).hidden=id!==screen
}
let current:Life
export function update(state:Life) {
  current=state
  const left=blocks(state)-state.block
  el('blocks').textContent=left===1?'· Last block':`· ${left} left`
  el('blocks').title='Time blocks remaining today'
  el('openLaptop').classList.toggle('unread',!!pending(state)||finished(state))
  el('money').textContent=String(state.money)
  for(const button of buttons){
    const a=button.dataset.action as Action
    let caption=button.querySelector('small')
    if(!caption) caption=button.appendChild(document.createElement('small'))
    caption.textContent=a==='rest'?'End day':'−'+activities[a].cost+' energy'
    button.title=reason(state,a)||previewMove(state,a)+(left===1&&a!=='rest'?' · Ends day':'')
    button.setAttribute('aria-description',button.title)
  }
  for (const key of ['day','energy','skill'] as const) el(key).textContent=String(state[key])
}
export function overnightSummary(n:Overnight){
  const money=[n.credits && ('Actions '+(n.credits>0?'+':'−')+Math.abs(n.credits)+'¢'),
    n.support && 'Support +'+n.support+'¢','Living −'+n.bill+'¢'].filter(Boolean)
  return `<div class="overnight"><strong>Day ${n.from} → ${n.to}</strong> · ${n.blocks} blocks restored<br>
    Overnight <b class="mint">+${n.recovered} energy</b>${n.chores?' · Chores −'+n.chores:''} → ${n.energy}<br>${money.join(' · ')}</div>`
}
let morningTimer:number
export function newDay(night?:Overnight){
  clearTimeout(morningTimer)
  el('overnight').innerHTML=night?overnightSummary(night):''
  if(night) morningTimer=window.setTimeout(()=>newDay(),6000)
}
let message = ''
let timeout:number
export function hint(action?:Action) {
  for (const b of buttons) b.classList.toggle('hover',b.dataset.action===action)
  if (!action) el('hint').textContent=message
  else if(current){
    const name={code:'Code',study:'Study',rest:'Rest'}[action]
    el('hint').textContent=name+' · '+buttons.find(b=>b.dataset.action===action)!.title
  }
}
export function feedback(text:string) {
  clearTimeout(timeout)
  timeout=window.setTimeout(()=>{
    message=''
    if(el('hint').textContent===text) hint()
  },3500)
  message=text
  hint()
}
