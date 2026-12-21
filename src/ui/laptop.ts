import { el, overnightSummary } from './hud'
import { link, careerPage, startup, meeting, arrival, ending } from './career'
import { foundry, roles, take } from '../simulation/career.ts'
import { contact } from '../simulation/events.ts'
import { batch, blocks, choose, continueLife, describe, finished, focus, level, options,
  pending, planPreview, plans, portfolio, previewMove, projects, reason, step, tuning,
  type Life, type Move, type Plan, type Overnight } from '../simulation/life.ts'

const escapeText=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const planNames:Record<Plan,string>={
  balanced:'Build & earn',community:'Meet & build',build:'Project sprint',
  classes:'Campus & work',language:'English & code',shifts:'Paid shifts'
}
const timeLeft=(s:Life)=>blocks(s)-s.block===1?'1 block left':(blocks(s)-s.block)+' blocks left'
const sign=(v:number)=>v>0?'+'+v:String(v)
const dialog=el('laptop') as HTMLDialogElement
const screen=el('screen')
// Translate stored receipts for display only. Leave the original journal intact.
const receiptText=(text:string)=>escapeText(text.replace('Novalume Foundry',foundry)
  .replace(/\bFernbyte\b/i,roles.local).replace(/\bCopperkite\b/i,roles.employee)
  .replace(/\bTideweft\b/i,roles.remote)
  .replace('Pocket Pantry',projects[0].name)
  .replace('Night Bus',projects[1].name)
  .replace('Open Bench',projects[2].name))
const last=(s:Life)=>receiptText(s.journal.at(-1)??'')
const projectLabel=(s:Life)=>portfolio(s)===projects.length?'All projects released':
  projects[s.active].name+' · '+s.progress[s.active]+'/'+projects[s.active].goal+' builds'
const summary=(s:Life)=>`<p class="facts">${s.skill} programming · ${s.communication} communication · English ${level(s)} · ${s.reputation} reputation · ${portfolio(s)} releases</p>`
const log=(s:Life)=>`<ol>${s.journal.slice(-8).reverse().map(x=>
  '<li>'+receiptText(x)+'</li>').join('')}</ol>`
const notice=(text:string)=>text?`<p class="notice">${text}</p>`:''
function activity(s:Life,a:Move){
  const warning=reason(s,a)
  return `<button class="line" data-move="${a}" ${warning?'disabled':''}>
    <strong>${options(s)[a].name}</strong><span>${warning||previewMove(s,a)}</span></button>`
}
function today(s:Life){
  const goal=s.progress.every(n=>!n)?'Your first build':'Today’s choices'
  return `<h2>${goal}</h2>
    <p>${s.progress.every(n=>!n)?'Code a prototype or take a paid shift. Each uses a block.':projectLabel(s)}</p>
    <p class="facts">${s.energy} energy · ${s.money} credits · −${tuning.expenses}/day · +${s.resources.support}/week</p>
    ${link(s)}
    ${(['code','work','network','english','campus',s.enrolled?'leave':'enter','study','rest'] as Move[]).map(a=>activity(s,a)).join('')}
    <p class="foot">The last block ends the day and restores up to ${tuning.recharge} energy. Rest ends it early. Short on credits? Chores cover the gap for ${tuning.chores} energy.</p>`
}
function shelf(s:Life,introducing:boolean){
  return `<h2>Portfolio</h2><p>${introducing?'Code adds progress to your active project. The bar shows how many builds remain.':'Code adds one build to your selected project. Release it to unlock a perk.'}</p>`+
    projects.map((p,i)=>{
      const n=s.progress[i],done=n===p.goal
      return `<article><strong>${p.name}</strong> · ${done?'Released':n?'Prototype':'Idea'} · ${n}/${p.goal}
        <progress value="${n}" max="${p.goal}" aria-label="${p.name}"></progress>
        <p>${p.story} ${p.reward}</p>
        ${done?'':i===s.active?activity(s,'code'):`<button data-focus="${i}">Switch project</button>`}</article>`
    }).join('')
}
function inbox(s:Life){
  const e=pending(s)
  const message=s.flags.referral!==undefined?'Thanks for following up on that introduction.':
    !portfolio(s)?'Send a release when you have one. I can introduce you to a team once we have worked together.':
    s.trust<3?'I tried your release! Let’s build a little more together.':'I’ll put your name forward at the next opening.'
  return `<div class="sender"><b>${contact(s)[0]}</b><strong>${contact(s)} · Peer</strong>Trust ${s.trust}</div>`+
    (e?`<h2>${e.title}</h2><p>${e.text}</p>
    <p class="facts">${s.energy} energy · ${s.money} credits · ${timeLeft(s)}</p>
    ${e.choices.map((c,i)=>`<button class="answer" data-choice="${i}" ${c.blocked?'disabled':''}>
      <strong>${c.title}</strong><span>${c.blocked||describe(c.effect)}${c.chance?' · '+c.chance+'% for +6 reputation, otherwise +1':''}</span></button>`).join('')}`:
    `<h2>Messages</h2><p>“${message}”</p><p class="facts">Referral · 1 release and 3 trust from day 65</p>
    <p>Meetups build communication. Get to know ${contact(s)} through feedback, team events and published projects.</p>
    ${activity(s,'network')}${link(s)}`)
}
function journal(s:Life){
  return `<h2>${escapeText(s.character.name)}’s story</h2>
    <p>${s.elapsed} days complete · ${s.enrolled?'University':'Independent'} · Seed ${s.seed}</p>
    ${summary(s)}
    ${pending(s)?'':link(s)}
    <p>English ${level(s)} · ${s.english===20?'Fluent':(4-s.english%4)+' practices until the next level'}. Every 10 programming points and each English level raise your rate, as do communication and reputation.</p>
    ${log(s)}`
}
export function laptop(commit:(next:Life)=>void,replay:()=>void){
  let state:Life,plan:Plan='balanced',days=7,page='today'
  const seen=new Set<string>()
  let introducing=false
  function planner(){
    const s=state
    const {state:result,stop}=planPreview(s,plan,days)
    const why={prototype:'Pause for a new prototype',message:'Pause for a message',
      requirement:'Activity unavailable',challenge:'100 days complete',release:'Pause for a release',complete:'Plan complete'}[stop]
    const moves=plans[plan].map(a=>options(s)[a].name).join(' → ')
    const preview=result===s?reason(s,plans[plan][0])||'No blocks available':`
      <strong>${why}</strong><br>Day ${result.day} · ${result.energy} energy · ${result.money} credits (${sign(result.money-s.money)})<br>
      ${sign(result.skill-s.skill)} programming · ${sign(result.communication-s.communication)} communication · ${level(result)} English<br>
      ${projectLabel(result)}`
    return `<h2>Plan your days</h2><p>Start with today’s remaining blocks. Review where the routine will stop before committing.</p>
      <div class="schedule"><label>Routine<select id="routine">${Object.entries(planNames).map(([key,title])=>
        `<option value="${key}" ${key===plan?'selected':''}>${title}</option>`).join('')}</select></label>
      <label>Up to<select id="duration">${[1,3,7].map(n=>`<option ${days===n?'selected':''} value="${n}">${n} day${n===1?'':'s'}</option>`).join('')}</select></label></div>
      <h3>${moves}</h3><p>Rest after the pair or when tired. Living costs and weekly support included.</p>
      ${notice(preview)}
      <div class="row"><button data-page="today">Cancel plan</button><button class="primary" id="runPlan" ${result===s?'disabled':''}>Run plan</button></div>`
  }
  function render(target:string,receipt='',nights:Overnight[]=[]){
    const s=state
    const arriving=finished(s)&&!!s.career.win
    const previous=page
    page=arriving?(target==='ending'?'ending':'arrival'):finished(s)?'summary':pending(s)&&target!=='journal'?'inbox':target
    if(page!==previous){
      introducing=(page==='projects'||page==='career')&&!seen.has(page)
      if(introducing) seen.add(page)
    }
    const teach=introducing&&!receipt&&!nights.length
    dialog.classList.toggle('arrival',page==='arrival')
    dialog.querySelector('header')!.hidden=arriving
    el('clock').textContent=finished(s)?'Challenge complete':`Day ${s.day} · ${timeLeft(s)}`
    dialog.querySelector('nav')!.hidden=finished(s)
    for(const b of dialog.querySelectorAll<HTMLButtonElement>('nav button')){
      const section=['startup','founder','local','remote','employee'].includes(page)?'career':page
      b.setAttribute('aria-pressed',String(section===b.dataset.page))
      b.disabled=!!pending(s) && !['inbox','journal'].includes(b.dataset.page!)
    }
    const pages:Record<string,()=>string>={
      career:()=>careerPage(s,teach),startup:()=>startup(s),founder:()=>meeting(s,'founder'),
      local:()=>meeting(s,'local'),remote:()=>meeting(s,'remote'),employee:()=>meeting(s,'employee'),
      arrival:()=>arrival(s),ending:()=>ending(s,escapeText(s.character.name)),
      today:()=>today(s),plans:planner,projects:()=>shelf(s,teach),inbox:()=>inbox(s),journal:()=>journal(s),
      summary:()=>`<h2>Your first 100 days</h2><p>${escapeText(s.character.name)} · ${s.money} credits · ${s.trust} trust with ${contact(s)}</p>
        ${summary(s)}<p>${projectLabel(s)}. Keep playing to pursue an on-site role or pitch your startup in Career.</p>
        <div class="row"><button id="replay">Replay</button><button id="keep" class="primary">Keep playing</button></div>${log(s)}`
    }
    // Keep the current decision within reach even after a seven-day plan.
    const latest=nights.at(-1)
    const earlier=nights.length>1?'<h3>Earlier nights</h3>'+nights.slice(0,-1).map(overnightSummary).join(''):''
    screen.innerHTML=(latest?overnightSummary(latest):'')+notice(finished(s)?'':receipt)+pages[page]()+earlier
    screen.scrollTop=0
    if(!dialog.open) dialog.showModal()
    dialog.oncancel=arriving?e=>e.preventDefault():null
    screen.focus({preventScroll:true})
  }
  function change(next:Life,target:string,nights:Overnight[]=[],receipt=true){
    if(next===state) return
    state=next
    commit(state)
    const action=receipt?last(state):''
    render(target,nights.length?action.replace(/ · −\d+ living.*$/,''):action,nights)
  }
  dialog.onchange=e=>{
    const input=e.target as HTMLSelectElement
    if(input.id==='routine') plan=input.value as Plan
    if(input.id==='duration') days=Number(input.value)
    render('plans')
    el(input.id).focus()
  }
  dialog.onclick=e=>{
    const b=(e.target as Element).closest('button')
    if(!b || b.disabled) return
    const d=b.dataset
    const nights:Overnight[]=[]
    if(b.id==='dismiss') dialog.close()
    else if(b.id==='story') render('ending')
    else if(d.career) change(take(state,d.career,nights),page,nights)
    else if(d.page) render(d.page)
    else if(d.move) change(step(state,d.move as Move,nights),page,nights)
    else if(d.focus) change(focus(state,Number(d.focus)),'projects',[],false)
    else if(d.choice) change(choose(state,Number(d.choice),nights),'inbox',nights)
    else if(b.id==='runPlan') change(batch(state,plan,days,nights),'plans',nights)
    else if(b.id==='keep'){
      dialog.close()
      state=continueLife(state)
      commit(state)
      if(pending(state)) render('inbox')
    }
    else if(b.id==='replay'){dialog.close();replay()}
  }
  return (s:Life,nights:Overnight[]=[])=>{
    state=s
    render('today','',nights)
  }
}
