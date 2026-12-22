import { action, foundry, gaps, positions, problems, roles, type Role } from '../simulation/career.ts'
import { describe, level, portfolio, projects, type Life } from '../simulation/life.ts'
import { contact } from '../simulation/events.ts'
import { origins } from '../simulation/game.ts'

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
  if(c.win) return link(s)+'<p>Keep building projects, working and meeting people. Start a new game from the menu to try another path.</p>'
  const move=c.applications.employee?.accepted||c.applications.founder?.accepted
  return `<h2>Road to the Bay</h2>
    <p>${introducing&&!move?'Choose an engineering job or startup path. Check the requirements below to plan your next actions.':c.home?'You live in the Bay Area. Earn an on-site offer to win.':'Earn an on-site offer and move to the Bay Area. A remote job can fund the trip.'}</p>
    ${resources(s)}
    ${move?'<h3>Plan your move</h3>'+button(s,'moveEmployee')+button(s,'moveFounder'):''}
    ${opportunity(s,'employee')}
    <button class="answer" data-page="startup"><strong>Start a company · ${foundry}</strong>
      <span>${c.problem?problems[c.problem].name+' · '+(c.proof?'View pitch':c.mvp?'Find users':'Build an MVP'):'Choose a problem and validate your idea'}</span></button>
    <h3>Fund your journey</h3>
    ${opportunity(s,'local')}${opportunity(s,'remote')}
    ${c.home||c.visited?'':button(s,'visit')}
    <p class="foot">Fictional employers, users, odds and authorization. Game rules only. No legal guidance.</p>`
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
export function ending(s:Life,name:string){
  const c=s.career,w=c.win!,a=c.applications[w.route]!,founder=w.route==='founder'
  const releases=projects.filter((p,i)=>s.progress[i]===p.goal).map(p=>p.name)
  const declines=Object.values(c.applications).reduce((n,x)=>n+x.attempts-Number(x.accepted),0)
  const choice=founder?(a.answer?'a rollout plan':'a user story'):(a.answer?'a team handoff':'a technical fix')
  return `${founder?badge:''}<h2>You made it, ${name}!</h2>
    <p class="facts">Victory · ${founder?'Founder':'Employee'} · ${w.elapsed} days elapsed</p>
    <p>Origin · ${origins[s.character.origin]} · ${s.character.income} family income<br>
      ${c.home?'Already based in the Bay Area':'Moved from '+origins[s.character.residence]+' to the Bay Area'}.</p>
    <p>${founder?'You validated '+problems[c.problem!].name+' with a '+c.proof+'. ':''}You presented ${choice} and earned an in-person place at ${roles[w.route]}.</p>
    ${releases.length?'<p>Released '+releases.join(', ')+' · English '+level(s)+'</p>':''}
    ${declines?'<p>You kept going through '+declines+' declined application'+(declines===1?'':'s')+'.</p>':''}
    ${c.partner?'<p>'+contact(s)+' became your cofounder.</p>':s.trust?'<p>'+contact(s)+' · '+s.trust+' trust earned together.</p>':''}
    <div class="row"><button id="replay">Replay</button><button id="keep" class="primary">Keep playing</button></div>`
}
