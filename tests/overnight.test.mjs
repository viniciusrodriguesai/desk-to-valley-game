import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, defaults } from '../src/simulation/game.ts'
import { begin, step, choose, batch, readLife } from '../src/simulation/life.ts'
import { take } from '../src/simulation/career.ts'

const start=(income='middle')=>begin(createGame({...defaults,income}),27)

test('recovery starts after the last Study and respects the cap without changing the save',()=>{
  const nights=[]
  const first=step(start('low'),'study',nights)
  assert.deepEqual(nights,[])
  const next=step(first,'study',nights)
  assert.deepEqual(nights,[{from:1,to:2,blocks:2,recovered:40,energy:100,bill:12,support:0,chores:0,credits:0}])
  assert.deepEqual(next,step(first,'study'))
  assert.deepEqual(readLife(JSON.stringify(next)),next)
})

test('Rest reports only credits paid and keeps chores separate from the refill',()=>{
  const nights=[]
  step({...start(),money:5,energy:20},'rest',nights)
  assert.deepEqual(nights,[{from:1,to:2,blocks:3,recovered:80,energy:85,bill:5,support:0,chores:15,credits:0}])
})

test('weekly support follows elapsed evenings even for a migrated day number',()=>{
  const nights=[]
  step({...start(),elapsed:6,day:18,flags:{peer:1},money:0,block:2,energy:25},'work',nights)
  assert.deepEqual(nights,[{from:18,to:19,blocks:3,recovered:60,energy:60,bill:12,support:100,chores:0,credits:32}])
})

test('an invitation and a career purchase can each use the final block',()=>{
  const nights=[]
  choose(step(step(start(),'code'),'code'),0,nights)
  take({...start(),block:2},'visit',nights)
  assert.deepEqual(nights.map(n=>[n.recovered,n.energy,n.credits]),[[60,70,0],[0,100,-90]])
})

test('a plan reports both shifts per night and stops at the first invitation',()=>{
  const nights=[]
  const end=batch(start(),'shifts',7,nights)
  assert.equal(end.day,3)
  assert.deepEqual(nights.map(n=>[n.from,n.to,n.credits,n.recovered]),[[1,2,64,50],[2,3,64,50]])
})
