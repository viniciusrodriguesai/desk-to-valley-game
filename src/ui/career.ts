import { action, foundry, gaps, positions, problems, roles, type Role } from '../simulation/career.ts'
import { describe, level, opportunities, portfolio, type Life } from '../simulation/life.ts'
import { englishGoal, milestones } from '../simulation/milestones.ts'
import { contact } from '../simulation/events.ts'
import { challengeGuide } from './journeys'

const badge=`<div class="foundry"><i aria-hidden="true">✦</i><div><strong>${foundry}</strong><br>Fictional accelerator · Bay Area</div></div>`
const resources=(s:Life)=>`<p class="facts">${s.money} credits · ${s.energy} energy · ${s.skill} programming · English ${level(s)} · ${s.communication} communication · ${portfolio(s)} released</p>`
function button(s:Life,key:string){
  const d=action(s,key)
  if(!d) return ''
  return `<button class="answer" data-career="${key}" ${d.blocked?'disabled':''}>
    <strong>${d.title}${d.chance&&!d.blocked?' · '+d.chance+'%':''}</strong>
    <span>${d.detail}</span><span class="price">${[describe(d.effect),d.blocked].filter(Boolean).join(' · ')}</span></button>`
}
function opportunity(s:Life,role:Role){
  const a=s.career.applications[role]
  const next=gaps(s,role)[0]
  const label=a?.accepted?'Offer received · '+positions[role].perk:next||
    (a?'Try again':role==='founder'?'Pitch your MVP':'Interview')
  return `<button class="answer" data-page="${role}"><strong>${roles[role]} · ${positions[role].title}</strong><span>${label}</span></button>`
}
export function link(s:Life){
  const c=s.career
  if(c.win) return `<p class="facts">Bay Area · ${roles[c.win.route]} · ${c.win.route} in ${c.win.elapsed} days</p>`
  const offered=c.applications.employee?.accepted||c.applications.founder?.accepted
  const tip=offered?'On-site offer ready · Plan your move':c.problem?
    !c.mvp?'Build your MVP':!c.proof?'Test your MVP with users':gaps(s,'founder')[0]||'Pitch to '+foundry:
    gaps(s,'employee')[0]?'Interview for a role or start a company':'Interview at '+roles.employee
  return `<button class="line careerLink" data-page="career"><strong>Career ›</strong><span>${tip}</span></button>`
}
export function careerPage(s:Life,introducing:boolean){
  const c=s.career
  const journey=`<button class="line journey-link" data-page="journey"><strong>Your journey ›</strong><span>Milestones and next steps</span></button>`
  if(c.win) return link(s)+journey+'<p>Keep building projects, working and meeting people. Start a new game from the menu to try another path.</p>'
  const move=c.applications.employee?.accepted||c.applications.founder?.accepted
  return `<h2>Road to the Bay</h2>
    <p>${introducing&&!move?'Choose an engineering job or startup path. Check the requirements below to plan your next actions.':c.home?'You live in the Bay Area. Earn an on-site offer to win.':'Earn an on-site offer and move to the Bay Area. A remote job can fund the trip.'}</p>
    ${resources(s)}
    ${move?'<h3>Plan your move</h3>'+button(s,'moveEmployee')+button(s,'moveFounder'):''}
    ${journey}
    ${opportunity(s,'employee')}
    <button class="answer" data-page="startup"><strong>Start a company · ${foundry}</strong>
      <span>${c.problem?problems[c.problem].name+' · '+(c.proof?'View pitch':c.mvp?'Find users':'Build an MVP'):'Choose a problem and validate your idea'}</span></button>
    <h3>Fund your journey</h3>
    ${opportunity(s,'local')}${opportunity(s,'remote')}
    ${c.home||c.visited?'':button(s,'visit')}
    <p class="foot">Fictional employers, users, odds and authorization. Game rules only. No legal guidance.</p>`
}
function journeyRoute(s:Life,role:'employee'|'founder'){
  const c=s.career, founder=role==='founder'
  const move=action(s,founder?'moveFounder':'moveEmployee')
  const project=c.problem&&problems[c.problem]
  const mvp=action(s,'mvp')
  const missing=gaps(s,role)
  const offered=c.applications[role]?.accepted
  let page=founder?'startup':'employee'
  let next=missing.join(' · ')||(founder?'Pitch your validated MVP':'Interview at '+roles.employee)
  if(founder&&c.proof) page='founder'
  if(founder&&!c.proof){
    next=!project?'Choose a problem and compare MVP requirements':
      !c.mvp?[mvp?.blocked||'Build the MVP',mvp&&describe(mvp.effect)].filter(Boolean).join(' · '):
      ['trial','pilot'].map(key=>{
        const d=action(s,key)!
        return d.title+' · '+[describe(d.effect),d.blocked].filter(Boolean).join(' · ')
      }).join(' / ')
  }
  if(offered){
    page='career'
    next=['Plan your move',move&&describe(move.effect),move?.blocked].filter(Boolean).join(' · ')
  }
  return `<button class="answer journey-route" data-page="${page}"><strong>${founder?'Startup · '+foundry:'Employment · '+roles.employee}</strong>
    <span>${next}</span></button>`
}
export function journeyPage(s:Life){
  const language=englishGoal(s)
  const shared=[
    portfolio(s)===0?'Release a project to open new conversations':'',
    language&&s.english<language.value?'Practice English to '+language.level:'',
    !s.milestones.includes('trustedPeer')?'Build trust through feedback and shared work':'',
  ].filter(Boolean)
  const groups=[['shared','Across your journey'],['employee','Employment'],['founder','Startup']] as const
  const earned=groups.map(([route,label])=>{
    const entries=s.milestones.map(id=>milestones[id]).filter(m=>m.route===route)
    if(!entries.length) return ''
    return `<section class="journey-earned"><h3>${label}</h3><ul>${entries.map(m=>
      `<li><strong>${m.title}</strong><span>${m.detail}</span></li>`).join('')}</ul></section>`
  }).join('')
  const offers=opportunities(s).filter(o=>['warmIntro','mockInterview','userCalls','demoNight'].includes(o.id))
  return `<h2>Your journey</h2>
    ${resources(s)}
    ${s.career.win?link(s):`<h3>Possible next steps</h3>
      ${shared.length?`<p class="journey-tip">${shared.join(' · ')}.</p>`:''}
      ${journeyRoute(s,'employee')}${journeyRoute(s,'founder')}
      ${offers.length?`<h3>Available in Inbox</h3>${offers.map(o=>
        `<button class="line journey-link" data-invitation="${o.id}"><strong>${o.title}</strong><span>Open in Inbox ›</span></button>`).join('')}`:''}`}
    <h3 class="journey-history-title">Milestones earned</h3>
    ${earned||'<p>Your first milestone will appear here as you build, work and meet people.</p>'}
    ${challengeGuide(s.journey?.previousRoute??null)}`
}
export function startup(s:Life){
  const c=s.career
  const p=c.problem&&problems[c.problem]
  return `${badge}<h2>${p?p.name:'What will you solve?'}</h2>
    <p>${p?p.need:'Build a small working product, then test it with users to earn a pitch. Choose one problem for this run.'}</p>
    ${resources(s)}
    ${!p?button(s,'stock')+button(s,'swap'):`
      <p class="notice">${c.mvp?'MVP built':'Build a working MVP'} · ${c.partner?'Cofounder '+contact(s):'Solo'} · ${c.proof?c.proof+' validated. '+p.feedback:'No user evidence yet'}</p>
      ${button(s,'mvp')}${button(s,'trial')}${button(s,'pilot')}
      ${c.proof?opportunity(s,'founder'):''}
      ${!c.partner?'<h3>Optional · '+s.trust+' trust</h3>'+button(s,'partner'):''}`}
    <p class="foot">You can pursue jobs at any time. Unspent credits cover both living and startup costs.</p>`
}
export function meeting(s:Life,role:Role){
  const pitch=role==='founder'
  const r=positions[role]
  const a=s.career.applications[role]
  const missing=gaps(s,role)
  const criteria=[r.code&&r.code+' programming',r.english&&'English '+(r.english===12?'B2':'B1'),r.talk+' communication',
    r.releases&&r.releases+' release'+(r.releases===1?'':'s'),pitch&&'validated MVP'].filter(Boolean)
  return `${pitch?badge:'<p class="facts">'+roles[role]+' · '+r.title+'</p>'}
    <h2>${pitch?'Pitch your startup':'Interview'}</h2>
    <p>${r.perk} · ${criteria.join(' · ')}. No degree needed.</p>
    ${resources(s)}
    ${a?.accepted?`<p class="notice">${roles[role]} offered you a place. ${role==='local'||role==='remote'?'Your best contract rate applies to paid shifts.':'Use Career to move to the Bay Area.'}</p>`:
    `${missing.length?'<p class="notice">'+missing.join(' · ')+'</p>':''}
    ${a?'<p>Previous pitch or interview declined. Strengthen your evidence or try a different approach.</p>':''}
    <h3>${pitch?'“Why will people keep using this?”':'“How would you handle a broken release?”'}</h3>
    ${button(s,role+'0')}${button(s,role+'1')}
    <p class="foot">Choose to apply. Reputation and a referral boost both chances.</p>`}
    ${a?.accepted?'<button data-page="career">View opportunities</button>':''}`
}
export function arrival(s:Life){
  const w=s.career.win!
  return `<h2>Welcome to the Bay</h2><p>${roles[w.route]} · ${w.route==='employee'?'On-site engineer':'Founder in residence'}</p>
    <button class="primary" id="story">See your journey</button>`
}
