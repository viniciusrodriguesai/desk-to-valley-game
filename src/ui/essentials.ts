import { activities } from '../simulation/game.ts'
import { blocks, step } from '../simulation/life.ts'
import { practiceLife } from '../simulation/practice.ts'
import { el } from './hud'

export function essentials(){
  const dialog=el('essentials') as HTMLDialogElement
  const offer=el('essentialsOffer'), practice=el('essentialsPractice')
  const choices=el('essentialsChoice'), result=el('essentialsResult')
  const play=el('playNow'), done=el('practiceDone') as HTMLButtonElement
  const study=choices.querySelector<HTMLButtonElement>('[data-practice=study]')!
  const code=choices.querySelector<HTMLButtonElement>('[data-practice=code]')!

  function leave(){
    if(!dialog.open) return
    dialog.close()
    el('hud').focus({preventScroll:true})
  }
  play.onclick=el('exitPractice').onclick=done.onclick=leave
  dialog.oncancel=e=>{e.preventDefault();leave()}
  el('tryEssentials').onclick=()=>{
    offer.hidden=true
    practice.hidden=false
    study.focus()
  }
  for(const [button,action,label] of [[study,'study','Study'],[code,'code','Code']] as const){
    const {cost,gain}=activities[action]
    const reward=document.createElement('small')
    reward.textContent='+'+gain+' Skill'+(action==='code'?' · 1 build':'')
    button.replaceChildren(label+' · '+cost+' energy',reward)
    button.onclick=()=>{
      if(!dialog.open||practice.hidden||!done.disabled) return
      const initial=practiceLife()
      const next=step(initial,action)
      const build=next.progress[next.active]-initial.progress[initial.active]
      choices.inert=true
      result.textContent=`${blocks(next)-next.block} blocks left · Energy ${next.energy} (−${initial.energy-next.energy}) · Skill ${next.skill} (+${next.skill-initial.skill})${build?' · '+build+' build':''}`
      done.disabled=false
      done.focus()
    }
  }
  return ()=>{
    offer.hidden=false
    practice.hidden=true
    choices.inert=false
    result.textContent=''
    done.disabled=true
    dialog.showModal()
    play.focus()
  }
}
