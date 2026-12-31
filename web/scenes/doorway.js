import {layout,unlocked} from '../gameplay/temples.js'
import {
 Color,DirectionalLight,Fog,Frustum,Group,HemisphereLight,MathUtils,Matrix4,Mesh,
 MeshBasicMaterial,PerspectiveCamera,PlaneGeometry,Scene,Vector3,WebGLRenderTarget
} from 'three'
import {horizon} from '../rendering/light.js'
import {dawnLights,dawnRoom,vaultedSky} from '../rendering/dawn.js'
import {gate,entrance,shrine} from '../gameplay/reaches.js'

// Reuse the destination's actual scenery. A single short view down the
// passage keeps the other region's terrain and sky behind the door frame.
export function doorway(renderer,createMonsters){
 if(!renderer)return ()=>{}
 const target=new WebGLRenderTarget(320,416)
 const glass=new MeshBasicMaterial({map:target.texture,fog:false})
 const view=new Scene(),eye=new PerspectiveCamera(54,320/416,.08,84)
 const interior=new Color(0x211c37)
 view.fog=new Fog(interior,18,36)
 const sun=new DirectionalLight(0xffead0,2.5)
 const actors=new Group(),pose=createMonsters(actors)
 const ambient=new HemisphereLight(0xe4eeff,0xffc6b9,2)
 const cool=new Color(0x94baff)
 const interiorLights=dawnLights(false)
 interiorLights.visible=false
 view.add(sun,ambient,actors,interiorLights)
 function lightRoom(vaulted){
  interiorLights.visible=vaulted
  sun.visible=ambient.visible=!vaulted
 }
 const corner=new Vector3(),matrix=new Matrix4(),frustum=new Frustum()
 let screen,previous,last=-1,angle=0,heading
 function addScreen(portal){
  const {z,y}=portal.userData.threshold
  if(!portal.userData.view){
   const plane=new Mesh(new PlaneGeometry(3.32,5.46-y),glass)
   plane.name='Beyond the doorway'
   plane.position.set(0,(5.46+y)/2,z+.012)
   plane.visible=false
   portal.add(plane)
   portal.userData.view=plane
  }
 }
 function draw(game,camera,current,dawn,village,sheet,daylight){
  if(screen){screen.visible=false;screen=null}
  const r=game.reaches,i=r.area
  if(camera.isOrthographicCamera||r.road||game.room>=0)return
  const inside=r.temple
  if(!inside&&(!game.passage||game.pos.z> -3))return
  // Keep one render target. Pick the open arch the camera faces and
  // rotate the view down its matching passage in the destination.
  camera.getWorldDirection(corner)
  const side=!inside?0:Math.abs(corner.x)>Math.abs(corner.z)?(corner.x<0?1:3):corner.z>0?2:0
  const south=side===2
  if(inside&&!r.openSide(side)&&game.grilleSide!==side)return
  const portal=inside?current.userData.walls[side]:(i?current.userData:dawn).building
  if(!portal.visible)return
  const {z,y}=portal.userData.threshold
  portal.updateWorldMatrix(true,false)
  const local=portal.worldToLocal(corner.copy(camera.position))
  if(local.z<=z)return
  const shift=MathUtils.clamp(local.x/(local.z-z),-.62,.62)
  addScreen(portal)
  screen=portal.userData.view
  screen.updateWorldMatrix(false,false)
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  if(!frustum.intersectsObject(screen))return
  const room=inside?r.links[side]:0
  const outside=room<0
  const source=outside?(i?sheet(i,false,-1,null,true):village):sheet(i,true,room,null,true)
  if(!source){screen.visible=false;return}
  screen.visible=true
  // Moving actors update at 15 fps. Stationary views only need a new
  // frame when the player changes the angle or the destination changes.
  if(previous===source.id&&side===heading&&game.t>=last&&Math.abs(shift-angle)<.014&&game.t-last<(room>0?1/15:.4))return
  previous=source.id;last=game.t;angle=shift;heading=side
  const night=outside?daylight.night:0
  const vaulted=dawnRoom(i,room)
  lightRoom(vaulted)
  if(vaulted)interiorLights.userData.aim(room,daylight)
  const sky=outside?horizon(new Color(),i,daylight):interior
  view.background=vaulted?vaultedSky:sky
  view.fog.color.copy(sky)
  view.fog.near=outside?10:18
  view.fog.far=outside?42:36
  sun.intensity=2.5-1.32*night
  sun.color.setHex(0xffead0).lerp(cool,night)
  ambient.intensity=2-.84*night
  ambient.color.setHex(0xe4eeff).lerp(cool,night)
  const x=outside&&!i?gate.x:0,h=outside?(i?i===3?14:0:gate.y):0
  const start=outside?entrance.z+.38:south?-8.8:7.82,forward=south?1:-1
  // Match the clear opening above each landing. Frame the floor and
  // both sides of the destination, including the separated twin guards.
  eye.aspect=3.32/(5.46-y)
  eye.fov=outside?78:room===1&&i===0?100:room>=3?95:88
  eye.updateProjectionMatrix()
  eye.position.set(x-forward*shift*1.3,h+(outside?3.1:4.18),start)
  eye.lookAt(x+forward*shift*4,h+(room===2?1.9:.75),start+forward*11)
  sun.position.set(-8,15,-forward*13)
  if(side%2){
   const dir=side===1?-1:1
   eye.position.set(-dir*8.64,room>=3?5.1:4.18,-dir*shift*1.3)
   eye.lookAt(dir*2.2,room>=3?.46:1.45,dir*shift*4)
  }
  actors.visible=room===1||room===2||room>=5
  if(actors.visible)pose({t:game.t,pos:{x:shrine,z:5},reaches:{
   area:i,chamber:room,temple:true,creatures:room>=5?[r.trial.sentries[room-5]]:room===2?[r.boss]:r.trial.guards
  }})
  const state=outside&&!i?dawn:source.userData
  const parent=source.parent,position=source.position.clone(),saved=new Map()
  function show(node,visible){
   if(!node)return
   saved.set(node,node.visible)
   node.visible=visible
  }
  const oldTarget=renderer.getRenderTarget()
  try{
   // Never render a view into itself or change the live camera's cutaways.
   glass.visible=false
   view.add(source)
   source.position.set(0,0,0)
   show(source,true)
   if(outside){
    state.openGate?.(r.trailOpen?1:0)
    show(state.building,false)
    show(state.shortcut,!r.ready)
   }else{
    state.walls.forEach((wall,j)=>show(wall,j!==(side+2)%4))
    state.clues?.(r.trial,game.t)
    show(state.bars,!unlocked(r.trial,room,layout[room][0]))
   }
   renderer.setRenderTarget(target)
   renderer.render(view,eye)
  }finally{
   renderer.setRenderTarget(oldTarget)
   parent.add(source)
   source.position.copy(position)
   for(const [node,visible] of saved)node.visible=visible
   glass.visible=true
  }
 }
 // Both render targets use linear colour. Start compiling the bridge
 // materials or the view through a door during background scene loading.
 draw.addScreen=addScreen
 draw.prepare=(land,world,interior,vaulted=false)=>{
  if(!renderer.compile)return
  const previous=renderer.getRenderTarget()
  try{
   renderer.setRenderTarget(target)
   if(interior)lightRoom(vaulted)
   renderer.compile(land,eye,interior?view:world)
  }finally{
   renderer.setRenderTarget(previous)
  }
 }
 return draw
}
