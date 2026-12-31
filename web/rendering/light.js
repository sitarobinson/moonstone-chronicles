import {
 Color,DataTexture,DataUtils,DirectionalLight,EquirectangularReflectionMapping,Fog,
 HalfFloatType,HemisphereLight,LinearFilter,MathUtils,RGBAFormat,Vector3
} from 'three'
import {farBank,landing,shrine} from '../gameplay/reaches.js'
import {dawnLights,dawnRoom,vaultedSky} from './dawn.js'
import {skydome} from './dome.js'

// The same warm sky and cool horizon light the varnish, silk and metal.
// Broad bright panels in the environment give curved surfaces reflections
// even in the shade of an eave.
function reflections(){
 const w=256,h=128,pixels=new Uint16Array(w*h*4)
 const sun=new Vector3(-.4,.83,.45).normalize()
 const direction=new Vector3()
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=(x/w-.5)*2*Math.PI,b=(y/h-.5)*Math.PI
  direction.set(Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a))
  const t=direction.y
  const sky=new Color(0xffdfbc).lerp(new Color(0x79caff),Math.max(0,t))
  if(t<0)sky.lerp(new Color(0xb18369),Math.min(1,-t*4))
  const panel=Math.max(0,direction.dot(sun))**36*6+
    (t>.15&&t<.67&&Math.cos(4*a)>.72?2:0)
  sky.multiplyScalar(t<0?.21:.49).addScalar(panel)
  const offset=4*(y*w+x)
  for(const [i,c] of [sky.r,sky.g,sky.b,1].entries())pixels[offset+i]=DataUtils.toHalfFloat(c)
 }
 const texture=new DataTexture(pixels,w,h,RGBAFormat,HalfFloatType)
 texture.mapping=EquirectangularReflectionMapping
 texture.minFilter=texture.magFilter=LinearFilter
 texture.needsUpdate=true
 return texture
}

// The valley's high ridgeline hides the geometric horizon. Lift the arc
// near the mountains while keeping compass bearings and transit intact.
export function skyElevation(altitude){
 const elev=altitude*Math.PI/180
 return elev+Math.max(0,19+Math.min(0,altitude)*2.6)*Math.PI/180*Math.cos(elev)
}
function direction(out,{altitude,azimuth}){
 const az=azimuth*Math.PI/180,angle=skyElevation(altitude)
 return out.set(Math.sin(az)*Math.cos(angle),Math.sin(angle),-Math.cos(az)*Math.cos(angle))
}

// Both banks of a crossing meet the adjacent region's horizon exactly.
const daylight=[0xbedff3,0x201741,0x337c7e,0x94c8ec].map(c=>new Color(c))
const moonlight=[0x53669c,0x16112f,0x16344b,0x455c90].map(c=>new Color(c))
const bankColor=new Color()
const sunset=new Color(0xff996c)
const templeFog=new Color(0x100e20)
const smooth=MathUtils.smoothstep
export function horizon(out,area,{night,gold},road,z){
 if(road){
  const from=smooth(z,12,landing.z),to=smooth(-z,11,-farBank.z)
  const bank=from?area:area+1
  out.setHex(road.sky).lerp(moonlight[area+1],.87*night)
  bankColor.copy(daylight[bank]).lerp(moonlight[bank],night)
  out.lerp(bankColor,from+to)
 }else out.copy(daylight[area]).lerp(moonlight[area],night)
 return out.lerp(sunset,.66*gold)
}

export function light(scene,renderer,studio=false,air){
 if(studio)scene.background=new Color(0xc5c4d3)
 else scene.fog=new Fog(0xbedff3,1,124)
 const sky=studio?null:skydome(air),u=sky?.material.uniforms
 if(sky)scene.add(sky)
 const sun=new DirectionalLight(0xffe5c2,2.84)
 sun.position.set(-18,41,34)
 sun.castShadow=true
 const max=renderer.capabilities.maxTextureSize
 const resolution=Math.min(max,innerWidth<800?1536:3072)
 sun.shadow.mapSize.set(resolution,resolution)
 Object.assign(sun.shadow.camera,{left:-26,right:26,bottom:-27,top:27,near:.5,far:116})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.000095;sun.shadow.normalBias=.018;sun.shadow.radius=2.25
 const bounce=new HemisphereLight(0xc6deff,0xffb796,1.15)
 const rim=new DirectionalLight(0xffe9cc,1.01)
 rim.position.set(8,11,-16)
 scene.add(sun,sun.target,bounce,rim)
 const interior=studio?null:dawnLights(true)
 if(interior){
  interior.position.x=shrine
  interior.visible=false
  scene.add(interior)
 }
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 if(hdr){
  scene.environment??=reflections()
  scene.environmentIntensity=.81
 }
 const scratch=new Color(),key=new Vector3(),fill=new Vector3(),directional=new Vector3()
 let last
 return (cam,g,shadowCenter=null,state,reuseShadow=false)=>{
  // The editor and studio keep a neutral backdrop. Temple chambers have
  // their own light, while the outdoor view in their door follows the sky.
  const r=g.reaches,temple=!studio&&r.temple
  // Refresh on sky changes, jumps and transitions. Elsewhere
  // the projection moves with the player and must be current every frame.
  const street=reuseShadow&&!studio&&!r.active&&g.room<0&&g.laneRoom<0&&!g.jump&&
   !g.porchSeat&&!shadowCenter&&!cam.userData.cutTemple&&state===last
  sun.shadow.autoUpdate=!street
  if(shadowCenter)sun.target.position.copy(shadowCenter)
  else sun.target.position.set(0,0,0)
  if(sky)sky.visible=!temple
  const dawn=temple&&dawnRoom(r.area,r.chamber)
  if(interior)interior.visible=dawn
  sun.visible=bounce.visible=rim.visible=!dawn
  if(dawn){
   interior.userData.aim(r.chamber,state)
   scene.fog.color.setHex(0x653a4c)
   scene.background=vaultedSky
   if(hdr)scene.environmentIntensity=.39
   last=null
   return
  }
  if(temple||studio){
   if(temple){
    scene.fog.color.copy(templeFog)
    scene.background=templeFog
   }
   if(hdr)scene.environmentIntensity=.81
   sun.position.set(-18,41,34).add(sun.target.position)
   sun.shadow.intensity=1
   sun.intensity=temple?1.45:2.84
   sun.color.setHex(temple?[0xffca87,0x99afff,0x93ffda,0xb0deff][r.area]:0xffe5c2)
   bounce.color.setHex(0xc6deff)
   bounce.groundColor.setHex(0xffb796)
   bounce.intensity=hdr?.97:1.62
   rim.color.setHex(0xffe9cc)
   rim.position.set(8,11,-16)
   rim.intensity=.77
   last=null
   return
  }
  const {night,gold}=state,inside=g.room>=0||g.laneRoom>=0
  scene.background=null
  sky.position.copy(cam.position)
  u.clock.value=g.t
  horizon(scene.fog.color,r.area,state,r.road,g.pos.z)
  u.horizon.value.copy(scene.fog.color)
  if(last!==state){
   last=state
   direction(u.sun.value,state.sun)
   direction(u.moon.value,state.moon)
   u.sunUp.value=smooth(state.sun.altitude,-.7,.08)
   u.moonUp.value=smooth(state.moon.altitude,-.7,.08)
   u.bright.value.fromArray(state.bright)
   u.dusk.value=night
   u.gold.value=gold
   if(hdr)scene.environmentIntensity=.81-.58*night
   // Reuse the single shadow projection for sun, moon and diffuse starlight.
   // Keep the light above the ridge, even on a moonless night.
   fill.set(-.45,.85,.38).lerp(u.moon.value,smooth(state.moon.altitude,-2,8)*(.53+.47*state.fraction))
   fill.y=Math.max(.53,fill.y)
   key.copy(u.sun.value)
   key.y=Math.max(.56,key.y)
   directional.copy(key.lerp(fill,night).normalize().multiplyScalar(59))
   sun.color.setHex(0xffe5c2).lerp(scratch.setHex(0xffab68),gold).lerp(scratch.setHex(0x94baff),night)
   sun.intensity=2.84*(1-night)+night*(1.05+.24*state.fraction*u.moonUp.value)
   bounce.color.setHex(0xc6deff).lerp(scratch.setHex(0x96b6ff),night)
   bounce.groundColor.setHex(0xffb796).lerp(scratch.setHex(0xa685b1),night)
   rim.color.setHex(0xffe9cc).lerp(scratch.setHex(0x82a7ff),night)
   rim.position.set(-key.x,1.1,-key.z)
  }
  // Keep the moving shadow map on the party and shorten shadows on narrow trails.
  const marsh=r.road&&r.area===0
  const trail=r.trail?(marsh?smooth(landing.z-g.pos.z,0,6):1):0
  const reach=1-.55*trail
  sun.position.copy(directional)
  sun.position.x*=reach
  sun.position.z*=reach
  sun.position.add(sun.target.position)
  sun.shadow.intensity=1-.62*trail
  bounce.intensity=(hdr?.97:1.62)*(1-.24*night)+(inside?.36+.35*night:0)
  rim.intensity=inside?.32:.77-.23*night
 }
}
