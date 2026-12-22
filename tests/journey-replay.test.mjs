import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame, defaults} from '../src/simulation/game.ts'
import * as life from '../src/simulation/life.ts'
import {take} from '../src/simulation/career.ts'
import {createPractice} from '../src/simulation/practice.ts'
import * as replay from '../src/simulation/journeys.ts'
import * as archive from '../src/journeyHistory.ts'

const base=(profile={})=>createGame({...defaults,...profile})
const recapOf=s=>replay.completedJourney(s,life.portfolio(s))
const reload=s=>life.readLife(JSON.stringify(s))
const newRun=(id='first',profile={},seed=27,previous=null,bay=false)=>
  life.beginJourney(base(profile),seed,bay,id,previous)
const ready=(s,route)=>({
  ...s,skill:80,communication:16,english:12,reputation:12,trust:4,
  progress:[6,18,0],active:2,flags:{...s.flags,feedback:0},money:900,
  career:{...s.career,...(route==='founder'?{problem:'stock',mvp:true,proof:'trial'}:{})}
})
function win(s,route){
  const offer=take(ready(s,route),route+'0')
  assert.equal(offer.career.applications[route]?.accepted,true)
  if(!s.career.home) assert.equal(offer.career.win,null)
  return s.career.home?offer:take(offer,route==='employee'?'moveEmployee':'moveFounder')
}

test('both arrivals recognize optional challenges from committed actions and freeze the recap',()=>{
  let s=newRun('first',{income:'low'},27,'founder')
  assert.equal(recapOf(s),null)
  // Make the portfolio presentation eligible without pre-answering it.
  s={...ready(s,'employee'),day:7,elapsed:6,flags:{feedback:0,peer:1}}
  s=life.respond(s,'warmIntro',0)
  assert.equal(s.reputation,18)
  const employee=win(s,'employee')
  const recap=recapOf(reload(employee))
  assert.equal(recap.route,'employee')
  assert.equal(recap.days,7)
  assert.deepEqual(recap.challenges,['fromZero','selfTaught','portfolioFirst','globalJourney','careerSwitch'])
  assert.ok(recap.milestones.includes('arrival'))
  const continued=life.continueLife(employee)
  assert.deepEqual(recapOf(reload(life.step(continued,'enter'))),recap)

  let educated=newRun('second',{residence:'US',path:'work'},27,'founder',true)
  educated=life.step(life.step(educated,'enter'),'leave')
  const founder=recapOf(reload(win(educated,'founder')))
  assert.equal(founder.location,'bay')
  assert.equal(founder.university,true)
  assert.deepEqual(founder.challenges,['futureFounder'])
  const withdrew=life.step(newRun('third',{path:'university'}),'leave')
  assert.ok(!recapOf(win(withdrew,'employee')).challenges.includes('selfTaught'))
})

test('historical finishes import only facts available for that point in time',()=>{
  const old=win(life.begin(base({income:'low'}),27),'employee')
  const recap=recapOf(reload(old))
  assert.equal(recap.university,null)
  assert.equal(recap.releases,2)
  assert.deepEqual(recap.challenges,['fromZero','globalJourney'])
  const continued=life.continueLife(old)
  const later=recapOf(reload(continued))
  assert.equal(later.id,recap.id)
  assert.equal(later.releases,null)
  assert.equal(later.milestones,null)
})

test('history imports once across reloads and new runs, stays bounded and clears without reimport',()=>{
  let value=null
  const storage={getItem:()=>value,setItem:(_key,next)=>{value=next}}
  const open=()=>archive.journeyHistory(()=>storage)
  const old=win(life.begin(base(),27),'employee')
  open().record(old)
  open().record(reload(life.continueLife(old)))
  const fresh=newRun('next',{income:'high'})
  open().record(fresh)
  assert.equal(open().list().length,1)
  assert.equal(fresh.money,1200)
  assert.equal(fresh.reputation,0)
  assert.deepEqual(fresh.milestones,[])
  for(let i=0;i<22;i++) open().record(win(newRun('run-'+i),'founder'))
  assert.equal(open().list().length,20)
  const last=win(newRun('run-21'),'founder')
  assert.equal(open().list()[0].id,'run-21')
  open().clear(last)
  open().record(reload(last))
  assert.deepEqual(open().list(),[])
  open().record(win(newRun('next'),'employee'))
  assert.equal(open().list().length,1)
})

test('corrupt and unavailable storage preserve play and keep volatile records readable',()=>{
  for(const raw of ['{','{"version":1,"entries":[null,{"id":"fake","route":"founder"}]}']){
    let value=raw
    const history=archive.journeyHistory(()=>({getItem:()=>value,setItem:(_key,next)=>{value=next}}))
    assert.deepEqual(history.list(),[])
    history.record(win(newRun(),'founder'))
    assert.equal(history.list().length,1)
  }
  for(const access of [()=>{throw Error('blocked')},()=>({getItem:()=>null,setItem:()=>{throw Error('quota')}})]){
    const history=archive.journeyHistory(access)
    const s=win(newRun(),'founder')
    history.record(s)
    assert.equal(history.list()[0].route,'founder')
    assert.equal(history.persistent(),false)
    history.clear(s)
    history.record(s)
    assert.deepEqual(history.list(),[])
  }
})

test('Alex practice has no tracked journey or history side effects',()=>{
  const practice=createPractice()
  assert.equal(practice.state.journey,undefined)
  let writes=0
  const history=archive.journeyHistory(()=>({getItem:()=>null,setItem:()=>{writes++}}))
  history.record(practice.state)
  assert.equal(writes,0)
  assert.deepEqual(history.list(),[])
})

test('invitation opening dates vary by seed, survive reload and preserve response rules',()=>{
  const waiting=(seed,day,path='selfStudy',tracked=true)=>{
    const s=tracked?newRun('timing',{path},seed):life.begin(base({path}),seed)
    return {...s,day,elapsed:day-1,flags:{peer:1}}
  }
  const has=(s,id)=>life.opportunities(s).some(o=>o.id===id)
  const seeds=[27,2026,1024,7199,11111,32,96,284]
  const openings=seeds.map(seed=>[2,3,4].find(day=>has(waiting(seed,day),'codeCircle')))
  assert.ok(new Set(openings).size>1)
  assert.ok(openings.every(day=>day>=2&&day<=4))
  const s=waiting(27,4)
  assert.deepEqual(life.opportunities(reload(s)),life.opportunities(s))
  assert.ok(!has(waiting(27,4,'university'),'codeCircle'))
  assert.ok(has(waiting(27,4,'university'),'campusClinic'))
  assert.ok(has(waiting(27,2,'selfStudy',false),'codeCircle'))
  const answered=life.respond(s,'codeCircle',0)
  assert.equal(answered.skill,4)
  assert.equal(life.respond(reload(answered),'codeCircle',0).skill,4)
  for(const delta of [0,1,2,3]){
    const later={...answered,skill:8,day:s.day+delta,elapsed:s.elapsed+delta}
    assert.ok(!has(later,'codeCircle'))
    if(delta<3) assert.deepEqual(life.opportunities(later),[])
    else assert.ok(has(later,'freelance'))
  }
})
