import * as T from 'three'
import { classic, type Income, type State } from '../../simulation/game.ts'
import { avatar } from '../objects/avatar'
import { bedroom,furnish } from '../objects/bedroom'
import { interactions } from '../../assets/manifest'
import { bay } from '../objects/bay'

const roomTarget = new T.Vector3(0,1.3,0)
const roomDistance = 12
const roomElevation = T.MathUtils.degToRad(29)
const defaultAngle = 34

export function createView(canvas:HTMLCanvasElement, lost:()=>void) {
  const context = canvas.getContext('webgl2',{alpha:true,antialias:true})
  if (!context) return null
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  const room = bedroom()
  const sun = new T.DirectionalLight('#ffdfbd',2.08)
  sun.position.set(3,7,4)
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-4,right:4,top:5,bottom:-4,near:.1,far:20})
  sun.shadow.normalBias=.018
  sun.shadow.bias=-.0004
  const fill=new T.HemisphereLight('#fff6ff','#ffd4ea',1.63)
  const pane=room.getObjectByName('window')!.children[0] as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  scene.add(room,sun,fill)
  const fixedCamera = new T.OrthographicCamera(-1,1,1,-1,.1,60)
  fixedCamera.position.set(10,11.3,10)
  fixedCamera.lookAt(roomTarget)
  const roomCamera = new T.PerspectiveCamera(40,1,.1,60)
  let camera:T.Camera = roomCamera
  let angle = defaultAngle
  let orbitFrame = 0
  const pose=avatar(room)
  let menu = true, creator=false, low=false
  let current=''
  const targets:T.Object3D[]=[]
  let leaveBay:(()=>void)|undefined
  function draw(screen:'menu'|'creator'|'hud'|'bay',income:Income,action:State['pose'],look=classic,night=false){
    const key=[screen,income,action,look.skin,look.hair,look.hoodie,night].join('/')
    if(key===current) return
    current=key
    menu=screen!=='hud'
    creator=screen==='creator'
    furnish(room,income)
    pose(action,look)
    if(screen==='bay'){
      night=false
      leaveBay??=bay(scene,room)
    }else if(leaveBay){
      leaveBay()
      leaveBay=undefined
    }
    room.visible=!leaveBay
    canvas.setAttribute('aria-label',leaveBay?'Bay Area technology terrace':'3D bedroom')
    sun.color.set(night?'#becaff':'#ffdfbd')
    sun.intensity=night?1.17:2.08
    fill.intensity=night?1.26:1.63
    pane.material.color.set(night?'#829afa':'#ffffff')
    document.getElementById('sky')!.classList.toggle('night',night)
    targets.length=0
    room.traverseVisible(obj=>{if(obj.castShadow) targets.push(obj)})
    renderer.shadowMap.needsUpdate=true
    layout()
  }
  function quality(value:boolean){
    low=value
    renderer.shadowMap.enabled=!low
    renderer.shadowMap.needsUpdate=!low
    layout()
  }
  function aimRoom(){
    const yaw=T.MathUtils.degToRad(angle)
    const horizontal=roomDistance*Math.cos(roomElevation)
    roomCamera.position.set(horizontal*Math.sin(yaw),roomTarget.y+roomDistance*Math.sin(roomElevation),horizontal*Math.cos(yaw))
    roomCamera.lookAt(roomTarget)
  }
  function orbit(delta:number|null){
    const next=delta===null ? defaultAngle : T.MathUtils.clamp(angle+delta,18,60)
    if(next===angle || camera!==roomCamera || canvas.hidden) return
    angle=next
    if(!orbitFrame) orbitFrame=requestAnimationFrame(()=>{
      orbitFrame=0
      if(camera!==roomCamera || canvas.hidden) return
      aimRoom()
      renderer.render(scene,roomCamera)
    })
  }
  // Offset each projection toward the space left open by the DOM controls.
  function layout() {
    cancelAnimationFrame(orbitFrame)
    orbitFrame=0
    if(canvas.hidden) return
    const w=innerWidth, h=innerHeight
    const stacked=w/h<=1.1
    const compact=w<=640 || h<=560
    const availableH = creator && stacked ? h*.327 : menu ? h*(stacked?.51:.88) : h-(compact?151:210)
    const availableW = w*(menu && !stacked?.505:.94)
    const side=h<=520
    const cx=leaveBay?w*(side?.28:.5):menu && !stacked ? w*.722 : w*.5
    const menuCenter=stacked?.638:h<=430?.38:.46
    const cy=leaveBay?(h-(side?0:170))*.5:creator && stacked ? h*.165 : menu ? h*menuCenter : h*.5-17
    if(creator || leaveBay){
      const scale=leaveBay?Math.min(w*(side?.52:.95)/9.3,(h-(side?20:210))/8.4):
        Math.max(1,Math.min(availableW/7.85,availableH/7.25))
      const offsetY=creator && !stacked ? h*.49 : cy
      fixedCamera.left=-cx/scale
      fixedCamera.right=(w-cx)/scale
      fixedCamera.top=offsetY/scale
      fixedCamera.bottom=(offsetY-h)/scale
      fixedCamera.updateProjectionMatrix()
      camera=fixedCamera
    }else{
      const height=menu && side ? availableH-28 : availableH
      const scale=Math.max(1,Math.min(availableW/8.5,height/7.8))
      roomCamera.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*scale*roomDistance)))
      roomCamera.setViewOffset(w,h,w/2-cx,h/2-cy,w,h)
      aimRoom()
      camera=roomCamera
    }
    const ratio=Math.min(low?1:2,devicePixelRatio)
    if(renderer.getPixelRatio()!==ratio) renderer.setPixelRatio(ratio)
    if(canvas.style.width!==w+'px' || canvas.style.height!==h+'px') renderer.setSize(w,h)
    renderer.render(scene,camera)
  }
  const ray = new T.Raycaster()
  const pointer = new T.Vector2()
  function pick(e:MouseEvent) {
    const {left,top,width,height}=canvas.getBoundingClientRect()
    pointer.set(2*(e.clientX-left)/width-1,1-2*(e.clientY-top)/height)
    ray.setFromCamera(pointer,camera)
    const hit = ray.intersectObjects(targets,false)[0]
    for(let obj:T.Object3D|null=hit?.object ?? null; obj; obj=obj.parent){
      if (interactions[obj.name]) return interactions[obj.name]
    }
  }
  window.addEventListener('resize',layout)
  canvas.addEventListener('webglcontextlost',lost)
  return {draw,pick,quality,orbit}
}
