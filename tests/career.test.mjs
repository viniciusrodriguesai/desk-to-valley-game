import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,defaults} from '../src/simulation/game.ts'
import * as life from '../src/simulation/life.ts'
const fresh=(seed=27,character={},bay=false)=>life.begin(createGame({...defaults,...character}),seed,bay)
const reload=s=>life.readLife(JSON.stringify(s))
const ready=(seed,character,bay)=>({...fresh(seed,character,bay),skill:80,communication:16,english:12,
  reputation:12,trust:4,progress:[6,18,0],active:2,flags:{feedback:0},money:900})
test('FAST 02 progress and pending messages migrate without inferring Bay residence',()=>{
  const {career,...old}=ready(27,{residence:'US'})
  old.flags={}
  const s=reload(old)
  assert.equal(s?.career?.home,false)
  assert.equal(s.career.win,null)
  assert.equal(life.pending(s).id,'feedback')
  assert.deepEqual({...s,career:undefined},{...old,career:undefined})
  assert.deepEqual(reload(s),s)
})
test('only explicit Bay residence in the US satisfies location, regardless of origin',()=>{
  assert.equal(fresh(27,{origin:'IN',residence:'US'},true).career?.home,true)
  assert.equal(fresh(27,{origin:'US'},true).career.home,false)
  assert.equal(fresh(27,{origin:'US',residence:'US'}).career.home,false)
})
test('invalid career versions, impossible moves and missing evidence cannot win on load',()=>{
  const s=fresh()
  for(const patch of [{version:99},{home:true},{proof:'pilot'},{partner:true},{mvp:true},
    {win:{route:'employee',elapsed:0,continued:false}},{applications:{fake:{accepted:true}}}]){
    assert.equal(reload({...s,career:{...s.career,...patch}}),null)
  }
})

import * as jobs from '../src/simulation/career.ts'
const {take}=jobs
const result=(s,role)=>s.career.applications[role]
test('interviews display the current employer and retain the original application key on reload',()=>{
  for(const [role,name] of [['local','AlderPivot'],['remote','BrackenSpoke'],['employee','LarkSpline']]){
    const s=take(ready(),role+'0')
    assert.equal(s.journal.at(-1).split(' · ')[1],name)
    assert.equal(result(reload(s),role).attempts,1)
  }
})
test('each interview requires its own preparation, and paid local work needs no English',()=>{
  for(const [key,patch] of [['local0',{skill:0}],['remote0',{english:0}],['employee0',{communication:0}],
    ['employee0',{progress:[6,1,0]}],['employee0',{english:8}],['employee0',{skill:12}]]){
    const s={...ready(),...patch}
    assert.equal(take(s,key),s)
  }
  const local=take({...ready(),english:0},'local0')
  assert.ok(result(local,'local')?.accepted)
  assert.ok(life.step(local,'work').money>life.step(ready(),'work').money)
  assert.equal(local.career.win,null)
})
test('remote work improves paid shifts but never authorizes relocation or wins even from the Bay',()=>{
  for(const home of [false,true]){
    const s=ready(27,{residence:'US'},home)
    const r=take(s,'remote0')
    assert.ok(result(r,'remote')?.accepted)
    assert.ok(life.step(r,'work').money>life.step(s,'work').money)
    assert.equal(take(r,'moveEmployee'),r)
    assert.equal(r.career.win,null)
  }
})
test('seeded rejection costs time, survives reload and permits improved reapplication',()=>{
  const s=ready(1800)
  const no=take(s,'employee0')
  assert.equal(result(no,'employee')?.accepted,false)
  assert.deepEqual(take(reload(s),'employee0'),no)
  assert.equal(no.block,1)
  assert.match(no.journal.at(-1),/network|release|communication/i)
  const retry=take(life.step(reload(no),'network'),'employee1')
  assert.equal(result(retry,'employee').attempts,2)
  assert.ok(result(retry,'employee').accepted)
  assert.equal(retry.career.win,null)
})
test('interview responses use different evidence and a referral helps',()=>{
  const s={...ready(),communication:8,skill:95,trust:1}
  const odds=(s,key)=>jobs.action(s,key).chance
  assert.ok(odds(s,'employee0')>odds(s,'employee1'))
  assert.ok(odds({...s,flags:{...s.flags,referral:0}},'employee1')>odds(s,'employee1'))
})
test('tourism and an offer still require a funded move, then continuation keeps progress',()=>{
  const s=ready(27,{origin:'US',residence:'BR'})
  const visit=take(s,'visit')
  assert.ok(visit.career.visited)
  assert.equal(visit.career.win,null)
  assert.equal(take(visit,'moveEmployee'),visit)
  const offered=take(visit,'employee0')
  assert.ok(result(offered,'employee').accepted)
  assert.equal(offered.career.win,null)
  let poor={...offered,money:0}
  assert.equal(take(poor,'moveEmployee'),poor)
  for(let i=0;i<24&&poor.money<500;i++) poor=life.pending(poor)?life.choose(poor,1):life.step(poor,poor.energy<25?'rest':'work')
  const won=take(poor,'moveEmployee')
  assert.equal(won.career.win?.route,'employee')
  assert.ok(won.money<poor.money)
  assert.deepEqual(reload(won),won)
  assert.equal(life.step(won,'rest'),won)
  const after=life.continueLife(won)
  assert.equal(life.step(after,'rest').day,won.day+1)
  assert.equal(take(after,'moveEmployee'),after)
  assert.deepEqual(reload(after),after)
})
test('resident self-taught employee needs an offer but no second move',()=>{
  const s={...ready(27,{origin:'KR',residence:'US'},true),money:0}
  assert.equal(s.career.win,null)
  const won=take(s,'employee0')
  assert.equal(won.career.win?.route,'employee')
  assert.equal(won.money,0)
  assert.equal(won.enrolled,false)
})
test('routine alone never earns an offer, and career actions respect messages and day 100',()=>{
  let s=fresh()
  for(let i=0;i<80&&!life.finished(s);i++){
    if(life.pending(s)) assert.equal(take(s,'visit'),s)
    s=life.pending(s)?life.choose(s,1):life.batch(s,'balanced',7)
  }
  assert.equal(s.elapsed,100)
  assert.deepEqual(s.career.applications,{})
  assert.equal(take(s,'visit'),s)
  assert.ok(take(life.continueLife(s),'visit').career.visited)
})
test('problem choice changes MVP requirements and expense, with no overdraft or duplicate build',()=>{
  const s={...ready(),skill:20}
  const stock=take(s,'stock'),swap=take(s,'swap')
  assert.equal(swap.career.problem,'swap')
  assert.equal(take(stock,'mvp'),stock)
  const poor={...swap,money:94}
  assert.equal(take(poor,'mvp'),poor)
  const built=take(swap,'mvp')
  assert.ok(built.career.mvp)
  assert.equal(built.money,805)
  assert.equal(take(built,'mvp'),built)
  assert.equal(take(built,'stock'),built)
})
const build=s=>take(take(s,'stock'),'mvp')
test('code cannot replace real users, and trial and paid pilot trade skill against cash',()=>{
  const s=ready()
  assert.equal(take(s,'trial'),s)
  const built=build(s)
  const coded=life.step(built,'code')
  assert.equal(take(coded,'founder0'),coded)
  const quiet={...built,communication:0}
  assert.equal(take(quiet,'trial'),quiet)
  const pilot=take(quiet,'pilot')
  assert.equal(pilot.career.proof,'pilot')
  assert.ok(pilot.money<quiet.money)
  const trial=take(built,'trial')
  assert.equal(trial.career.proof,'trial')
  assert.equal(trial.money,built.money)
  assert.equal(take(trial,'pilot'),trial)
  assert.deepEqual(reload(trial),trial)
})
test('trusted contacts can join and share MVP costs, introductions alone are insufficient',()=>{
  const s=take(ready(),'stock')
  const stranger={...s,trust:1}
  assert.equal(take(stranger,'partner'),stranger)
  const partner=take(s,'partner')
  assert.ok(partner.career.partner)
  assert.ok(take(partner,'mvp').money>take(s,'mvp').money)
  assert.deepEqual(reload(partner),partner)
})
test('a solo founder can pitch again after rejection and relocate on the invitation',()=>{
  const s=take(build(ready(1800)),'trial')
  const no=take(s,'founder1')
  assert.equal(result(no,'founder')?.accepted,false)
  assert.match(no.journal.at(-1),/Copper Skylark Foundry.*(trial|users|network)/i)
  const better=life.step(reload(no),'network')
  const offer=take(better,'founder0')
  assert.equal(result(offer,'founder').attempts,2)
  assert.ok(result(offer,'founder').accepted)
  assert.equal(offer.career.win,null)
  assert.equal(take(offer,'moveEmployee'),offer)
  const won=take(offer,'moveFounder')
  assert.equal(won.career.win?.route,'founder')
  assert.deepEqual(reload(won),won)
})
test('changing direction keeps validated evidence and the chosen offer determines the route',()=>{
  const s=take(build(ready(2026)),'pilot')
  const employee=take(s,'employee0')
  assert.equal(employee.career.proof,'pilot')
  const both=take(employee,'founder1')
  assert.ok(result(both,'founder')?.accepted)
  assert.equal(take(both,'moveEmployee').career.win?.route,'employee')
  assert.equal(take(both,'moveFounder').career.win?.route,'founder')
})

for(const [residence,cost] of [['BR',500],['US',240]]){
  for(const [route,move] of [['employee','moveEmployee'],['founder','moveFounder']]){
    test(`${route} relocation from ${residence} requires the offer and exactly ${cost} credits`,()=>{
      const start=ready(27,{origin:'IN',residence})
      assert.equal(take(start,move),start)
      const applicant=route==='founder'?take(build(start),'trial'):start
      const offer=take(applicant,route+'0')
      assert.equal(result(offer,route)?.accepted,true)
      assert.equal(offer.career.win,null)
      const morning=offer.block?life.step(offer,'rest'):offer

      for(const balance of [cost-1,cost,cost+1]){
        const saved={...morning,money:balance}
        const state=reload(saved)
        assert.deepEqual(state,saved)
        const decision=jobs.action(state,move)
        const next=take(state,move)
        if(balance<cost){
          assert.match(decision.blocked,/Earn 1 more credits/)
          assert.equal(next,state)
        }else{
          assert.equal(decision.blocked,'')
          assert.equal(next.money,balance-cost)
          assert.equal(next.block,1)
          assert.equal(next.career.win?.route,route)
          assert.deepEqual(reload(next),next)
        }
        assert.equal(decision.effect.money,-cost)
      }
    })
  }
}
test('victory on the last block of day 100 takes precedence and continuing beyond day 100 reloads',()=>{
  const offer=take(ready(),'employee0')
  const last={...offer,money:500,block:2,elapsed:99,day:100,
    flags:{peer:0,hack:0,family:0,rejection:0,workshop:0,referral:0,showcase:0,feedback:0}}
  const nights=[]
  const won=take(last,'moveEmployee',nights)
  assert.equal(won.career.win?.elapsed,100)
  assert.equal(won.money,0)
  assert.deepEqual(nights.map(({bill,chores,credits})=>({bill,chores,credits})),[{bill:0,chores:15,credits:-500}])
  assert.ok(life.finished(won))
  const later=life.step(life.continueLife(won),'rest')
  assert.equal(later.elapsed,101)
  assert.deepEqual(reload(later),later)
})
test('an offer without qualifying evidence cannot be injected into an otherwise valid save',()=>{
  const offered=take(ready(),'employee0')
  for(const patch of [{progress:[0,0,0]},{skill:1},{english:0},{communication:0}])
    assert.equal(reload({...offered,...patch}),null)
})
test('a declined pitch identifies the weak point of the chosen approach',()=>{
  const s=take(build(ready(1800)),'trial')
  const story=take(s,'founder0'),rollout=take(s,'founder1')
  assert.match(story.journal.at(-1),/unclear|uncertain|confidence/i)
  assert.match(rollout.journal.at(-1),/capacity|scale|reach/i)
})
test('one partner cannot retroactively cut expenses after the MVP ships',()=>{
  const s=build(ready())
  assert.doesNotMatch(jobs.action(s,'partner').detail,/split/i)
  assert.equal(take(s,'partner').money,s.money)
})
test('invalid commands, busy days and low energy do not spend credits, time or a random draw',()=>{
  for(const [s,key] of [[ready(),'employee2'],[ready(),null],[ready(),'fake0'],[{...ready(),energy:14},'employee1'],
    [{...ready(),flags:{}},'local0'],[{...ready(),money:10},'visit']]) assert.equal(take(s,key),s)
})
