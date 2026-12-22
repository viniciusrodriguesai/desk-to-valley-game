import type { Route } from './career.ts'
import { backgrounds, origins, paths, type Character } from './game.ts'
import type { Life } from './life.ts'
import { validMilestones, type Milestone } from './milestones.ts'

export const challenges={
  fromZero:{title:'From Zero',rule:'Win after starting with low family income.'},
  selfTaught:{title:'Self-Taught Developer',rule:'Win without ever enrolling in university.'},
  futureFounder:{title:'Future Founder',rule:'Reach the Bay Area ending through the startup route.'},
  portfolioFirst:{title:'Portfolio First',rule:'Release two projects and present a release through a peer referral before winning.'},
  globalJourney:{title:'Global Journey',rule:'Move to the Bay Area from outside the United States and win.'},
  careerSwitch:{title:'Career Switch',rule:'Win by the other route from the latest finish in your history when you started.'},
} as const
type Challenge=keyof typeof challenges
type Finish={
  university:boolean|null, releases:number|null, milestones:Milestone[]|null, challenges:Challenge[]
}
export type Journey={
  id:string, university:boolean, previousRoute:Route|null, finish?:Finish
}
export type CompletedJourney=Finish & {
  id:string, name:string, residence:Character['residence'], income:Character['income'],
  path:Character['path'], route:Route, days:number, location:'bay'|'domestic'|'international'
}

const isRoute=(x:unknown):x is Route=>x==='employee'||x==='founder'
const count=(n:unknown,max=Number.MAX_SAFE_INTEGER)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=max
const validFinish=(f:Finish)=>!!f&&
  (f.university===null||typeof f.university==='boolean')&&
  (f.releases===null||count(f.releases,3))&&(f.milestones===null||validMilestones(f.milestones))&&
  Array.isArray(f.challenges)&&f.challenges.length<=Object.keys(challenges).length&&
  new Set(f.challenges).size===f.challenges.length&&f.challenges.every(id=>typeof id==='string'&&Object.hasOwn(challenges,id))

export function validJourney(j:Journey,s:Life){
  return !!j&&typeof j.id==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(j.id)&&
    typeof j.university==='boolean'&&(j.university||(s.character.path!=='university'&&!s.enrolled))&&
    (j.previousRoute===null||isRoute(j.previousRoute))&&
    (s.career.win?!!j.finish&&validFinish(j.finish)&&typeof j.finish.university==='boolean'&&
      j.finish.releases!==null&&j.finish.milestones!==null&&(!j.finish.university||j.university):j.finish===undefined)
}

export function validCompletedJourney(value:unknown):value is CompletedJourney{
  if(!value||typeof value!=='object') return false
  const r=value as CompletedJourney
  return typeof r.id==='string'&&r.id.length>0&&r.id.length<=64&&
    typeof r.name==='string'&&r.name.trim().length>0&&r.name.length<=30&&
    typeof r.residence==='string'&&Object.hasOwn(origins,r.residence)&&
    typeof r.income==='string'&&Object.hasOwn(backgrounds,r.income)&&paths.includes(r.path)&&
    isRoute(r.route)&&count(r.days)&&['bay','domestic','international'].includes(r.location)&&validFinish(r)
}

function finish(s:Life,route:Route,releases:number|null,university:boolean|null,milestones:Milestone[]|null):Finish{
  const previous=s.journey?.previousRoute
  const earned:Record<Challenge,boolean>={
    fromZero:s.character.income==='low',
    selfTaught:university===false,
    futureFounder:route==='founder',
    portfolioFirst:releases!==null&&releases>=2&&s.opportunityHistory.answers.warmIntro===0,
    globalJourney:!s.career.home&&s.character.residence!=='US',
    careerSwitch:!!previous&&previous!==route,
  }
  return {university,releases,milestones,challenges:(Object.keys(earned) as Challenge[]).filter(id=>earned[id])}
}

export function captureFinish(s:Life,releases:number):Life{
  if(!s.journey||!s.career.win) return s
  return {...s,journey:{...s.journey,finish:finish(s,s.career.win.route,releases,s.journey.university,[...s.milestones])}}
}

function legacyId(s:Life,route:Route,days:number){
  const {name,origin,residence,income,path,english,age}=s.character
  // Use stable profile values for old saves with reused seeds. The clear marker needs only this ID.
  const profile=JSON.stringify([name,origin,residence,income,path,english,age,s.career.home])
  let hash=2166136261
  for(let i=0;i<profile.length;i++) hash=Math.imul(hash^profile.charCodeAt(i),16777619)
  return `legacy-${s.seed}-${route}-${days}-${hash>>>0}`
}

export function completedJourney(s:Life,releases:number):CompletedJourney|null{
  const win=s.career.win
  if(!win) return null
  const {name,residence,income,path}=s.character
  const id=s.journey?.id??legacyId(s,win.route,win.elapsed)
  const university=path==='university'||(!win.continued&&s.enrolled)?true:null
  const recap=s.journey?.finish??finish(s,win.route,win.continued?null:releases,university,win.continued?null:[...s.milestones])
  return {...recap,id,name,residence,income,path,route:win.route,days:win.elapsed,
    location:s.career.home?'bay':residence==='US'?'domestic':'international'}
}
