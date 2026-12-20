import { palette, classic, type Look, backgrounds, origins, defaults, randomCharacter, createGame, type Character } from '../simulation/game.ts'
import { el } from './hud'

const en = {
  path:{selfStudy:'Self-study',university:'University',work:'Work'},
  english:{beginner:'Beginner',intermediate:'Intermediate',fluent:'Fluent'},
  income:{low:'Low',middle:'Middle',high:'High'},
  equipment:{refurbished:'Refurbished PC',laptop:'Laptop',workstation:'Wide monitor'},
}

export const form=document.querySelector<HTMLFormElement>('#creator')!
for(const [key,values] of Object.entries({origin:origins,residence:origins,path:en.path,english:en.english})){
  const select=form.elements.namedItem(key) as HTMLSelectElement
  for(const [code,name] of Object.entries(values)) select.add(new Option(name,code))
}
for(const [income,label] of Object.entries(en.income)){
  const item=document.createElement('label')
  const radio=document.createElement('input')
  radio.type='radio'
  radio.name='income'
  radio.value=income
  item.append(radio,label)
  el('incomes').append(item)
}
for(const [key,colors] of Object.entries(palette)){
  const group=document.createElement('fieldset')
  const label=document.createElement('legend')
  label.textContent={skin:'Skin tone',hair:'Hair',hoodie:'Hoodie'}[key]!
  group.append(label)
  for(const [name,color] of Object.entries(colors)){
    const input=document.createElement('input')
    input.type='radio'
    input.name=key
    input.value=name
    input.setAttribute('aria-label',name)
    input.title=name
    input.style.background=color
    group.append(input)
  }
  el('appearance').append(group)
}
export function populate(random=false){
  bay.checked=false
  const c=random ? randomCharacter() : defaults
  for(const [key,value] of Object.entries({...c,...classic})){
    const field=form.elements.namedItem(key) as HTMLInputElement|RadioNodeList
    const options=Object.keys(palette[key as keyof Look] ?? {})
    field.value=random && options.length ? options[Math.floor(Math.random()*options.length)] : String(value)
  }
}
const bay=form.elements.namedItem('bay') as HTMLInputElement
export const bayHome=()=>bay.checked&&!el('bayHome').hidden
export function preview(){
  const us=(form.elements.namedItem('residence') as HTMLSelectElement).value==='US'
  el('bayHome').hidden=!us
  if(!us) bay.checked=false
  const income=(form.elements.namedItem('income') as RadioNodeList).value as Character['income']
  const r=backgrounds[income]
  el('resources').textContent=`${en.equipment[r.equipment]} · ${r.hours} free hours/day\n${r.cash} credits · ${r.support} family support/week`
  const {skin,hair,hoodie}=Object.fromEntries(new FormData(form))
  return {income,look:{skin,hair,hoodie} as Look}
}
export function draft(){
  const c=Object.fromEntries(new FormData(form))
  return createGame({...c,age:Number(c.age)} as Character,preview().look)
}
