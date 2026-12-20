type Legacy = Readonly<{ version: 1, day: number, energy: number, skill: number }>
export const activities = {
  study: { cost: 20, gain: 1 },
  code: { cost: 40, gain: 3 },
  rest: { cost: 0, gain: 0 },
}
export type Action = keyof typeof activities
const start: Legacy = { version: 1, day: 1, energy: 100, skill: 0 }

export const origins = { BR:'Brazil', US:'United States', CN:'China', IN:'India', KR:'South Korea' }
export const backgrounds = {
  low:    { cash:80, support:25, equipment:'refurbished', hours:3 },
  middle: { cash:350, support:100, equipment:'laptop', hours:5 },
  high:   { cash:1200, support:300, equipment:'workstation', hours:7 },
} as const
export const proficiency = ['beginner','intermediate','fluent'] as const
export const paths = ['selfStudy','university','work'] as const
export type Income = keyof typeof backgrounds
export type Character = Readonly<{
  name:string, age:number, origin:keyof typeof origins, residence:keyof typeof origins,
  income:Income, english:typeof proficiency[number], path:typeof paths[number]
}>
export const palette={
  skin:{light:'#f4b989',warm:'#c67d51',deep:'#85462f'},
  hair:{dark:'#382439',copper:'#993f26',gold:'#df9c42'},
  hoodie:{teal:'#288f90',plum:'#995899',coral:'#dd6246'},
}
export type Look={ [K in keyof typeof palette]:keyof typeof palette[K] }
export const classic:Look={skin:'warm',hair:'dark',hoodie:'teal'}
export type State = Readonly<Omit<Legacy,'version'> & {
  version:2, look:Look, character:Character, resources:typeof backgrounds[Income], pose:'idle'|Action
}>
export const defaults:Character = {name:'Alex', age:18, origin:'BR', residence:'BR',
  income:'middle', english:'beginner', path:'selfStudy'}

export function createGame(c:Character,look:Look=classic): State|null {
  if(!look || !(Object.keys(palette) as (keyof Look)[]).every(k=>
    typeof look[k]==='string' && Object.hasOwn(palette[k],look[k]))) return null
  if (!c || typeof c.name!=='string' || !c.name.trim() || c.name.trim().length>30 ||
      !Number.isInteger(c.age) || c.age<18 || c.age>120 ||
      typeof c.origin!=='string' || !Object.hasOwn(origins,c.origin) ||
      typeof c.residence!=='string' || !Object.hasOwn(origins,c.residence) ||
      typeof c.income!=='string' || !Object.hasOwn(backgrounds,c.income) ||
      !proficiency.includes(c.english) || !paths.includes(c.path)) return null
  const {name,age,origin,residence,income,english,path}=c
  return {...start, version:2, look:{skin:look.skin,hair:look.hair,hoodie:look.hoodie}, character:{name:name.trim(),age,origin,residence,income,english,path},
    resources:{...backgrounds[income]}, pose:'idle'}
}

export function randomCharacter(random=Math.random):Character {
  const pick=<T>(items:readonly T[])=>items[Math.floor(random()*items.length)]
  const countries=Object.keys(origins) as Character['origin'][]
  return {name:pick(['Alex','Lou','Robin','Ari','Sam','Sky','Rio']),age:18+Math.floor(random()*8),
    origin:pick(countries), residence:pick(countries), income:pick(Object.keys(backgrounds) as Income[]),
    english:pick(proficiency),path:pick(paths)}
}

export function act(state:State,action:Action):State
export function act(state:Legacy,action:Action):Legacy
export function act(state:State|Legacy,action:Action):State|Legacy {
  const next=state.version===2 ? {...state,pose:action} : state
  if (action === 'rest') return { ...next, day: state.day + 1, energy: start.energy }
  const { cost, gain } = activities[action]
  if (state.energy < cost) return state
  return { ...next, energy: state.energy - cost, skill: state.skill + gain }
}

function decode(raw:string|null):Legacy|State|null {
  if (!raw) return null
  try {
    const {version,day,energy,skill,character,resources,pose,look}=JSON.parse(raw)
    if (!Number.isSafeInteger(day) || day<1 || !Number.isSafeInteger(energy) || energy<0 ||
        energy>start.energy || !Number.isSafeInteger(skill) || skill<0) return null
    if (version===1) return {version,day,energy,skill}
    if (version!==2 || typeof pose!=='string' || (pose!=='idle' && !Object.hasOwn(activities,pose))) return null
    const initial=createGame(character,look)
    if (!initial || !Object.entries(initial.resources).every(([k,v])=>resources?.[k]===v)) return null
    return {...initial,day,energy,skill,pose:pose as State['pose']}
  } catch { return null }
}

// FAST 00 compatibility for callers that consume the original four fields.
export function restore(raw:string|null):Legacy|State {
  return decode(raw) ?? start
}

export function loadGame(raw:string|null):State|null {
  const saved=decode(raw)
  if (saved?.version!==1) return saved
  const {day,energy,skill}=saved
  return {...createGame(defaults)!,day,energy,skill}
}

export function isNight(state:Pick<State,'pose'|'energy'>){
  return state.pose==='rest' || state.energy<=40
}
