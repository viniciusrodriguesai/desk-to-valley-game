import { createGame, defaults } from '../src/simulation/game.ts'
import * as life from '../src/simulation/life.ts'
import { writeFileSync } from 'node:fs'

export function start(seed) {
  return life.begin(createGame({...defaults,income:'low'}),seed)
}
export function prepare(s,policy) {
  if(life.pending(s)) return life.choose(s,life.pending(s).choices[0].blocked?1:0)
  const plan=policy==='repeat'?'balanced':
    s.money<70?'shifts':s.english<(policy==='people'?8:16)?'language':
    s.communication<(policy==='people'?40:16)?'community':
    life.portfolio(s)<3?'build':'shifts'
  return life.batch(s,plan,7)
}
export function stats(s) {
  const {seed,elapsed,skill,communication,english,reputation,money}=s
  return {seed,elapsed,skill,communication,english,reputation,money,released:life.portfolio(s)}
}
export function compare(run) {
  const rows=[]
  for(const seed of [27,1024,2026,7199,87123,3974329900]){
    for(const policy of ['repeat','language','people']) rows.push({policy,...run(start(seed),policy)})
  }
  console.table(rows)
  writeFileSync(process.argv[2],JSON.stringify(rows,null,2))
}
if(process.argv[2]?.endsWith('preparation.json')) compare((s,policy)=>{
  while(!life.finished(s)) s=prepare(s,policy)
  return stats(s)
})
