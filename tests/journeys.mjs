import {compare,stats} from './policies.mjs'
import {pending,portfolio,batch,step,choose,finished} from '../src/simulation/life.ts'
import {action,take} from '../src/simulation/career.ts'
import assert from 'node:assert/strict'

export function decide(s,route){
  const c=s.career,a=c.applications
  const e=pending(s)
  if(e) return ['choice',e.choices[0].blocked?1:0]
  if(route==='repeat') return ['plan','balanced']
  const founder=route==='founder'
  if(a[route]?.accepted){
    const move=founder?'moveFounder':'moveEmployee'
    return action(s,move).blocked?['plan','shifts']:['career',move]
  }
  if(s.energy<30) return ['move','rest']
  if(s.money<100) return ['plan','shifts']
  if(s.english<(founder?8:12)) return ['plan','language']
  if(s.communication<8) return ['plan','community']
  if(s.skill<(founder?30:24)) return ['plan','build']
  if(founder){
    if(!c.problem) return ['career','stock']
    if(!c.partner&&s.trust>=3) return ['career','partner']
    if(!c.mvp) return ['career','mvp']
    if(!c.proof) return ['career','trial']
  }else{
    if(!a.remote) return ['career','remote0']
    if(portfolio(s)<2) return ['plan','build']
  }
  if(a[route]&&s.communication<20) return ['move','network']
  return ['career',route+(founder?'0':'1')]
}
export function advance(s,[kind,key]){
  if(kind==='plan') return batch(s,key,7)
  if(kind==='choice') return choose(s,key)
  if(kind==='move') return step(s,key)
  return take(s,key)
}
if(process.argv[2]?.endsWith('routes.json')) compare((s,policy)=>{
  const route={repeat:'repeat',language:'employee',people:'founder'}[policy]
  let n=0
  while(!finished(s)&&n++<100){
    const command=decide(s,route),next=advance(s,command)
    assert.notEqual(next,s,JSON.stringify([command,s]))
    s=next
  }
  assert.ok(finished(s))
  return {...stats(s),route:s.career.win?.route??'none',attempts:s.career.applications[route]?.attempts??0}
})
