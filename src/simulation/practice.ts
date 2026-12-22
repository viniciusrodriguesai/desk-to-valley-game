import { createGame, defaults } from './game.ts'
import { begin, step, type Overnight } from './life.ts'

export const hudTopics=['Day','Blocks','Energy','Skill','Credits','Pause'] as const
export const sections={
  Today:['Freelance','Network','Practice English','University lab','Enroll','Withdraw'],
  Plans:['Routine','Up to','Run plan'],
  Projects:['Switch project'],
  Career:['LarkSpline','Start a company','AlderPivot','BrackenSpoke','Visit as a tourist','Plan your move'],
  'Start a company':['Build the MVP','Run a live trial','Pay for a pilot','Pitch your startup'],
  Inbox:[],
  Journal:[]
} as const
const actions=['Study','Code','Rest','Laptop'] as const
export type Topic=typeof hudTopics[number]|typeof actions[number]|keyof typeof sections|typeof sections[keyof typeof sections][number]
const parents=new Map<string,string>()
for(const [tab,items] of Object.entries(sections)){
  for(const name of items) parents.set(name,tab)
}
function lessons(name:string):string[]{
  const items=sections[name as keyof typeof sections]??[]
  return [name,...items.flatMap(lessons)]
}
const objectives=[...hudTopics,...actions,...Object.keys(sections).filter(name=>!parents.has(name)).flatMap(lessons)]
export { parents }
const moves={Study:'study',Code:'code',Rest:'rest',Network:'network'} as const

// No live character, commit callback or storage dependency.
export function practiceLife(){
  return begin(createGame(defaults)!,27)
}

export function createPractice(){
  const initial=practiceLife()
  let state=initial, index=0, selected=objectives[0]
  function advance(){
    index++
    selected=objectives[index]??selected
  }
  return {
    get number(){return Math.min(index+1,objectives.length)},
    get total(){return objectives.length},
    get state(){return state},
    get selected(){return selected},
    get target():string|undefined{return objectives[index]},
    isUnlocked(label:string){
      return objectives.some((name,i)=>name===label&&i<=index)
    },
    get practical(){return Object.hasOwn(moves,selected)},
    select(label:string){
      if(this.isUnlocked(label)) selected=label
    },
    execute(label:string,nights?:Overnight[]){
      if(label!==selected||label!==this.target) return
      if(this.practical) state=step(state,moves[label as keyof typeof moves],nights)
      advance()
    },
    restart(){
      state=initial
      index=0
      selected=objectives[0]
    }
  }
}
