import assert from 'node:assert/strict'
import {createGame, defaults} from '../src/simulation/game.ts'
import {begin, beginJourney, choose, opportunities, pending, portfolio, reason, respond, step} from '../src/simulation/life.ts'
import {completedJourney} from '../src/simulation/journeys.ts'
import {action, take} from '../src/simulation/career.ts'
import {advance, decide} from './journeys.mjs'

function run({income,path,residence,seed,route},newChoices,recoveryDays=0){
  const base=createGame({...defaults,income,path,origin:residence,residence})
  let s=newChoices?beginJourney(base,seed,false,'guided-'+seed,null):begin(base,seed)
  while(s.elapsed<recoveryDays) s=pending(s)?choose(s,1):step(s,'rest')
  const startCredits=s.money
  const accepted=[]
  const moves=new Set()
  const founder=route==='founder'
  const move=founder?'moveFounder':'moveEmployee'
  let cost=0
  for(let i=0;i<230&&!s.career.win&&s.elapsed<100;i++){
    const before=s
    const [kind,key]=decide(s,route)
    if(key===move){
      const nights=[]
      s=take(s,move,nights)
      cost=s.money-before.money+(nights[0]?.bill??0)-(nights[0]?.support??0)
    }else if(newChoices&&founder&&!s.career.problem&&kind!=='choice'){
      s=take(s,'stock')
    }else if(newChoices&&kind!=='choice'&&!s.career.applications[route]?.accepted){
      const offers=opportunities(s)
      const priorities=founder
        ? s.elapsed<8?{userCalls:0,demoNight:s.money<110?1:0}:
          {userCalls:0,demoNight:0,freelance:0,mentor:1,campusClinic:1,codeCircle:1,hackSprint:1}
        : s.money<110?{freelance:0}:
        {warmIntro:0,mockInterview:0,collaboration:0,mentor:1,freelance:1,campusClinic:0,codeCircle:0,hackSprint:0}
      const id=Object.keys(priorities).find(id=>offers.some(o=>o.id===id&&!o.choices[priorities[id]].blocked))
      const activity=key==='language'&&s.english<(founder?8:12)?'applied':
        !founder&&s.money>=120&&portfolio(s)<2&&s.skill>=25&&s.progress[s.active]%3===1?'pair':
        !founder&&portfolio(s)>=2&&s.skill<65?s.energy>=40?'code':'rest':
        s.money<85&&s.skill>=10&&s.communication<8?'coach':
        key==='rest'&&s.energy<=20?'break':null
      if(id){
        s=respond(s,id,priorities[id])
        accepted.push(id)
      }else if(activity&&!reason(s,activity)){
        s=step(s,activity)
        moves.add(activity)
      }else if(key==='remote0'&&portfolio(s)===0){
        // Applied study can meet the programming gate before the first release.
        s=step(s,reason(s,'code')?'rest':'code')
      }else s=advance(s,[kind,key])
    }else s=advance(s,[kind,key])
    assert.notEqual(s,before,`${income}/${residence}/${route}/${seed} stalled on ${kind} ${key} at day ${s.day}`)
    assert.ok(s.money>=0&&s.energy>=0&&s.energy<=100)
  }
  assert.equal(s.career.win?.route,route)
  assert.equal(s.character.residence,residence,'the ending retains the starting profile')
  assert.equal(cost,residence==='US'?-240:-500)
  assert.equal(new Set(accepted).size,accepted.length)
  if(newChoices){
    assert.ok(accepted.length>0&&moves.size>0)
    if(founder) assert.ok(accepted.includes('userCalls')||accepted.includes('demoNight'))
  }
  return {day:s.day,credits:s.money,startCredits,accepted,moves:[...moves],
    challenges:completedJourney(s,portfolio(s)).challenges}
}

for(const [income,path,residence,seed] of [
  ['low','selfStudy','BR',27],['middle','university','KR',2026],['high','work','US',1024],
  ['high','university','CN',1800]
]) for(const route of ['employee','founder']){
  const profile={income,path,residence,seed,route}
  console.log(JSON.stringify({profile,baseline:run(profile,false),choices:run(profile,true)}))
}
for(const route of ['employee','founder']){
  const profile={income:'low',path:'selfStudy',residence:'IN',seed:7199,route}
  console.log(JSON.stringify({profile,recoveryDays:7,choices:run(profile,true,7)}))
}
