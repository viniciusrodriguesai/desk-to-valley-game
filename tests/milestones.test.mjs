import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createGame, defaults} from '../src/simulation/game.ts'
import {take} from '../src/simulation/career.ts'
import {begin, choose, opportunities, readLife, respond, step} from '../src/simulation/life.ts'
import {createPractice, practiceLife} from '../src/simulation/practice.ts'

const start=(profile={})=>begin(createGame({...defaults,...profile}),27)
const ready=(s)=>({...s,day:8,elapsed:7,flags:{peer:1,feedback:1}})

test('a finished release earns shared recognition only once',()=>{
  const s={...ready(start({income:'low'})),progress:[4,0,0]}
  const building=step(s,'code')
  assert.deepEqual(building.milestones,[])
  const release=step(building,'code')
  assert.ok(release.milestones.includes('release'))
  assert.deepEqual(release.progress,[6,0,0])
  const next=step(release,'rest')
  assert.equal(next.milestones.filter(id=>id==='release').length,1)
  assert.deepEqual(readLife(JSON.stringify(next)),next)
})

test('B1 recognizes acquired English across incomes without awarding starting proficiency or ordinary shifts',()=>{
  for(const income of ['low','middle','high']){
    const s={...ready(start({income})),english:7}
    assert.ok(!step(s,'work').milestones.includes('paidCraft'))
    assert.ok(step(s,'applied').milestones.includes('english'))
    assert.ok(step({...s,skill:10},'coach').milestones.includes('paidCraft'))
    assert.ok(!step(start({income,english:'fluent'}),'study').milestones.includes('english'))
  }
})

test('presenting a release grants a single endorsement under existing Inbox gates',()=>{
  const s={...ready(start()),progress:[6,0,0],active:1,trust:3,skill:14}
  assert.ok(opportunities(s).some(o=>o.id==='warmIntro'&&o.choices[0].effect.reputation===6))
  const result=respond(s,'warmIntro',0)
  assert.ok(result.milestones.includes('peerReview'))
  assert.equal(result.reputation-s.reputation,6)
  assert.equal(result.money,s.money)
  assert.equal(take(result,'employee0'),result)
  assert.equal(respond(result,'warmIntro',0),result)
  const loaded=readLife(JSON.stringify(result))
  assert.equal(respond(loaded,'warmIntro',0),loaded)
  assert.deepEqual(opportunities(loaded),[])
  assert.ok(!respond(s,'warmIntro',2).milestones.includes('peerReview'))
  assert.ok(!respond(s,'warmIntro',1).milestones.includes('peerReview'))
})

test('employment milestones distinguish an interview, an offer and actual relocation',()=>{
  const s={...ready(start({income:'high',residence:'US'})),skill:65,english:12,
    communication:8,progress:[6,18,0],active:2}
  const rejected=take({...s,rng:1024},'employee0')
  assert.ok(rejected.milestones.includes('interview'))
  assert.ok(!rejected.milestones.includes('jobOffer'))
  const offered=take(s,'employee0')
  assert.ok(offered.milestones.includes('jobOffer'))
  assert.ok(!offered.milestones.includes('arrival'))
  assert.equal(take({...offered,money:239},'moveEmployee').money,239)
  const moved=take(offered,'moveEmployee')
  assert.equal(moved.career.win.route,'employee')
  assert.ok(moved.milestones.includes('arrival'))
  assert.ok(!moved.milestones.includes('foundryInvite'))
})

test('founder milestones follow partnership, build, user evidence, invitation and physical arrival',()=>{
  const s={...ready(start()),skill:30,english:8,communication:8,trust:3,money:800}
  const partner=take(take(s,'stock'),'partner')
  assert.ok(partner.milestones.includes('cofounder'))
  const product=step(take(partner,'mvp'),'rest')
  assert.ok(product.milestones.includes('mvp'))
  assert.ok(!product.milestones.includes('validated'))
  const demo=respond(product,'demoNight',0)
  assert.ok(demo.milestones.includes('demo'))
  assert.equal(demo.reputation-product.reputation,7)
  assert.equal(take(demo,'founder0'),demo)
  const proved=take(demo,'trial')
  assert.ok(proved.milestones.includes('validated'))
  const offered=take(proved,'founder0')
  assert.ok(offered.milestones.includes('foundryInvite'))
  assert.ok(!offered.milestones.includes('arrival'))
  const afterHackathon=choose(offered,1)
  assert.equal(take({...afterHackathon,money:499},'moveFounder').career.win,null)
  assert.ok(take(afterHackathon,'moveFounder').milestones.includes('arrival'))
  assert.ok(!offered.milestones.includes('interview'))
})

test('old saves recognize reliable evidence without repeating reputation or guessing from wealth',()=>{
  const s={...ready(start({income:'high'})),progress:[6,0,0],active:1,trust:3,
    opportunityHistory:{last:7,answers:{warmIntro:0}},reputation:4}
  const {milestones,...old}=s
  const loaded=readLife(JSON.stringify(old))
  assert.ok(loaded.milestones.includes('release'))
  assert.ok(loaded.milestones.includes('peerReview'))
  assert.ok(!loaded.milestones.includes('paidCraft'))
  assert.equal(loaded.reputation,4)
  assert.equal(respond(loaded,'warmIntro',0),loaded)
  assert.deepEqual(readLife(JSON.stringify(loaded)),loaded)
  assert.equal(readLife(JSON.stringify({...loaded,milestones:['release','release']})),null)
  assert.equal(readLife(JSON.stringify({...loaded,milestones:['unknown']})),null)
})

test('all 36 practice lessons leave the real journey and its rewards alone',()=>{
  const live=step({...ready(start()),skill:10},'coach')
  const original=JSON.stringify(live)
  const practice=createPractice()
  while(practice.target) practice.execute(practice.target)
  assert.equal(practice.total,36)
  assert.deepEqual(practice.state.milestones,[])
  assert.deepEqual(practiceLife().milestones,[])
  assert.equal(JSON.stringify(live),original)
})
