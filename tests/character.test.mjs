import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as game from '../src/simulation/game.ts'

const profile = { name:'  Jo Lee  ', origin:'BR', residence:'IN', income:'middle',
  english:'beginner', path:'selfStudy', age:18 }

test('a new player starts idle with a trimmed name and independent residence',()=>{
  const s=game.createGame?.(profile)
  assert.deepEqual(s?.character,{...profile,name:'Jo Lee'})
  assert.equal(s.pose,'idle')
  assert.deepEqual([s.day,s.energy,s.skill],[1,100,0])
})
test('invalid names, ages and unknown profile values are rejected',()=>{
  for(const patch of [{name:'  '},{name:'A'.repeat(31)},{name:42},{age:17},{age:18.5},
    {age:121},{income:'constructor'},{origin:'ZZ'},{residence:'XX'},{english:'maybe'},{path:null}]){
    assert.equal(game.createGame?.({...profile,...patch}),null)
  }
})
for(const origin of ['BR','US','CN','IN','KR']) for(const [income,cash,support,equipment,hours] of [
  ['low',80,25,'refurbished',3],['middle',350,100,'laptop',5],['high',1200,300,'workstation',7]
]){
  test(origin+' / '+income+' gives the specified resources without changing proficiency or skill',()=>{
    const s=game.createGame?.({...profile,origin,income})
    assert.deepEqual(s?.resources,{cash,support,equipment,hours})
    assert.deepEqual([s.character.origin,s.character.english,s.skill],[origin,'beginner',0])
    assert.deepEqual(game.loadGame(JSON.stringify(s)),s)
  })
}
for(const path of ['university','work','selfStudy']) test(path+' preserves fluent English through play',()=>{
  const s=game.createGame?.({...profile,path,english:'fluent'})
  assert.equal(s?.character.path,path)
  assert.equal(game.act(s,'study').character.english,'fluent')
})
test('random profiles vary and always start a valid game',()=>{
  const names=new Set()
  for(const r of [0,.25,.5,.75,.999999]){
    const c=game.randomCharacter?.(()=>r)
    assert.ok(c && game.createGame(c))
    names.add(c.name)
  }
  assert.ok(names.size>1)
})
test('legacy progress migrates to the canonical room and round trips',()=>{
  const s=game.loadGame?.('{"version":1,"energy":40,"skill":7,"day":5}')
  assert.equal(s?.version,2)
  assert.deepEqual([s.day,s.energy,s.skill,s.character.income,s.character.age],[5,40,7,'middle',18])
  assert.deepEqual(game.loadGame(JSON.stringify(s)),s)
})
test('invalid slots cannot be continued as fresh games',()=>{
  for(const raw of [null,'{','null','{}','{"version":1,"day":0,"energy":100,"skill":1}']){
    assert.equal(game.loadGame?.(raw),null)
  }
  const s=game.createGame(profile)
  for(const patch of [{version:3},{character:{}},{resources:{}},{pose:'fly'},{energy:200}]){
    assert.equal(game.loadGame(JSON.stringify({...s,...patch})),null)
  }
})
test('only successful actions change the saved pose',()=>{
  let s=game.createGame?.(profile)
  assert.ok(s)
  for(const [action,want] of [['study','study'],['code','code'],['code','code'],['study','code'],['rest','rest']]){
    s=game.act(s,action)
    assert.equal(game.loadGame(JSON.stringify(s)).pose,want)
  }
})

test('custom colors survive all poses and are independent of origin',()=>{
  const look={skin:'deep',hair:'copper',hoodie:'plum'}
  for(const origin of ['CN','KR','BR','IN','US']){
    let state=game.createGame({...profile,origin},look)
    for(const action of ['study','code','rest']){
      state=game.loadGame(JSON.stringify(game.act(state,action)))
      assert.deepEqual(state.look,look)
    }
  }
})
test('unknown appearance options are rejected',()=>{
  for(const key of ['skin','hair','hoodie']){
    assert.equal(game.createGame(profile,{skin:'warm',hair:'dark',hoodie:'teal',[key]:'bad'}),null)
  }
})
test('late activities and sleep use night lighting until a fresh daytime activity',()=>{
  const day=game.createGame(profile)
  const late=game.act(game.act(day,'study'),'code')
  const rest=game.act(late,'rest')
  assert.deepEqual([day,late,rest,game.act(rest,'study')].map(s=>game.isNight?.(s)),[false,true,true,false])
})
