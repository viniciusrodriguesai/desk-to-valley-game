import * as T from 'three'
import { box, group, oval, shadow, cylinder } from './props'
import { palette, type Look, type State } from '../../simulation/game.ts'
import { environment } from '../../assets/manifest.ts'

const cloth=()=>new T.MeshStandardMaterial({roughness:.86})
const hair=cloth(), skin=cloth(), shirt=cloth(), rib=cloth(), pouch=cloth()
const ink='#251a32', denim='#394565', cream='#fff1ce'
type Point=[number,number,number]
function limb(parent:T.Group,color:string|T.Material,a:Point,b:Point,r:number){
  const start=new T.Vector3(...a), end=new T.Vector3(...b)
  const center=start.clone().lerp(end,.5)
  const part=cylinder(parent,color,center.x,center.y,center.z,r,start.distanceTo(end))
  part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize())
  oval(parent,color,...a,r)
}

function face(parent:T.Group,sleeping:boolean){
  const head=group(parent,'head',0,1.48,0)
  box(head,skin,0,0,0,.52,.5,.46,.20)
  oval(head,hair,0,.025,-.084,.304,.293,.24)
  oval(head,hair,0,.192,-.018,.32,.185,.292)
  for(const side of [-1,1]){
    oval(head,skin,side*.256,-.03,.002,.06,.077,.046)
    oval(head,hair,side*.25,.1,.042,.053,.126,.086)
    oval(head,ink,side*.115,-.035,.224,.025,sleeping?.009:.042,.015)
    if(!sleeping) oval(head,cream,side*.115-.005,-.019,.237,.008)
    oval(head,'#b95649',side*.164,-.092,.203,.044,.02,.018)
    oval(head,hair,side*.115,.045,.226,.043,.011,.01).rotation.z=side*.1
  }
  oval(head,ink,0,-.129,.228,.037,.01,.008)
  for(const [x,y,r] of [[-.21,.15,.105],[-.102,.175,.135],[.035,.21,.112],[.166,.19,.117],[.237,.143,.073]]){
    oval(head,hair,x,y,.172,r,r*.87,r*.86).rotation.z=.4
  }
  return head
}

function model(parent:T.Group,pose:State['pose']){
  const coding=pose==='code', reading=pose==='study', sleeping=pose==='rest'
  const root=group(parent,pose)
  if(coding) {
    root.position.set(-.46,.07,-1.06)
    root.rotation.y=Math.PI+.17
  } else if(sleeping){
    root.position.set(-.49,1.035,1.51)
    root.rotation.set(0,Math.PI/2-.2,Math.PI/2,'ZXY')
  } else {
    root.position.set(.62,.043,.045)
    root.rotation.y=reading?1.14:.58
    shadow(root,0,0,1.08,.71)
  }
  const head=face(root,sleeping)
  head.rotation.x=reading?.37:coding?.16:sleeping?.06:-.17
  if(coding) head.position.z=.1
  cylinder(root,skin,0,1.225,0,.105,.19)
  // Ribbed hoodie, hood, drawstrings and pouch.
  box(root,shirt,0,.955,0,.5,.56,.346,.136)
  box(root,rib,0,.726,0,.484,.089,.335,.04)
  box(root,rib,0,1.132,-.145,.49,.25,.236,.11)
  box(root,pouch,0,.87,.166,.313,.128,.04,.038)
  for(const side of [-1,1]){
    cylinder(root,cream,.06*side,1.1,.177,.012,.155)
    const shoulder:Point=[side*.234,1.103,0]
    const elbow:Point=[side*.317,coding?.952:.89,reading?.149:coding?.31:.02]
    const hand:Point=[side*(reading?.222:coding?.171:.303),reading?1.005:coding?.946:.695,reading?.359:coding?.62:sleeping?.165:.088]
    limb(root,shirt,shoulder,elbow,.102)
    limb(root,shirt,elbow,hand,.089)
    oval(root,skin,...hand,.086,.084,.096)
    const x=.128*side
    const knee:Point=[x,coding?.635:.39,coding?.402:0]
    limb(root,denim,[x,.705,0],knee,.116)
    limb(root,denim,knee,[x,coding?.19:.124,knee[2]],.102)
    const foot=group(root,'sneaker',x,coding?.08:0,knee[2]+.045)
    box(foot,cream,0,.06,0,.219,.12,.332,.058)
    box(foot,'#c26045',0,.114,-.026,.212,.108,.264,.05)
    box(foot,cream,0,.146,.042,.125,.043,.049,.02)
    if(reading){
      const page=group(root,'book',0,1.058,.396)
      page.rotation.set(-.77,side*.23,0)
      box(page,'#b2423d',side*.13,0,0,.26,.314,.036,.016)
      box(page,cream,side*.13,0,-.031,.24,.296,.04,.01)
      box(page,'#ffbf54',side*.13,.047,.021,.166,.035,.009)
    }
  }
  return root
}

export function avatar(room:T.Group){
  const player=group(room,environment.player)
  const models=(['idle','study','code','rest'] as const).map(pose=>model(player,pose))
  return (pose:State['pose'],look:Look)=>{
    hair.color.set(palette.hair[look.hair])
    skin.color.set(palette.skin[look.skin])
    shirt.color.set(palette.hoodie[look.hoodie])
    rib.color.copy(shirt.color).multiplyScalar(.55)
    pouch.color.copy(shirt.color).multiplyScalar(1.35)
    for(const m of models) m.visible=m.name===pose
    const chair=room.getObjectByName('chair')!
    chair.position.set(pose==='code'?-.46:-.38,0,pose==='code'?-1.06:-.91)
    chair.rotation.y=pose==='code'?.17:.29
    room.getObjectByName('cushion')!.visible=pose!=='rest'
  }
}
