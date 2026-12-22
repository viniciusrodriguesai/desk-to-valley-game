import assert from 'node:assert/strict'
import test from 'node:test'
import { createPractice } from '../src/simulation/practice.ts'
import { actions, costs } from './tutorial-lessons.mjs'

const stats=s=>[s.day,s.block,s.energy,s.skill,s.money,s.progress[0],s.communication,s.journal.length]
const checkpoints=[
  [1,0,100,0,350,0,0,0],
  [1,1,80,1,350,0,0,1],
  [1,2,40,4,350,1,0,2],
  [2,0,100,4,338,1,0,3],
  [2,1,85,4,338,1,2,4]
]

function complete(run,label){
  run.select(label)
  run.execute(label)
}

test('every lesson is mandatory and automatically previews its successor without executing it',()=>{
  const run=createPractice()
  assert.equal(run.total,actions.length)
  let spent=0
  for(const [i,label] of actions.entries()){
    assert.equal(run.number,i+1)
    assert.equal(run.target,label)
    assert.equal(run.selected,label)
    const before=structuredClone(run.state)
    run.select(label)
    run.select(label)
    assert.equal(run.target,label,'Selecting a feature must not complete it')
    assert.deepEqual(run.state,before)
    run.execute(label)
    run.execute(label)
    if(costs.includes(label)) spent++
    else assert.deepEqual(run.state,before)
    assert.deepEqual(stats(run.state),checkpoints[spent])
  }
  assert.equal(run.target,undefined)
  assert.equal(run.number,actions.length)
  assert.equal(run.selected,'Journal')
})

test('future topics cannot replace the selection or bypass a required objective',()=>{
  const run=createPractice()
  for(const [i,target] of actions.entries()){
    const before=structuredClone(run.state)
    for(const label of [...actions.slice(i+1),'Unknown']){
      assert.equal(run.isUnlocked(label),false,label)
      run.select(label)
      run.execute(label)
      assert.equal(run.selected,target)
      assert.equal(run.target,target)
      assert.deepEqual(run.state,before)
    }
    complete(run,target)
  }
})

test('review and return preserve the exact pending and final state, including stale confirmations',()=>{
  const run=createPractice()
  for(const [i,label] of actions.entries()){
    complete(run,label)
    const before=structuredClone(run.state)
    const pending=actions[i+1]
    for(const previous of actions.slice(0,i+1).reverse()){
      complete(run,previous)
      if(pending) run.execute(pending)
      assert.equal(run.selected,previous)
      assert.equal(run.target,pending)
      assert.deepEqual(run.state,before)
    }
    if(pending){
      run.select(pending)
      assert.equal(run.selected,pending)
      assert.equal(run.target,pending)
      assert.deepEqual(run.state,before)
    }
  }
})

test('restart at any lesson restores only that session to the first HUD topic',()=>{
  const first=createPractice(), second=createPractice()
  for(const action of actions) complete(second,action)
  for(const [i] of actions.entries()){
    for(const label of actions.slice(0,i+1)) complete(first,label)
    first.restart()
    first.select('Career')
    first.execute('Study')
    assert.equal(first.number,1)
    assert.equal(first.selected,'Day')
    assert.equal(first.isUnlocked('Blocks'),false)
    assert.deepEqual(stats(first.state),checkpoints[0])
    assert.deepEqual(stats(second.state),checkpoints[4])
  }
})

test('practice Rest reports the new day without touching a live character',()=>{
  const run=createPractice(), nights=[]
  for(const label of actions){
    run.execute(label,nights)
    if(label==='Rest') break
  }
  assert.deepEqual(nights.map(n=>[n.from,n.to,n.recovered,n.energy]),[[1,2,60,100]])
})
