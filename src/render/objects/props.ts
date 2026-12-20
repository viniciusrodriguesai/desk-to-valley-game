import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

type Parent = T.Object3D
type Finish = string | T.Material
const colors = new Map<string,T.Material>()
export function disposeProps(root:T.Group){
  const shared=new Set(colors.values())
  root.removeFromParent()
  root.traverse(obj=>{
    if(obj instanceof T.Mesh){
      obj.geometry.dispose()
      if(!shared.has(obj.material)) obj.material.dispose()
    }
  })
}
function finish(c: Finish) {
  if (typeof c !== 'string') return c
  if (!colors.has(c)) colors.set(c, new T.MeshStandardMaterial({color:c,roughness:.86}))
  return colors.get(c)!
}
export function group(p:Parent, name:string, x=0,y=0,z=0) {
  const g = new T.Group()
  g.name = name
  g.position.set(x,y,z)
  p.add(g)
  return g
}
function mesh(p:Parent, geo:T.BufferGeometry, c:Finish, x:number,y:number,z:number) {
  const m = new T.Mesh(geo,finish(c))
  m.castShadow = m.receiveShadow = true
  m.position.set(x,y,z)
  p.add(m)
  return m
}
export function box(p:Parent,c:Finish,x:number,y:number,z:number,w:number,h:number,d:number,r=0) {
  return mesh(p,r ? new RoundedBoxGeometry(w,h,d,2,r) : new T.BoxGeometry(w,h,d),c,x,y,z)
}
export function cylinder(p:Parent,c:Finish,x:number,y:number,z:number,r:number,h:number,base=r) {
  return mesh(p,new T.CylinderGeometry(r,base,h,24),c,x,y,z)
}
export function oval(p:Parent,c:Finish,x:number,y:number,z:number,w:number,h=w,d=w) {
  const m = mesh(p,new T.SphereGeometry(1,16,10),c,x,y,z)
  m.scale.set(w,h,d)
  return m
}
export function lit(color:string) { return new T.MeshBasicMaterial({color}) }

export function paint(draw:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
const soft = paint(ctx => {
  const g = ctx.createRadialGradient(256,256,0,256,256,256)
  g.addColorStop(0,'white')
  g.addColorStop(.45,'rgba(255,255,255,.38)')
  g.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0,0,512,512)
})
export function shadow(p:Parent,x:number,z:number,w:number,d:number,y=.003) {
  const m = new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
    map:soft,color:'#361d36',transparent:true,opacity:.6,depthWrite:false
  }))
  m.rotation.x = -Math.PI/2
  m.position.set(x,y,z)
  p.add(m)
}
export function glow(p:Parent,x:number,y:number,z:number,size:number) {
  const m = new T.Sprite(new T.SpriteMaterial({ map:soft,color:'#ffaf53',opacity:.46,
    blending:T.AdditiveBlending,depthWrite:false,transparent:true }))
  m.position.set(x,y,z)
  m.scale.setScalar(size)
  p.add(m)
}
export function plant(p:Parent,x:number,y:number,z:number,s:number) {
  const pot = group(p,'plant',x,y,z)
  pot.scale.setScalar(s)
  cylinder(pot,'#f7cca0',0,.16,0,.22,.32,.165)
  cylinder(pot,'#e69967',0,.29,0,.23,.07)
  cylinder(pot,'#5b3445',0,.33,0,.19,.01)
  for (let i=0; i<13; i++) {
    const stem = group(pot,'stem',0,.32,0)
    stem.rotation.set(0,i*2.4,.28+i*.083,'YXZ')
    oval(stem,['#458379','#77ae74','#3e9d79'][i%3],0,.34-i*.009,0,.105,.4-i*.012,.055)
  }
}
const covers = ['#ec9266','#dfba70','#6ca7ad','#43638a','#eee0ba','#bd6271']
export function books(p:Parent,x:number,y:number,z:number,n:number) {
  for (let i=0;i<n;i++) {
    const h = .29+.055*Math.sin(i*2)
    box(p,covers[i%6],x+i*.092,y+h/2,z,.088,h,.23,.008)
    box(p,'#ffe1ad',x+i*.092,y+h*.73,z+.116,.066,.018,.005)
  }
}

export function landscape() {
  return new T.MeshBasicMaterial({ map:paint(ctx=>{
    const sky = ctx.createLinearGradient(0,0,0,425)
    sky.addColorStop(0,'#454e9c')
    sky.addColorStop(.5,'#cb86ac')
    sky.addColorStop(.78,'#ffaf79')
    sky.addColorStop(1,'#ffe197')
    ctx.fillStyle = sky
    ctx.fillRect(0,0,512,512)
    ctx.fillStyle = '#ffedaf'
    ctx.beginPath()
    ctx.arc(346,287,47,0,7)
    ctx.fill()
    for(let i=0;i<24;i++){
      ctx.fillStyle = '#ffd3af70'
      ctx.fillRect((i*181)%512,110+Math.sin(i*5)*90,38+i,4)
    }
    for (let i=0;i<3;i++) {
      ctx.fillStyle = ['#ae6882','#715887','#434674'][i]
      for(let x=0;x<512;x++){
        ctx.fillRect(x,340+i*45+Math.sin(x/66+i*6)*26+Math.sin(x/37+i)*18,1,240)
      }
    }
    for (let i=0;i<30;i++) {
      const x=i*18, y=430+Math.sin(i*7)*24-Math.abs(x-256)*.34
      ctx.fillStyle = '#23365b'
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x-28,520)
      ctx.lineTo(x+28,520)
      ctx.fill()
    }
  })})
}
