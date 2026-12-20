import * as T from 'three'
import { environment } from '../../assets/manifest'
import { box, cylinder, group, lit, oval, plant, disposeProps } from './props'

const red='#ed6043', rail='#ffab69', ink='#293457'
function bridge(root:T.Group){
  const span=group(root,environment.bridge,.94,0,-1.57)
  span.rotation.y=-.12
  box(span,red,0,.69,0,6.26,.16,.52)
  box(span,ink,0,.79,0,6.26,.048,.46)
  for(const x of [-1.48,1.48]){
    box(span,'#59618a',x,.13,0,.46,.26,.99,.04)
    for(const z of [-.33,.33]){
      box(span,red,x,1.55,z,.15,2.83,.16,.024)
      box(span,lit('#ffe0a4'),x,2.99,z,.12,.08,.13)
    }
    for(const y of [.52,1.6,2.22,2.78]) box(span,red,x,y,0,.14,.114,.68)
  }
  const height=(x:number)=>1.06+1.72*(x/1.48)**2
  for(const z of [-.29,.29]){
    for(let i=-12;i<12;i++){
      const x=i*1.48/12,end=(i+1)*1.48/12
      const y=height(x),dy=height(end)-y
      box(span,rail,(end+x)/2,y+dy/2,z,Math.hypot(end-x,dy)+.015,.045,.044).rotation.z=Math.atan2(dy,end-x)
      if(i%2===0) box(span,red,x,(y+.77)/2,z,.026,y-.77,.026)
    }
    for(const side of [-1,1]){
      box(span,rail,side*2.29,1.78,z,2.58,.05,.045).rotation.z=-side*.89
      for(let i=1;i<6;i++){
        const h=2-i/3
        box(span,red,side*(1.48+i*.27),.78+h/2,z,.026,h,.026)
      }
    }
  }
}
function city(root:T.Group){
  const city=group(root,environment.skyline,-2.91,0,-2.66)
  oval(city,'#625978',0,.04,0,1.68,.23,.96)
  for(const [i,h] of [1.05,1.66,2.2,1.42,2.72,1.95,1.09].entries()){
    const x=(i-3)*.4,z=i%2?.29:-.15
    const tower=group(city,'tower',x,0,z)
    box(tower,['#665b91','#435278','#8871a1'][i%3],0,h/2,0,.39,h,.48,.035)
    for(let row=0;row<h*4-1;row++){
      box(tower,lit(row%3?'#ffd38c':'#adbfea'),0,.23+row*.25,.245,.23,.066,.01)
    }
    if(i===4) cylinder(tower,'#d5abaf',0,h+.33,0,.012,.66,.2)
  }
  oval(city,lit('#ffdb88'),.07,2.35,-1.15,1.07,1.07,.16)
}
function workspace(root:T.Group){
  const deck=group(root,'terrace',0,.28,1.53)
  box(deck,ink,0,-.19,0,5.26,.34,2.42,.1)
  for(let i=0;i<13;i++) box(deck,i%2?'#d8895b':'#e7a269',(i-6)*.4,0,0,.393,.06,2.37,.012)
  for(const x of [-2.5,-1.25,0,1.25,2.5]) cylinder(deck,ink,x,.44,-1.13,.042,.88)
  box(deck,'#ffca87',0,.9,-1.13,5.12,.092,.12,.04)
  plant(deck,-2.08,.03,.12,1.17)
  const desk=group(deck,'demo-desk',1.05,.03,.13)
  desk.rotation.y=-.26
  box(desk,'#ffce8f',0,.77,0,2,.12,1.01,.04)
  for(const x of [-.84,.84]) box(desk,ink,x,.37,0,.09,.74,.83)
  box(desk,ink,-.21,.86,.09,1.08,.058,.61,.025)
  box(desk,ink,-.21,1.21,-.21,1.08,.72,.062,.029)
  box(desk,lit('#39457a'),-.21,1.21,-.176,.98,.62,.012)
  for(const [i,w] of [.34,.62,.47,.21].entries()){
    box(desk,lit(i%2?'#85ffd4':'#ffe1a3'),-.59+w/2,1.4-.127*i,-.166,w,.046,.01)
  }
  for(let i=0;i<4;i++) box(desk,'#889dc8',-.21,.894,-.046+i*.079,.85,.011,.052)
  plant(desk,.65,.83,.03,.52)
}
export function bay(scene:T.Scene,room:T.Group){
  const root=group(scene,environment.bay)
  root.rotation.y=Math.PI/4
  box(root,'#264367',0,-.19,-.47,9.2,.32,6.58,.14)
  box(root,'#408da4',0,-.035,-.47,9.16,.075,6.55,.038)
  for(let i=0;i<54;i++){
    const x=4.28*Math.sin(i*57),z=2.98*Math.cos(i*23)-.46
    box(root,x<-1?'#ffbd80':'#90d9da',x,.011,z,.13+i%5*.057,.015,.046)
  }
  city(root)
  bridge(root)
  workspace(root)
  // Borrow the idle model's geometry and current clothes from the bedroom.
  const player=room.getObjectByName(environment.player)!.getObjectByName('idle')!.clone()
  player.position.set(-.72,.31,1.68)
  player.rotation.y=.23
  player.visible=true
  root.add(player)
  return ()=>{
    player.removeFromParent()
    disposeProps(root)
  }
}
