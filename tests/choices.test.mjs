import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createGame, defaults} from '../src/simulation/game.ts'
import * as life from '../src/simulation/life.ts'
import {action, take} from '../src/simulation/career.ts'

const {begin, readLife, step, pending, focus, portfolio, opportunities, respond} = life
const start = (path='selfStudy',income='middle') => begin(createGame({...defaults,path,income}),27)
const active = (s,elapsed=7) => ({...s,day:elapsed+1,elapsed,flags:{peer:1,feedback:1}})
const ids = s => opportunities(s).map(offer => offer.id)

test('applied study, lighter follow-ups, coaching and breaks trade distinct resources',()=>{
  const s=start()
  const learn=step(s,'applied')
  assert.deepEqual([learn.skill,learn.english,learn.energy,learn.block],[2,1,67,1])
  assert.equal(step({...s,english:20},'applied').block,0)
  assert.equal(step(s,'coach'),s)
  const ready={...s,skill:10,trust:1,energy:45}
  const shift=step(ready,'work'),coach=step(ready,'coach')
  assert.deepEqual([shift.money-coach.money,coach.communication-shift.communication,shift.energy-coach.energy],[12,2,5])
  const follow=step(ready,'followup'),meet=step(ready,'network')
  assert.deepEqual([follow.energy-meet.energy,meet.communication-follow.communication],[9,1])
  const pause=step(ready,'break')
  assert.deepEqual([pause.day,pause.energy,pause.block,pause.money],[1,75,1,350])
  const last={...ready,block:2}
  assert.equal(step(last,'break'),last)
  assert.deepEqual([step(last,'rest').day,step(last,'rest').money],[2,338])
})

test('pair builds honor funds and trust, cap progress and grant one release',()=>{
  const s={...active(start('selfStudy','low')),skill:6,trust:2,money:9,progress:[5,0,0]}
  assert.equal(step(s,'pair'),s)
  const ready={...s,money:10}
  assert.equal(step({...ready,trust:1},'pair').block,0)
  const result=step(ready,'pair')
  assert.deepEqual([result.money,result.skill,result.communication,result.reputation,result.trust,result.active],[0,7,2,3,3,1])
  assert.deepEqual(result.progress,[6,0,0])
  assert.deepEqual(step(focus({...ready,progress:[0,0,0]},1),'pair').progress,[0,2,0])
  assert.equal(portfolio(result),1)
})

test('opportunities depend on path, build, contacts, and career evidence and stay optional',()=>{
  assert.deepEqual(ids(start()),[])
  const early=active(start(),1)
  assert.deepEqual(ids(early),['codeCircle'])
  assert.deepEqual(ids(active(start('university'),1)),['campusClinic'])
  assert.deepEqual(ids(active(start('work'),1)),['codeCircle'])
  const ready={...active(start()),skill:14,trust:3,progress:[6,2,0],active:1}
  assert.deepEqual(new Set(ids(ready)),new Set(['codeCircle','mentor','hackSprint','collaboration','freelance','warmIntro','mockInterview']))
  assert.equal(pending(ready),null)
  assert.notEqual(step(ready,'work'),ready)
  assert.ok(ids(take(ready,'stock')).includes('userCalls'))
  assert.ok(ids({...take(ready,'stock'),career:{...ready.career,problem:'stock',mvp:true}}).includes('demoNight'))
  assert.deepEqual(ids({...ready,flags:{}}),[])
})

test('a collaboration can finish a project and pays out exactly once',()=>{
  const s={...active(start()),trust:2,skill:6,progress:[5,0,0]}
  const paired=respond(s,'collaboration',0)
  const reviewed=respond(s,'collaboration',1)
  assert.deepEqual([portfolio(paired),paired.active,paired.trust,paired.reputation],[1,1,4,3])
  assert.deepEqual([portfolio(reviewed),reviewed.skill,reviewed.communication],[0,9,1])
  assert.equal(respond(paired,'collaboration',0),paired)
  assert.equal(respond(s,'collaboration',-1),s)
  assert.equal(respond(s,'fake',0),s)
})

test('declining is free, holds new offers for three days and survives reload',()=>{
  const s={...active(start(),4),trust:1,skill:6}
  const declined=respond(s,'mentor',2)
  assert.notEqual(declined,s)
  assert.deepEqual([declined.energy,declined.money,declined.block],[s.energy,s.money,s.block])
  const loaded=readLife(JSON.stringify(declined))
  assert.deepEqual(loaded,declined)
  assert.deepEqual(ids(loaded),[])
  const afterTwo=step(step(loaded,'rest'),'rest')
  assert.deepEqual(ids(afterTwo),[])
  const afterThree=step(afterTwo,'rest')
  assert.ok(ids(afterThree).includes('hackSprint'))
  assert.ok(!ids(afterThree).includes('mentor'))
  assert.equal(respond(afterThree,'mentor',0),afterThree)
})

test('a historical save keeps progression and can earn new opportunities',()=>{
  const s={...active(start()),money:17,trust:3,skill:11}
  const {opportunityHistory,...historical}=s
  const migrated=readLife(JSON.stringify(historical))
  assert.deepEqual(migrated,s)
  assert.ok(ids(migrated).includes('mentor'))
  for(const history of [{last:9,answers:{mentor:0}},{last:4,answers:{mentor:3}},{last:4,answers:{unknown:1}}])
    assert.equal(readLife(JSON.stringify({...s,opportunityHistory:history})),null)
})

test('limited cash and energy block paid opportunities while free work can rebuild a cushion',()=>{
  const poor={...active(start('university','low')),money:0,skill:8}
  const rich={...active(start('university','high')),skill:8}
  assert.equal(respond(poor,'campusClinic',0),poor)
  const tired={...rich,energy:14}
  assert.equal(respond(tired,'campusClinic',0),tired)
  assert.deepEqual([respond(rich,'campusClinic',0).money,respond(rich,'campusClinic',0).skill],[1184,13])
  assert.equal(respond(poor,'campusClinic',1).money,0)
  const contract=respond(poor,'freelance',0)
  assert.deepEqual([contract.money,contract.energy,contract.block],[54,68,1])
  const nights=[]
  const rested=life.respond({...poor,block:1},'freelance',0,nights)
  assert.deepEqual([rested.money,rested.energy,nights[0].bill,nights[0].credits],[42,100,12,54])
})

test('career opportunities improve readiness but titles and relocation still require the existing gates',()=>{
  const s={...active(start()),skill:14,trust:3,progress:[6,0,0],active:1}
  const referral=respond(s,'warmIntro',0)
  assert.ok(referral.reputation>s.reputation && referral.communication>s.communication)
  assert.ok(action(referral,'employee0').blocked)
  assert.match(action(referral,'moveEmployee').blocked,/offer/i)
  const discovery=respond(take(s,'stock'),'userCalls',0)
  assert.ok(discovery.trust>s.trust)
  assert.equal(discovery.career.mvp,false)
  assert.match(action(discovery,'founder0').blocked,/Validate your MVP/)
  assert.match(action(discovery,'moveFounder').blocked,/offer/i)
})

test('founder invitations offer a cofounder connection or a stipend while validation stays separate',()=>{
  const s={...active(start('selfStudy','low')),skill:30,trust:1}
  const idea=take(s,'stock')
  assert.equal(take(idea,'partner'),idea)
  const conversation=respond(idea,'userCalls',0)
  const partner=take(conversation,'partner')
  assert.ok(partner.career.partner)
  assert.equal(action(partner,'mvp').effect.money,-23)
  const product=step(take(idea,'mvp'),'rest')
  const demo=respond(product,'demoNight',0)
  const stipend=respond(product,'demoNight',1)
  assert.deepEqual([demo.reputation,stipend.money-product.money],[7,35])
  for(const result of [demo,stipend]){
    assert.equal(result.career.proof,null)
    assert.match(action(result,'founder0').blocked,/Validate your MVP/)
  }
})
