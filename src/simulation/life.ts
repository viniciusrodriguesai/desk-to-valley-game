import { activities, loadGame, type State } from './game.ts'
import { story, dates, invitationsFor, validOpportunityHistory,
  type Effect, type EventId, type OpportunityHistory } from './events.ts'
import { career, validCareer, type Career, type Route } from './career.ts'
import { validJourney, type Journey } from './journeys.ts'
import { trackMilestones, validMilestones, type Milestone } from './milestones.ts'

export type Life=Omit<State,'version'> & {
  version:3, seed:number, rng:number, elapsed:number, block:number, money:number,
  english:number, communication:number, reputation:number, trust:number, enrolled:boolean,
  progress:number[], active:number, flags:Partial<Record<EventId,number>>,
  journal:string[], continuing:boolean, career:Career, opportunityHistory:OpportunityHistory, milestones:Milestone[],
  journey?:Journey
}
export const tuning={days:100,expenses:12,chores:15,recharge:60,entry:60,lab:8,shift:32,limit:7}
export const projects=[
  {name:'LadleWisp',goal:6,story:'Turn leftovers into recipes.',reward:'+6 per shift'},
  {name:'DuskHitch',goal:18,story:'Find a safe ride after the last class.',reward:'+2 communication per meetup'},
  {name:'MendPerch',goal:32,story:'Match repair volunteers with neighbors.',reward:'+8 extra reputation'},
]
export const blocks=(s:Life)=>s.resources.hours<5?2:3
export const portfolio=(s:Life)=>projects.filter((p,i)=>s.progress[i]===p.goal).length
export const level=(s:Life)=>['A1','A2','B1','B2','C1','C2'][Math.floor(s.english/4)]
export const finished=(s:Life)=>s.career.win?!s.career.win.continued:s.elapsed>=tuning.days && !s.continuing
export const pending=(s:Life)=>finished(s)?null:story(s,portfolio(s))
export const opportunities=(s:Life)=>finished(s)||s.career.win||pending(s)?[]:invitationsFor(s,portfolio(s))
export function continueLife(s:Life):Life{
  if(!finished(s)) return s
  const win=s.career.win
  return win?{...s,career:{...s.career,win:{...win,continued:true}}}:{...s,continuing:true}
}

export function begin(base:State,seed:number,bay=false):Life{
  return {...base,version:3,career:career(bay&&base.character.residence==='US'),seed:seed>>>0,rng:seed>>>0,elapsed:0,block:0,money:base.resources.cash,
    english:{beginner:0,intermediate:8,fluent:20}[base.character.english],
    communication:0,reputation:0,trust:0,enrolled:base.character.path==='university',
    progress:projects.map(()=>0),active:0,flags:{},journal:[],continuing:false,
    opportunityHistory:{last:null,answers:{}},milestones:[]}
}

export function beginJourney(base:State,seed:number,bay:boolean,id:string,previousRoute:Route|null):Life{
  const s=begin(base,seed,bay)
  return {...s,journey:{id,university:s.enrolled,previousRoute}}
}

export function readLife(raw:string|null):Life|null{
  if(!raw) return null
  try {
    const v=JSON.parse(raw)
    if(v?.version!==3){
      const base=loadGame(raw)
      return base?begin(base,27):null
    }
    const base=loadGame(JSON.stringify({...v,version:2}))
    if(!base) return null
    const s=begin(base,v.seed)
    const valid=(n:number,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max
    for(const key of ['seed','rng','block','money','elapsed','trust','communication','english','reputation'] as const){
      if(!valid(v[key])) return null
      s[key]=v[key]
    }
    if(s.block>=blocks(s)||s.english>20||s.elapsed>=s.day||s.seed>0xffffffff||s.rng>0xffffffff||
      typeof v.enrolled!=='boolean'||typeof v.continuing!=='boolean'||
      (v.continuing?s.elapsed<tuning.days:s.elapsed>tuning.days&&!v.career?.win)||
      !Array.isArray(v.progress)||v.progress.length!==projects.length||!valid(v.active,projects.length-1)||
      projects.some((p,i)=>!valid(v.progress[i],p.goal))||
      !v.flags||typeof v.flags!=='object'||Array.isArray(v.flags)||
      Object.entries(v.flags).some(([id,n])=>!(id==='feedback'||Object.hasOwn(dates,id))||(n!==0&&n!==1))||
      !Array.isArray(v.journal)||v.journal.length>24||v.journal.some((x:unknown)=>typeof x!=='string'||x.length>500)) return null
    if(v.progress[v.active]===projects[v.active].goal && projects.some((p,i)=>v.progress[i]<p.goal)) return null
    if(Object.hasOwn(v,'opportunityHistory')){
      if(!validOpportunityHistory(v.opportunityHistory,s.elapsed)) return null
      s.opportunityHistory=v.opportunityHistory
    }
    const restored:Life={...s,active:v.active,progress:v.progress,flags:v.flags,enrolled:v.enrolled,
      journal:v.journal,continuing:v.continuing,career:Object.hasOwn(v,'career')?v.career:s.career}
    if(!validCareer(restored.career,restored)) return null
    if(validJourney(v.journey,restored)) restored.journey=v.journey
    if(!Object.hasOwn(v,'milestones')) return trackMilestones(restored,portfolio(restored))
    return validMilestones(v.milestones)?{...restored,milestones:v.milestones}:null
  } catch {return null}
}

type Option={name:string,pose:State['pose'],effect:Effect,requires?:string,builds?:number}
export function options(s:Life){
  const offers=s.career.applications
  const premium=offers.remote?.accepted?40:offers.local?.accepted?18:0
  const wage=tuning.shift+(s.character.path==='work'?5:0)+(s.progress[0]===projects[0].goal?6:0)
    +Math.min(24,Math.floor((s.communication+s.reputation)/5))
    +Math.min(12,Math.floor(s.skill/10))+Math.floor(s.english/4)*2
  const network=s.progress[1]===projects[1].goal?4:2
  return {
    study:{name:'Study',pose:'study',effect:{energy:-activities.study.cost,skill:activities.study.gain,block:1}},
    code:{name:'Code',pose:'code',effect:{energy:-activities.code.cost,skill:activities.code.gain,block:1},builds:1},
    rest:{name:'Rest',pose:'rest',effect:{}},
    english:{name:'Practice English',pose:'study',effect:{energy:-15,english:1,block:1},requires:s.english>=20?'Already fluent':''},
    work:{name:premium===40?'Remote shift':premium?'Local shift':'Freelance',pose:'code',effect:{energy:-25,money:wage+premium,block:1}},
    network:{name:'Network',pose:'study',effect:{energy:-15,communication:network,block:1,trust:s.trust<1?1:0}},
    campus:{name:'University lab',pose:'study',effect:{money:-tuning.lab,energy:-25,communication:2,skill:4,block:1},requires:s.enrolled?'':'Enroll first'},
    enter:{name:'Enroll',pose:s.pose,effect:{money:-tuning.entry},requires:s.enrolled?'Already enrolled':''},
    leave:{name:'Withdraw',pose:s.pose,effect:{},requires:s.enrolled?'':'Not enrolled'},
    applied:{name:'Study with English docs',pose:'study',effect:{energy:-33,skill:2,english:1,block:1},requires:s.english>=20?'Already fluent':''},
    pair:{name:'Pair build',pose:'code',effect:{energy:-35,money:-10,skill:1,communication:2,block:1},builds:2,
      requires:portfolio(s)===projects.length?'All projects released':s.trust<2?'Build 2 trust':s.skill<6?'Reach 6 programming':''},
    followup:{name:'Send a follow-up',pose:'study',effect:{energy:-6,communication:1,block:1},requires:s.trust<1?'Meet a peer through Network first':''},
    coach:{name:'Coach for pay',pose:'study',effect:{energy:-30,money:wage+premium-12,communication:2,block:1},
      requires:s.skill<10?'Reach 10 programming':''},
    break:{name:'Take a short break',pose:'idle',effect:{energy:Math.min(30,100-s.energy),block:1},
      requires:s.block>=blocks(s)-1?'Last block. Use Rest to end the day.':s.energy===100?'Energy is full':''},
  } satisfies Record<string,Option>
}
export type Move=keyof ReturnType<typeof options>
export function reason(s:Life,a:Move){
  if(!Object.hasOwn(options(s),a)) return 'Unknown activity'
  const opt:Option=options(s)[a]
  if(finished(s)) return s.career.win?'Review your journey':'Review your 100 days'
  if(pending(s)) return 'Answer the invitation'
  if(opt.requires) return opt.requires
  if(s.energy+(opt.effect.energy??0)<0) return 'Rest first'
  if(s.money+(opt.effect.money??0)<0) return 'Take a paid shift first'
  return ''
}
const labels={skill:'programming',energy:'energy',communication:'communication',money:'credits',
  trust:'trust',reputation:'reputation',block:'block',english:'English'}
export function describe(effect:Effect){
  return Object.entries(effect).filter(([,v])=>v).map(([k,v])=>
    k==='block'?'1 block':(v>0?'+':'')+v+' '+labels[k as keyof Effect]).join(' · ')
}
function buildCount(s:Life,requested:number){
  return Math.min(requested,projects[s.active].goal-s.progress[s.active])
}
export function describeBuilds(s:Life,requested=0){
  const count=buildCount(s,requested)
  return count?' · +'+count+(count===1?' build':' builds'):''
}
export function previewMove(s:Life,a:Move){
  const {effect,builds}:Option=options(s)[a]
  if(a==='rest') return 'End day · '+(s.money+(s.elapsed%7===6?s.resources.support:0)<tuning.expenses?'85 energy after chores':'full energy')
  if(a==='leave') return 'Keep skills · pay to return'
  return describe(effect)+describeBuilds(s,builds)
}

export function focus(s:Life,i:number):Life{
  if(finished(s)||pending(s)||!Number.isInteger(i)||!projects[i]||s.progress[i]>=projects[i].goal) return s
  return {...s,active:i}
}

function record(s:Life,text:string){
  return {...s,journal:[...s.journal,text].slice(-24)}
}
// Transient receipts for committed actions. Never part of Life or its saved journal.
export type Overnight={
  from:number, to:number, blocks:number, recovered:number, energy:number,
  bill:number, support:number, chores:number, credits:number
}
export function apply(s:Life,effect:Effect,message:string,rest=false,nights?:Overnight[]):Life{
  const next={...s}
  for(const k of Object.keys(effect) as (keyof Effect)[]) next[k]+=effect[k]!
  if(rest || next.block>=blocks(next)){
    next.block=0
    next.day++
    next.elapsed++
    const bedtime=next.energy
    next.energy=rest?100:Math.min(100,next.energy+tuning.recharge)
    const recovered=next.energy-bedtime
    const support=next.elapsed%7===0?s.resources.support:0
    const bill=Math.min(next.money+support,tuning.expenses)
    next.money+=support-bill
    if(bill<tuning.expenses) next.energy-=tuning.chores
    nights?.push({from:s.day,to:next.day,blocks:blocks(next),recovered,energy:next.energy,
      bill,support,chores:bedtime+recovered-next.energy,credits:effect.money??0})
    message+=` · −${bill} living`+(bill<tuning.expenses?' (chores covered the rest)':'')+
      (support?` · +${support} support`:'')+` · woke with ${next.energy} energy`
  }
  return record(next,`Day ${s.day} · ${message}`)
}

export function step(s:Life,a:Move,nights?:Overnight[]):Life{
  if(reason(s,a)) return s
  const {pose,effect,name,builds}:Option=options(s)[a]
  const next={...s,pose}
  let message=name+' · '+previewMove(s,a)
  if(a==='enter'||a==='leave') next.enrolled=a==='enter'
  if(a==='enter'&&next.journey&&!next.journey.university) next.journey={...next.journey,university:true}
  const project=build(next,builds)
  if(project) message=a==='code'&&project.released?project.receipt:project.receipt+' · '+message
  const result=apply(next,effect,message,a==='rest',nights)
  return trackMilestones(result,portfolio(result))
}

function build(s:Life,requested=0){
  const count=buildCount(s,requested)
  if(!count) return
  const i=s.active,p=projects[i],before=s.progress[i]
  s.progress=[...s.progress]
  s.progress[i]+=count
  if(s.progress[i]!==p.goal) return before?undefined:{released:false,receipt:p.name+' prototype'}
  const reputation=i===2?11:3
  s.reputation+=reputation
  s.trust++
  const open=projects.findIndex((project,j)=>s.progress[j]<project.goal)
  if(open>=0) s.active=open
  return {released:true,receipt:p.name+' released · '+p.reward+' · +1 trust · +'+reputation+' reputation'}
}

export function choose(s:Life,index:number,nights?:Overnight[]):Life{
  const event=pending(s)
  if(!event || (index!==0&&index!==1)) return s
  const c=event.choices[index]
  if(c.blocked) return s
  const next={...s,flags:{...s.flags,[event.id]:index}}
  let result=c.outcome
  const effect={...c.effect}
  if(c.chance){
    next.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0
    const prize=next.rng/4294967296<c.chance/100
    effect.reputation=prize?6:1
    result+=prize?' The jury picked your team!':' No prize, but the demo found a user.'
  }
  const resolved=apply(next,effect,result+' · '+describe(effect),false,nights)
  return trackMilestones(resolved,portfolio(resolved))
}

export function respond(s:Life,id:string,index:number,nights?:Overnight[]):Life{
  const invitation=opportunities(s).find(offer=>offer.id===id)
  const choice=invitation?.choices[index]
  if(!invitation||!choice||choice.blocked||!Number.isInteger(index)) return s
  const next={...s,opportunityHistory:{last:s.elapsed,answers:{...s.opportunityHistory.answers,[invitation.id]:index}}}
  const costs=describe(choice.effect)+describeBuilds(s,choice.builds)
  const project=build(next,choice.builds)
  const result=index===2?invitation.title+' declined':choice.outcome
  const resolved=apply(next,choice.effect,[result,costs,project?.receipt].filter(Boolean).join(' · '),false,nights)
  return trackMilestones(resolved,portfolio(resolved))
}

export const plans={
  balanced:['code','work'],community:['network','code'],build:['code','code'],
  classes:['campus','work'],language:['english','code'],shifts:['work','work']
} as const
export type Plan=keyof typeof plans
export function batch(s:Life,plan:Plan,days:number,nights?:Overnight[]){
  return planPreview(s,plan,days,nights).state
}
type Stop='requirement'|'complete'|'challenge'|'prototype'|'message'|'release'
export function planPreview(s:Life,plan:Plan,days:number,nights?:Overnight[]):{state:Life,stop:Stop}{
  if(!Object.hasOwn(plans,plan)||!Number.isInteger(days)||days<1||days>tuning.limit) return {state:s,stop:"requirement"}
  let next=s
  while(next.day<s.day+days){
    const today=next.day
    const openingBalance=next.money
    for(const a of [...plans[plan],'rest'] as const){
      if(next.day!==today) break
      const before=next
      const rule:Option=options(before)[a]
      const exhausted=before.energy+(rule.effect.energy??0)<0
      next=step(before,exhausted && !rule.requires && before.money+(rule.effect.money??0)>=0?'rest':a,nights)
      // Include earlier moves in this plan day, even when Rest closes it.
      if(nights && next.day!==today) nights.at(-1)!.credits+=before.money-openingBalance
      if(next===before) return {state:next,stop:'requirement'}
      if(finished(next)) return {state:next,stop:'challenge'}
      if(pending(next)) return {state:next,stop:'message'}
      if(portfolio(next)>portfolio(before)) return {state:next,stop:'release'}
      if(next.progress.some((n,i)=>n===1 && !before.progress[i])) return {state:next,stop:'prototype'}
    }
  }
  return {state:next,stop:'complete'}
}
