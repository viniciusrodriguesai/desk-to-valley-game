import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createGame, defaults, act } from '../src/simulation/game.ts'
const file=new URL('../src/simulation/life.ts',import.meta.url)
const life=existsSync(file)?await import(file.href):{}
const legacy=(patch={})=>createGame({...defaults,...patch})
function start(patch={},seed=27){
  const s=life.begin?.(legacy(patch),seed)
  assert.ok(s,'a life simulation must start from a FAST 01 character')
  return s
}
const {step,choose,pending,batch,readLife}=life
test('a saved project selection builds the matching prototype after reload',()=>{
  for(const [index,name] of ['LadleWisp','DuskHitch','MendPerch'].entries()){
    const saved=JSON.stringify(life.focus(start(),index))
    const next=step(readLife(saved),'code')
    assert.equal(next.progress[index],1)
    assert.equal(next.journal.at(-1).split(' · ')[1],name+' prototype')
  }
})
test('a study block, code block and shift bill one evening once',()=>{
  const a=step?.(life.begin?.(legacy(),27),'study')
  assert.deepEqual([a?.day,a?.block,a?.energy,a?.skill],[1,1,80,1])
  const b=step(a,'code')
  assert.deepEqual([b.day,b.block,b.energy,b.skill,b.progress],[1,2,40,4,[1,0,0]])
  const c=step(b,'work')
  assert.deepEqual([c.day,c.block,c.money,c.energy],[2,0,350+32-12,75])
})
test('invalid actions never mutate, overdraft or spend a block',()=>{
  const s=Object.freeze({...start(),energy:0,money:0})
  for(const a of ['work','code','study','campus','enter','leave','constructor','fly']) assert.equal(step(s,a),s)
  const rested=step({...s,money:12},'rest')
  assert.equal(rested.energy,100)
  assert.ok(step(rested,'work').money>0)
})
test('weekly support and time vary by income without changing ability',()=>{
  for(const [income,blocks,money] of [['low',2,21],['middle',3,366],['high',3,1416]]){
    const s=start({income})
    assert.equal(life.blocks(s),blocks)
    assert.equal(step({...s,day:7,elapsed:6,flags:{peer:1},money:s.money-72},'rest').money,money)
  }
})
test('enrollment opens labs, withdrawal preserves skills and returning is possible',()=>{
  const s=start()
  assert.equal(step(s,'campus'),s)
  const enrolled=step(s,'enter')
  assert.equal(enrolled.money,290)
  const lab=step(enrolled,'campus')
  assert.deepEqual([lab.skill,lab.communication,lab.money],[4,2,282])
  const left=step(lab,'leave')
  assert.equal(left.skill,4)
  assert.equal(step(left,'campus'),left)
  assert.equal(step(left,'enter').enrolled,true)
  assert.equal(start({path:'university'}).enrolled,true)
})
test('English gains from A1 while fluent players can spend that block elsewhere',()=>{
  const s=start({origin:'US'})
  assert.equal(life.level(s),'A1')
  assert.equal(step(s,'english').english,1)
  const f=start({origin:'IN',english:'fluent'})
  assert.equal(life.level(f),'C2')
  assert.equal(step(f,'english'),f)
})
test('a prototype stops the preview and critique interrupts the next batch',()=>{
  const s=start()
  const plan=batch(s,'build',7)
  assert.equal(s.progress[0],0)
  assert.deepEqual(plan.progress,[1,0,0])
  assert.match(plan.journal.at(-1),/prototype/i)
  const critique=batch(plan,'build',7)
  assert.equal(pending(critique).id,'feedback')
  assert.equal(step(critique,'rest'),critique)
  assert.equal(batch(critique,'build',7),critique)
  const pair=choose(critique,0), solo=choose(critique,1)
  assert.ok(pair.trust>solo.trust)
  assert.ok(solo.skill>pair.skill)
  assert.equal(choose(pair,0),pair)
  assert.deepEqual(readLife(JSON.stringify(pair)),pair)
  assert.equal(batch(s,'build',999),s)
})
test('release benefits and a referral depend on contributions, not introductions alone',()=>{
  const s={...start(),flags:{feedback:1,peer:1,hack:1,family:1,rejection:1,workshop:1},elapsed:65,day:66}
  assert.equal(pending({...s,trust:6}),null)
  assert.equal(pending({...s,progress:[6,0,0]}),null)
  const done=step({...s,progress:[5,0,0],trust:3},'code')
  assert.equal(life.portfolio(done),1)
  assert.ok(done.reputation>=3)
  assert.equal(pending(done).id,'referral')
  assert.equal(life.focus(s,2).active,2)
  assert.equal(life.focus(s,4),s)
})
test('migration keeps progress and appearance, rejects poisoned fields and unknown saves',()=>{
  const old=act(legacy({income:'low',name:'Ren'}),'code')
  const migrated=life.readLife?.(JSON.stringify(old))
  assert.equal(migrated?.version,3)
  assert.deepEqual([migrated.energy,migrated.skill,migrated.money,migrated.character.name],[60,3,80,'Ren'])
  assert.deepEqual(migrated.look,old.look)
  assert.deepEqual(readLife(JSON.stringify(migrated)),migrated)
  for(const raw of ['{','null','{}',null]) assert.equal(readLife(raw),null)
  for(const patch of [{version:4},{block:-1},{block:2},{elapsed:120},{money:'0'},{seed:-2},
    {trust:-1},{english:32},{progress:[-1,0,0]},{flags:{fake:1}},{journal:[{}]},{enrolled:null}]){
    assert.equal(readLife(JSON.stringify({...migrated,...patch})),null)
  }
})
test('seeded hackathon uncertainty survives reload and rejection opens another path',()=>{
  const outcomes=new Set()
  for(const seed of [1,2,3,4,100,99999]){
    const s={...start({},seed),elapsed:9,day:10,flags:{peer:1}}
    assert.equal(pending(s).id,'hack')
    const entry=choose(s,0)
    assert.deepEqual(choose(readLife(JSON.stringify(s)),0),entry)
    outcomes.add(entry.reputation)
    assert.ok(choose(s,1).skill>entry.skill)
    const rejected={...entry,day:35,elapsed:34,flags:{...entry.flags,family:1}}
    assert.equal(pending(rejected).id,'rejection')
    assert.ok(choose(rejected,0).communication>choose(rejected,1).communication)
    assert.ok(choose(rejected,1).money>rejected.money)
  }
  assert.equal(outcomes.size,2)
})
function run(income,plan,branch,seed){
  let s=start({income},seed)
  for(let i=0;i<150 && s.elapsed<100;i++){
    const before=JSON.stringify(s)
    const e=pending(s)
    const next=e?choose(s,e.choices[branch].blocked?1:branch):batch(s,plan,7)
    assert.equal(JSON.stringify(s),before)
    assert.notEqual(next,s)
    assert.ok(next.day>=s.day && next.day<=101 && next.energy>=0 && next.energy<=100)
    assert.ok(Number.isFinite(next.money) && next.money>=0)
    assert.deepEqual(readLife(JSON.stringify(next)),next)
    s=next
  }
  assert.equal(s.elapsed,100)
  assert.equal(s.day,101)
  assert.equal(s.enrolled,false)
  assert.equal(step(s,'work'),s)
  assert.equal(step(life.continueLife(s),'rest').day,102)
  return s
}
test('100 days are reproducible and choices change the trajectory under the same seed',()=>{
  for(const income of ['low','high']){
    const builder=run(income,'balanced',0,27)
    assert.deepEqual(builder,run(income,'balanced',0,27))
    const social=run(income,'community',1,27)
    assert.ok(builder.money>social.money)
    assert.ok(social.communication>builder.communication)
    assert.ok(life.portfolio(builder)>0 && life.portfolio(social)>0)
    assert.equal(Object.keys(builder.flags).length,8)
    for(const s of [builder,social]) console.log(income,27,{skill:s.skill,money:s.money,communication:s.communication,reputation:s.reputation,trust:s.trust,portfolio:life.portfolio(s)})
  }
})
test('a plan recovers from insufficient energy without skipping enrollment requirements',()=>{
  const s={...start({income:'low'}),block:1,energy:20}
  assert.equal(batch(s,'classes',1),s)
  assert.equal(batch(s,'balanced',1).energy,100)
  assert.equal(batch(s,'balanced',1).money,68)
})
test('covering a shortfall with chores costs energy but keeps a shift available',()=>{
  const s={...start(),money:0,energy:0}
  const after=step(s,'rest')
  assert.equal(after.energy,85)
  assert.equal(after.money,0)
  assert.equal(step(after,'work').money,32)
})
test('programming practice and English open better paid assignments after the hackathon',()=>{
  const s=start()
  assert.ok(step({...s,skill:30},'work').money>step(s,'work').money)
  assert.ok(step({...s,english:12},'work').money>step(s,'work').money)
})
test('completed projects cannot be active while unfinished work remains in a save',()=>{
  const bad={...start(),progress:[6,0,0],active:0}
  assert.ok(!readLife(JSON.stringify(bad)))
})
test('plans explain early interruptions and cap their preview at a single prototype',()=>{
  const s=start()
  const first=life.planPreview?.(s,'balanced',7)
  assert.equal(first?.stop,'prototype')
  assert.deepEqual(first.state,batch(s,'balanced',7))
  assert.equal(life.planPreview(first.state,'balanced',7).stop,'message')
  assert.equal(life.planPreview(s,'classes',7).stop,'requirement')
  assert.equal(life.planPreview(s,'shifts',1).stop,'complete')
})
