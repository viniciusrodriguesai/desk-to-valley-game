import type { Income } from '../../simulation/game.ts'
import * as T from 'three'
import { environment as ids } from '../../assets/manifest.ts'
import { box, cylinder, oval, group, shadow, plant, books, lit, landscape, glow } from './props'

const oak = '#c88051', light = '#eab376', dark = '#774457', cream = '#fff0cf'
const bulb = lit('#fff5b0')
function lamp(p:T.Group,x:number,y:number,z:number) {
  const g = group(p,'lamp',x,y,z)
  cylinder(g,dark,0,.025,0,.135,.05)
  cylinder(g,'#c08445',0,.21,0,.03,.41)
  cylinder(g,lit('#ffd27a'),0,.41,0,.135,.23,.21)
  cylinder(g,bulb,0,.29,0,.211,.022)
  const lamp = new T.PointLight('#ffad50',2.6,2.1,1.7)
  lamp.position.set(0,.33,.06)
  g.add(lamp)
  glow(g,.08,.4,.08,1.25)
}
function shell(room:T.Group) {
  box(room,'#363654',0,-.24,0,5.52,.31,5.52,.08)
  box(room,oak,0,-.135,0,5.47,.2,5.47,.04)
  for(let i=0;i<16;i++){
    const z = (i-7.5)*.336
    const seam = (i%4-1.5)*.89
    for(const [a,b] of [[-2.69,seam],[seam,2.69]])
      box(room,['#d49567','#de9f70','#ecae7a','#e1a072'][(i*3+Number(a===seam))%4],
        (a+b)/2,-.05,z,b-a-.009,.1,.332,.009)
  }
  box(room,'#91b2dc',-2.64,1.48,0,.18,2.96,5.45)
  box(room,'#7899c8',0,1.48,-2.64,5.45,2.96,.18)
  for(let i=0;i<2;i++) {
    const side = group(room,'trim')
    side.rotation.y = i*Math.PI/2
    box(side,'#abc7e4',0,2.98,-2.64,5.52,.105,.24,.025)
    box(side,'#56658a',i?-2.68:2.68,1.47,-2.64,.11,2.96,.215,.02)
    box(side,'#f6d7ae',0,.1,-2.52,5.35,.2,.075,.012)
  }
  const win = group(room,'window',-2.53,1.77,.12)
  win.rotation.y = Math.PI/2
  box(win,landscape(),0,0,0,2.18,1.65,.04)
  for (const x of [-1.12,0,1.12]) box(win,cream,x,0,.04,.075,1.78,.1)
  for (const y of [-.85,.32,.85]) box(win,cream,0,y,.04,2.32,.07,.11)
  box(win,light,0,-.88,.09,2.57,.085,.32,.014)
  cylinder(win,dark,0,.99,.145,.031,2.93).rotation.z=Math.PI/2
  for (const sign of [-1,1]) {
    oval(win,light,sign*1.46,.99,.145,.065)
    for(let i=0;i<5;i++){
      const cloth = cylinder(win,i%2?'#5791aa':'#6eb4c0',sign*(.9+i*.097),.05,.15,.087,1.87,.058)
      cloth.rotation.z = sign*.104
    }
  }
  plant(win,.82,-.83,.16,.43)
  const print = group(room,'framed-hills',-2.5,1.88,2.02)
  print.rotation.y = Math.PI/2
  box(print,dark,0,0,0,.83,1.04,.06)
  box(print,cream,0,0,.035,.75,.95,.018)
  box(print,landscape(),0,0,.05,.63,.79,.022)
  // A drooping cable carries the lights above the workspace.
  const points = []
  for(let i=0;i<=32;i++) {
    const x = -2.5+i*.16, y = 2.91-.31*Math.abs(Math.sin(i*Math.PI/16))
    points.push(new T.Vector3(x,y,-2.4))
    if(i%2===1) {
      cylinder(room,dark,x,y-.045,-2.4,.018,.09)
      oval(room,bulb,x,y-.11,-2.4,.054,.072,.054)
      glow(room,x,y-.11,-2.35,.47)
    }
  }
  room.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.014,6),new T.MeshBasicMaterial({color:dark})))
}
function bed(room:T.Group) {
  const g = group(room,ids.bed,-1.21,0,1.57)
  shadow(g,0,0,3.8,2.48)
  for (const x of [-1.12,1.12]) for(const z of [-.68,.68])
    box(g,dark,x,.16,z,.14,.32,.14,.02)
  box(g,oak,0,.28,0,2.55,.28,1.62,.045)
  box(g,oak,-1.23,.63,0,.14,1.15,1.7,.05)
  box(g,light,-1.23,1.19,0,.17,.095,1.76,.035)
  box(g,cream,0,.51,0,2.48,.29,1.55,.12)
  for (const z of [-.36,.36])
    box(g,'#fff5dd',-.86,.765,z,.54,.25,.68,.118).rotation.z=-.27
  box(g,'#ffae4b',-.62,.84,.18,.28,.46,.5,.12).name='cushion'
  g.getObjectByName('cushion')!.rotation.z=.32
  const panel=group(g,'high')
  box(panel,'#35566b',-1.174,.975,0,.135,.66,1.65,.06)
  for(const z of [-.56,-.19,.19,.56]) oval(panel,'#deb071',-1.102,1.145,z,.023)
  box(g,'#4376af',.42,.62,0,1.8,.33,1.67,.11)
  box(g,'#83c5de',-.42,.72,0,.29,.21,1.7,.075)
  for(const x of [.79,.92,1.05])
    box(g,'#91d2e7',x,.626,0,.051,.332,1.674,.022)
  const table = group(room,'nightstand',-2.09,0,.26)
  shadow(table,0,0,1.25,1.17)
  box(table,oak,0,.31,0,.69,.62,.63,.025)
  box(table,light,0,.65,0,.765,.085,.705,.018)
  for (const y of [.22,.48]){
    box(table,'#df9864',.35,y,0,.04,.22,.56,.014)
    oval(table,dark,.39,y,0,.044)
  }
  lamp(table,0,.7,0)
}
function work(room:T.Group) {
  const desk = group(room,ids.desk,-.58,0,-1.97)
  shadow(desk,0,0,3.9,1.58)
  for(const x of [-1.22,1.22]) for (const z of [-.36,.36])
    box(desk,oak,x,.4,z,.11,.8,.11,.012)
  box(desk,light,0,.83,0,2.76,.13,1.05,.03)
  const drawers=group(desk,'drawers')
  box(drawers,oak,1,.55,0,.53,.49,.8,.025)
  for(const y of [.44,.66]){
    box(drawers,'#e49463',1,y,.41,.49,.19,.06,.01)
    box(drawers,dark,1,y,.45,.15,.035,.02)
  }
  lamp(desk,1.06,.9,-.14)
  books(desk,-1.2,.9,-.26,5)
  for(const x of [-.96,-.68])
    box(desk,cream,x,.913,.17,.27,.035,.34,.012).rotation.z=x<-.8?-.07:.07
  cylinder(desk,'#ce6554',.625,1,.17,.092,.2)
  cylinder(desk,dark,.625,1.103,.17,.079,.008)
  const station=group(desk,ids.laptop,0,.9,.03)
  const laptop = group(station,'middle')
  box(laptop,'#9ca6c1',0,.035,0,.96,.065,.61,.023)
  box(laptop,'#354165',0,.071,-.065,.82,.01,.29)
  box(laptop,'#778095',0,.071,.19,.29,.01,.14)
  const lid = group(laptop,'screen',0,.05,-.275)
  lid.rotation.x=-.22
  box(lid,'#263253',0,.32,0,.965,.65,.055,.026)
  box(lid,lit('#20365d'),0,.32,.03,.884,.57,.013)
  for(let i=0;i<8;i++){
    const len = [.39,.17,.28,.55][i%4]
    box(lid,lit(['#8ffdda','#fdb695','#b4c7ff'][i%3]),-.365+len/2+(i%3)*.067,.54-i*.059,.041,len,.024,.01)
  }
  const vintage=group(station,'low')
  box(vintage,'#d8bea1',0,.06,-.16,.59,.12,.44,.035)
  box(vintage,'#e6ceb3',0,.439,-.19,.878,.726,.494,.074)
  box(vintage,'#544657',0,.463,.056,.752,.553,.039,.025)
  box(vintage,lit('#1f3941'),0,.463,.079,.696,.50,.018,.008)
  for(let i=0;i<6;i++) box(vintage,lit('#8ffdda'),-.114,.61-i*.053,.09,i%2?.24:.36,.017,.007)
  oval(vintage,lit('#8ffdda'),.29,.149,.059,.023)
  box(vintage,'#f2dfb9',0,.045,.256,.83,.085,.25,.025)
  for(let i=0;i<3;i++) box(vintage,'#968071',0,.093,.186+i*.065,.706,.01,.039)
  const wide=group(station,'high')
  box(wide,dark,0,.032,-.21,.52,.055,.28,.025)
  box(wide,dark,0,.201,-.22,.083,.38,.094)
  box(wide,'#272441',0,.58,-.22,1.589,.773,.077,.034)
  box(wide,lit('#1b304c'),0,.58,-.172,1.51,.706,.022)
  for(let i=0;i<10;i++){
    box(wide,lit(['#7eefc1','#ffa577','#e5daff'][i%3]),-.37,.84-i*.056,-.15,.33+.114*(i%3),.024,.01)
    box(wide,lit('#5395bf'),.157+i*.051,.434,-.15,.035,.113+.1*Math.sin(i*.89),.011)
  }
  box(wide,'#312b49',0,.041,.203,.878,.076,.3,.023)
  for(let i=0;i<3;i++) box(wide,'#95c4ce',0,.084,.137+i*.065,.787,.01,.039)
  const chair = group(room,'chair',-.38,0,-.91)
  chair.rotation.y=.29
  shadow(chair,0,0,1.3,1.3)
  for (const x of [-.275,.275]) for(const z of [-.25,.25])
    box(chair,oak,x,.25,z,.075,.52,.075,.014)
  box(chair,light,0,.49,0,.73,.1,.69,.05)
  box(chair,'#4f949b',0,.59,0,.7,.14,.66,.065)
  for (const x of [-.26,.26]) box(chair,oak,x,.84,.305,.075,.75,.085)
  box(chair,'#559ea6',0,1.08,.31,.73,.41,.13,.06)
  const back=group(chair,'high')
  box(back,'#234657',0,1.23,.378,.737,.66,.155,.075)
  box(back,'#559ea6',0,1.506,.286,.56,.17,.106,.046)
  const board = group(room,'pinboard',-.7,1.93,-2.485)
  box(board,light,0,0,0,1.72,.93,.1,.02)
  box(board,'#b47450',0,0,.052,1.61,.82,.02)
  for(let i=0;i<6;i++) {
    const note = group(board,'note',-.59+i%3*.52,.19-Math.floor(i/3)*.36,.07)
    note.rotation.z=Math.sin(i*3.9)*.19
    box(note,[cream,'#ffda65','#fc9982','#82ccdb'][i%4],0,0,0,i%2?.25:.36,.265,.01)
    oval(note,dark,0,.105,.012,.021)
    if(i%2===0) for(const y of [-.04,.013]) box(note,'#a58274',0,y,.008,.21,.017,.005)
  }
}
function decor(room:T.Group) {
  const shelf = group(room,ids.books,1.82,0,-2.12)
  shadow(shelf,0,0,2.25,1.3)
  box(shelf,dark,0,.93,-.285,1.23,1.86,.05)
  for(const x of [-.585,.585]) box(shelf,oak,x,.93,0,.09,1.86,.64)
  for(const y of [.11,.55,.99,1.43,1.87]) box(shelf,light,0,y,0,1.25,.075,.65,.01)
  books(shelf,-.42,.59,.08,9)
  books(shelf,-.45,1.03,.08,4)
  books(shelf,.02,1.47,.08,5)
  plant(shelf,-.29,1.47,.08,.38)
  plant(shelf,.22,1.91,0,.61)
  for(const x of [-.27,.27]){
    box(shelf,'#99adbc',x,.31,.03,.5,.32,.5,.02)
    box(shelf,cream,x,.33,.285,.21,.085,.015)
  }
  plant(room,2.03,0,-1.07,1.19)
  shadow(room,2.03,-1.07,1.2,1.15)
  const simple=group(room,'low')
  const mat=group(simple,'woven-mat',.94,0,.83)
  box(mat,'#457d89',0,.022,0,2.30,.039,1.85,.019)
  for(const side of [-1,1]){
    for(const z of [.67,.76]) box(mat,'#e4cc94',0,.044,z*side,2.29,.009,.039)
    for(let i=0;i<18;i++) box(mat,cream,side*1.18,.017,-.84+i*.099,.11,.022,.041)
  }
  const rug = group(room,'rug',.94,0,.83)
  const rings = ['#b46449','#ffc67c','#d4784f','#ffdda0','#e58a55','#f3a462']
  const round=group(rug,'round')
  rings.forEach((c,i)=>cylinder(round,c,0,.014+i*.004,0,[1.26,1.2,1.14,1.08,1.03,.88][i],.024))
  const border=group(rug,'high')
  for(let i=0;i<24;i++){
    const a=Math.PI*i/12
    box(border,'#415672',Math.sin(a)*.956,.044,Math.cos(a)*.956,.107,.01,.107).rotation.y=a+.785
  }
  // Sleeping ginger cat
  const cat = group(rug,'cat',.19,.05,.09)
  cat.rotation.y=.57
  shadow(cat,0,0,1.4,.98)
  oval(cat,'#ce6838',0,.16,0,.45,.21,.32)
  oval(cat,'#ffdfa0',0,.135,.16,.37,.135,.22)
  oval(cat,'#f2964a',-.26,.225,.21,.23,.19,.19)
  for(const x of [-.395,-.125]) {
    cylinder(cat,'#e47b3c',x,.39,.21,.001,.19,.09)
    oval(cat,'#523442',x<-.2?-.34:-.18,.245,.383,.039,.012,.009)
  }
  oval(cat,'#974135',-.26,.204,.405,.026,.016,.01)
  oval(cat,'#ed8847',.21,.119,.31,.29,.085,.09).rotation.y=.28
  oval(cat,cream,-.04,.115,.38,.097,.075,.075)
}
export function bedroom() {
  const room = new T.Group()
  room.name=ids.room
  shell(room)
  bed(room)
  work(room)
  decor(room)
  return room
}

export function furnish(room:T.Group,income:Income){
  room.traverse(obj=>{
    if(['low','middle','high'].includes(obj.name)) obj.visible=obj.name===income
    if(obj.name==='drawers' || obj.name==='round') obj.visible=income!=='low'
  })
}
