import { apply, describe, finished, pending, portfolio, type Life, type Overnight } from './life.ts'
import { contact, type Effect } from './events.ts'
import { trackMilestones } from './milestones.ts'
import { captureFinish } from './journeys.ts'

export const foundry='Copper Skylark Foundry'
export const relocationCosts={domestic:240,international:500} as const
export const problems={
  stock:{name:'Corner shops',need:'Predict which produce will spoil.',skill:30,cost:45,
    feedback:'Shopkeepers saved a crate by checking your morning alerts.'},
  swap:{name:'Shift swaps',need:'Help night crews cover missed shifts.',skill:15,cost:95,
    feedback:'The crew filled a late shift using your shared calendar.'}
}
export const roles={local:'AlderPivot',remote:'BrackenSpoke',employee:'LarkSpline',founder:foundry}
export type Role=keyof typeof roles
export type Route='employee'|'founder'
type Application={attempts:number,accepted:boolean,answer:0|1}
export type Career={
  version:1, home:boolean, visited:boolean, applications:Partial<Record<Role,Application>>,
  problem:keyof typeof problems|null, mvp:boolean, proof:'trial'|'pilot'|null, partner:boolean,
  win:null|{route:Route,elapsed:number,continued:boolean}
}
export function career(home:boolean):Career{
  return {version:1,home,visited:false,applications:{},problem:null,mvp:false,proof:null,partner:false,win:null}
}
export function validCareer(c:Career,s:Life){
  if(!c||c.version!==1||[c.home,c.visited,c.mvp,c.partner].some(v=>typeof v!=='boolean')||
     (c.home&&(s.character.residence!=='US'||c.visited))||
     (c.problem!==null&&(typeof c.problem!=='string'||!Object.hasOwn(problems,c.problem)))||
     ((c.mvp||c.partner)&&!c.problem)||(c.partner&&s.trust<3)||
     (c.proof!==null&&(!c.mvp||!['trial','pilot'].includes(c.proof)))||
     !c.applications||typeof c.applications!=='object'||Array.isArray(c.applications)) return false
  for(const [key,a] of Object.entries(c.applications)){
    if(!Object.hasOwn(roles,key)||!a||!Number.isSafeInteger(a.attempts)||a.attempts<1||
      typeof a.accepted!=='boolean'||(a.answer!==0&&a.answer!==1)||gaps(s,key as Role).length) return false
  }
  const w=c.win
  if(w===null) return !(c.home&&(c.applications.employee?.accepted||c.applications.founder?.accepted))
  return !!w&&(w.route==='employee'||w.route==='founder')&&c.applications[w.route]?.accepted===true&&
    Number.isSafeInteger(w.elapsed)&&w.elapsed>=0&&w.elapsed<=s.elapsed&&typeof w.continued==='boolean'&&
    (w.continued||w.elapsed===s.elapsed)
}

export const positions={
  local:{title:'Local · Support developer',code:9,english:0,talk:2,releases:0,perk:'Paid shifts +18'},
  remote:{title:'Remote · Web developer',code:24,english:8,talk:5,releases:1,perk:'Paid shifts +40'},
  employee:{title:'Bay Area · On-site engineer',code:65,english:12,talk:8,releases:2,perk:'Relocation authorization'},
  founder:{title:'Bay Area · In-person accelerator',code:0,english:8,talk:6,releases:0,perk:'Relocation authorization'}
}
export function gaps(s:Life,role:Role){
  const r=positions[role]
  return [
    role==='founder'&&!s.career.proof?'Validate your MVP':'',
    s.skill<r.code?'Reach '+r.code+' programming':'',
    s.english<r.english?'Practice English to '+(r.english===12?'B2':'B1'):'',
    s.communication<r.talk?'Network to '+r.talk+' communication':'',
    portfolio(s)<r.releases?'Release '+r.releases+' project'+(r.releases===1?'':'s'):''
  ].filter(Boolean)
}
type Decision={
  title:string, detail:string, effect:Effect, blocked?:string, chance?:number,
  role?:Role, answer?:0|1, move?:Route, changes?:Partial<Career>, outcome?:string
}
function interview(s:Life,role:Role,answer:0|1):Decision{
  const c=s.career
  const pitch=role==='founder'
  const response=pitch?[
    ['Tell a user’s story','Live trials and communication help', (c.proof==='trial'?20:0)+Math.min(20,s.communication)],
    ['Show a rollout plan','A paid pilot and a cofounder help',(c.proof==='pilot'?23:0)+(c.partner?17:0)]
  ] as const:[
    ['Trace a difficult fix','Programming and releases help',Math.min(26,Math.floor(s.skill/3))+portfolio(s)*4],
    ['Explain a team handoff','Communication and trust help',Math.min(24,s.communication*2)+Math.min(14,s.trust*3)]
  ] as const
  const [title,detail,bonus]=response[answer]
  const credibility=Math.min(12,s.reputation)+(s.flags.referral===0?8:0)
  return {role,answer,title,detail,chance:Math.min(93,32+credibility+bonus),
    blocked:c.applications[role]?.accepted?'Offer received':gaps(s,role).join(' · '),
    effect:{energy:-15,block:1}}
}
function decision(s:Life,key:string):Decision|undefined{
  const c=s.career
  const problem=c.problem&&problems[c.problem]
  const role=key.slice(0,-1)
  if(Object.hasOwn(roles,role)&&['0','1'].includes(key.slice(-1)))
    return interview(s,role as Role,key.endsWith('0')?0:1)
  if(key==='visit') return {title:'Visit as a tourist',detail:'A round trip. Your residence stays the same.',
    blocked:c.home||c.visited?'Already here or visited':'',effect:{money:-90,block:1},changes:{visited:true}}
  if(key==='moveEmployee'||key==='moveFounder'){
    const move=key==='moveEmployee'?'employee':'founder'
    const cost=s.character.residence==='US'?relocationCosts.domestic:relocationCosts.international
    return {move,title:'Move for '+roles[move],detail:'On-site offer includes game authorization',
      blocked:c.home||!c.applications[move]?.accepted?'On-site offer required':'',
      effect:{money:-cost,block:1}}
  }
  if(!problem){
    if(key!=='stock'&&key!=='swap') return
    const p=problems[key]
    return {title:p.name,detail:p.need+' MVP · '+p.skill+' programming, '+p.cost+' credits solo',
      effect:{},changes:{problem:key}}
  }
  if(key==='partner'&&!c.partner) return {title:'Invite '+contact(s)+' as cofounder',
    detail:c.mvp?'Strengthen the rollout pitch':'Split MVP costs and strengthen the rollout pitch',
    blocked:s.trust<3?'Build 3 trust through feedback or releases':'',
    effect:{block:1},changes:{partner:true}}
  if(key==='mvp'&&!c.mvp) return {title:'Build the MVP',detail:problem.need,
    blocked:s.skill<problem.skill?'Reach '+problem.skill+' programming':'',
    effect:{energy:-30,block:1,money:-Math.ceil(problem.cost/(c.partner?2:1))},changes:{mvp:true}}
  if(c.mvp&&!c.proof){
    if(key==='trial') return {title:'Run a live trial',detail:'Watch users try it. Strengthens a user story.',
      blocked:s.communication<8?'Network to 8 communication':'',effect:{energy:-25,block:1},
      changes:{proof:'trial'},outcome:problem.feedback}
    if(key==='pilot') return {title:'Pay for a pilot',detail:'Test with a group. Strengthens a rollout pitch.',
      effect:{energy:-10,money:-80,block:1},changes:{proof:'pilot'},outcome:problem.feedback}
  }
}
export function action(s:Life,key:string){
  if(typeof key!=='string'||finished(s)||pending(s)||s.career.win) return
  const d=decision(s,key)
  if(!d) return
  if(!d.blocked&&s.money+(d.effect.money??0)<0) d.blocked='Earn '+(-(d.effect.money??0)-s.money)+' more credits via Paid shifts'
  if(!d.blocked&&s.energy+(d.effect.energy??0)<0) d.blocked='Rest first'
  return d
}
export function take(s:Life,key:string,nights?:Overnight[]):Life{
  const d=action(s,key)
  if(!d||d.blocked) return s
  const c={...s.career,...d.changes}
  const next={...s,career:c}
  let win=d.move
  let message=[d.title,d.outcome].filter(Boolean).join(' · ')
  if(d.role){
    const role=d.role
    next.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0
    const accepted=next.rng/4294967296<d.chance!/100
    const attempts=(c.applications[role]?.attempts??0)+1
    c.applications={...c.applications,[role]:{attempts,accepted,answer:d.answer!}}
    const feedback=role==='founder'?
      (d.answer?'Declined. Doubts about capacity. Bring a cofounder or tell the story of your users.':
        'Declined. The user impact was unclear. Network to improve communication or pitch your rollout.'):
      (d.answer?'Declined. Handoff unclear. Network or demonstrate a technical fix.':
        'Declined. The fix needs evidence. Release another project or network for a team handoff.')
    message=roles[role]+' · '+(accepted?'Offer! '+positions[role].perk:feedback)+' · '+d.title
    if(accepted&&c.home&&(role==='employee'||role==='founder')) win=role
  }
  const result=apply(next,d.effect,[message,describe(d.effect)].filter(Boolean).join(' · '),false,nights)
  if(win) c.win={route:win,elapsed:result.elapsed,continued:false}
  const releases=portfolio(result)
  const tracked=trackMilestones(result,releases)
  return win?captureFinish(tracked,releases):tracked
}
