import type { journeyHistory } from '../journeyHistory'
import { roles, type Route } from '../simulation/career.ts'
import { origins, type Character } from '../simulation/game.ts'
import { challenges, type CompletedJourney } from '../simulation/journeys.ts'
import type { Life } from '../simulation/life.ts'
import { milestones } from '../simulation/milestones.ts'
import { el } from './hud'

const pathLabels:Record<Character['path'],string>={selfStudy:'Self-study',university:'University',work:'Work'}
const routeLabels:Record<Route,string>={employee:'Employee',founder:'Founder'}
const escapeText=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const duration=(r:CompletedJourney)=>r.days+' '+(r.days===1?'day':'days')
const start=(r:CompletedJourney)=>origins[r.residence]+' · '+r.income+' family income · '+pathLabels[r.path]
const location=(r:CompletedJourney)=>({
  bay:'Started in the Bay Area',domestic:'Moved within the United States',international:'Moved internationally to the Bay Area',
})[r.location]

export function challengeGuide(previous:Route|null){
  return `<details class="journey-detail"><summary>Optional challenges</summary>
    <p>Earn recognition when you reach a Bay Area ending.</p>
    <ul>${Object.entries(challenges).map(([id,c])=>`<li><strong>${c.title}</strong><br>${
      id==='careerSwitch'?(previous?'Win as '+(previous==='employee'?'a founder.':'an employee.'):'Finish one journey to unlock this goal for your next start.'):c.rule
    }</li>`).join('')}</ul></details>`
}

function accomplishments(r:CompletedJourney){
  const count=r.milestones?.length??0
  return `<p>${location(r)}.${r.university===null?'':r.university?' Attended university.':' No university enrollment.'}</p>
    ${r.releases===null?'':`<p>${r.releases} ${r.releases===1?'project':'projects'} released</p>`}
    ${r.challenges.length?`<h3>Challenges completed</h3><ul class="challenge-earned">${r.challenges.map(id=>
      `<li>${challenges[id].title}</li>`).join('')}</ul>`:''}
    ${count?`<details class="journey-detail"><summary>${count} ${count===1?'milestone':'milestones'} earned</summary>
      <ul>${r.milestones!.map(id=>`<li>${milestones[id].title}</li>`).join('')}</ul></details>`:''}`
}

export function victorySummary(r:CompletedJourney){
  return `<h2>You made it, ${escapeText(r.name)}!</h2>
    <p class="facts">${routeLabels[r.route]} · ${roles[r.route]} · ${duration(r)}</p>
    <p>${start(r)}</p>
    ${accomplishments(r)}
    <div class="row finish-actions"><button id="keep">Keep playing</button><button id="replay" class="primary">Start a new journey</button></div>`
}

export function replaySuggestion(r?:CompletedJourney){
  if(!r) return ''
  const country=r.residence==='BR'?'India':'Brazil'
  const route=r.route==='employee'?'startup':'employment'
  const background=r.income==='low'?'a middle-income start':
    r.path==='university'?'self-study':r.path==='selfStudy'?'starting at university':'a low-income start'
  return `Try ${background} in ${country}, or explore the ${route} route.`
}

export function bindJourneyHistory(history:ReturnType<typeof journeyHistory>,active:()=>Life|null){
  const dialog=el('journeyHistory') as HTMLDialogElement
  const confirm=el('historyConfirm') as HTMLDialogElement
  const clear=el('clearHistory') as HTMLButtonElement
  function render(){
    const rows=history.list()
    el('historyEntries').innerHTML=rows.length?rows.map(r=>`<details class="history-entry">
      <summary><strong>${escapeText(r.name)}</strong><span>${routeLabels[r.route]} · ${duration(r)}</span>
      <small>${start(r)}</small></summary><div>${accomplishments(r)}</div></details>`).join(''):
      '<p>Your Bay Area finishes will appear here.</p>'
    const status=el('historyStatus')
    status.hidden=history.persistent()
    status.textContent=status.hidden?'':'History changes could not be saved. They last this session.'
    clear.hidden=rows.length===0
  }
  el('openHistory').onclick=()=>{
    render()
    dialog.showModal()
    dialog.scrollTop=0
  }
  clear.onclick=()=>confirm.showModal()
  confirm.onclose=()=>{
    if(confirm.returnValue==='clear'){
      history.clear(active())
      render()
      dialog.querySelector('button')!.focus()
    }
    confirm.returnValue=''
  }
}
