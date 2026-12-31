import {
 AdditiveBlending,AmbientLight,BufferGeometry,Color,DataTexture,DoubleSide,Float32BufferAttribute,Group,HemisphereLight,LinearFilter,MathUtils,Mesh,
 MeshBasicMaterial,PlaneGeometry,PointLight,ShaderMaterial,SpotLight,SRGBColorSpace
} from 'three'
import {dawnGlass} from './dawnGlass.js'

// Only the Seal Gallery, Orrery and Sunplume's chamber use this lighting.
export const dawnRoom=(area,room)=>area===0&&(room===0||room===4||room===2)

// A curved falloff beyond the cornices suggests a vault without covering
// the room when the camera rises over the boards.
function vault(){
 const n=128,pixels=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const d=Math.hypot((x+.5)/n-.5,((y+.5)/n-.5)*.72)
  const t=Math.max(0,1-1.54*d)
  pixels.set([22+111*t,15+48*t,39+29*t,255],(y*n+x)*4)
 }
 const gradient=new DataTexture(pixels,n,n)
 gradient.colorSpace=SRGBColorSpace
 gradient.magFilter=LinearFilter
 gradient.needsUpdate=true
 return gradient
}
export const vaultedSky=vault()

// Sunlight through the gallery windows. It fades out as the sun reaches
// the horizon and turns amber near sunrise and sunset. Lamps stay lit.
const sunlight={value:new Color(1,1,1)}
const amber=new Color(1,.62,.34),lampKey=new Color(0xffb767),dayKey=new Color(0xffe6b6)
const sunPane=new Color(1.74,1.74,1.74),moonPane=new Color(.2,.25,.42)
const shadePane=new Color(.44,.52,.68),darkPane=new Color(.13,.17,.29)
function sunThrough(sky){
 const day=sky?MathUtils.smoothstep(sky.sun.altitude,-1,9):1
 sunlight.value.setRGB(1,1,1).lerp(amber,sky?.gold??0).multiplyScalar(day)
 shafts.visible=poolLight.visible=day>0
 if(glazing){
  glazing.color.copy(moonPane).lerp(sunPane,day)
  entranceGlass.color.copy(darkPane).lerp(shadePane,day)
 }
 return day
}

// Coordinates are relative to the chamber. The small view through the doors
// uses the same lights without rendering a second shadow map.
export function dawnLights(shadows){
 const lights=new Group()
 lights.name='Dawn interior lights'
 const key=new SpotLight(0xffe6b6,120,27,1.04,.74,1.53)
 const fill=new HemisphereLight(0xb3caff,0xe2a18d,1)
 key.target.position.set(-.45,0,1.6)
 key.castShadow=shadows
 key.shadow.mapSize.set(1536,1536)
 key.shadow.camera.near=.3
 key.shadow.normalBias=.018
 key.shadow.bias=-.00014
 key.shadow.radius=2
 lights.add(key,key.target,new AmbientLight(0xffd6bf,.17),fill)
 function pool(x,y,z,power,range){
  const lamp=new PointLight(0xffb560,power,range,1.8)
  lamp.position.set(x,y,z)
  lights.add(lamp)
  return lamp
 }
 const north=[-4.78,4.78].map(x=>pool(x,3.2,-9,24,8.5))
 pool(8.61,2.57,4.78,16,8.2)
 pool(-2.04,2.47,7.75,20,8.6)
 let current,shine
 lights.userData.aim=(room,sky)=>{
  const day=sunThrough(sky)
  if(current===room&&shine===day)return
  current=room;shine=day
  // The inner rooms take their key light from the west hanging lantern.
  if(room===0)key.position.set(-4.78,5.34,-9.17)
  else key.position.set(-8.36,4.69,-3.16)
  // After dark the gallery's key drops to the glow of its hanging lantern.
  key.intensity=room===0?MathUtils.lerp(46,120,day):120
  if(room===0)key.color.copy(lampKey).lerp(dayKey,day)
  else key.color.setHex(room===4?0xffefda:0xffe6b6)
  fill.color.setHex(room===4?0x92baff:0xb3caff)
  for(const lamp of north){
   // Gallery windows, the Orrery's candles, or Sunplume's braziers.
   lamp.position.y=room===0?3.2:room===4?1.91:2.57
   lamp.intensity=room===0?MathUtils.lerp(9,24,day):room===4?10:20
  }
 }
 return lights
}

// Sunlit panes cast the same pattern on the flagstones at a softer
// level of detail. The entrance glass shares the pattern in cool shade.
let glazing,entranceGlass
const glass={value:null}
const lightPlane={
 uniforms:{glass,sunlight},transparent:true,depthWrite:false,side:DoubleSide,blending:AdditiveBlending,forceSinglePass:true,
 vertexShader:`varying vec2 pane;
 void main(){
  pane=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
}
const shafts=new ShaderMaterial({...lightPlane,
 fragmentShader:`varying vec2 pane;
 uniform sampler2D glass;
 uniform vec3 sunlight;
 void main(){
  float x=pane.x,y=pane.y;
  float edge=1.-smoothstep(.23,.5,abs(x-.5));
  float glow=edge*smoothstep(0.,.62,y)*(1.-smoothstep(.81,1.,y));
  vec3 tint=textureLod(glass,vec2(x,.33),4.3).rgb;
  vec3 light=mix(vec3(1.,.65,.24),tint,.56);
  float streaks=.75+.25*cos(37.*(x-.5));
  gl_FragColor=vec4(light*sunlight,glow*streaks*.6);
 }`
})
const poolLight=new ShaderMaterial({...lightPlane,
 fragmentShader:`varying vec2 pane;
 uniform sampler2D glass;
 uniform vec3 sunlight;
 void main(){
  // The arched end falls farthest from the window. Let the seams soften
  // with distance and fade out where the sill shades the floor.
  vec3 light=textureLod(glass,pane,2.37+pane.y*.73).rgb;
  vec3 bloom=textureLod(glass,pane,4.4).rgb;
  float arch=length(vec2((pane.x-.5)*2.4,max(0.,pane.y*4.8-3.55)));
  float edge=(1.-smoothstep(.63,1.16,arch))*smoothstep(0.,.44,pane.y);
  gl_FragColor=vec4((light+.2*bloom)*sunlight,edge*.61);
 }`
})
// Small camera-facing quads share the simulation clock. Their centres
// run down the oblique pane, so no flecks drift over the puzzle boards.
function dustMaterial(time){
 return new ShaderMaterial({
  uniforms:{clock:time,sunlight},transparent:true,depthWrite:false,blending:AdditiveBlending,
  vertexShader:`uniform float clock;
   attribute float seed;
   varying vec2 corner;
   varying float glow;
   void main(){
    corner=uv;
    float phase=seed+clock*(.46+.2*sin(seed));
    float t=fract(seed*.671+clock*(.026+.018*cos(seed)));
    vec3 p=vec3(position.x+.23*sin(phase),5.8*(1.-t),position.z+7.3*t+.15*cos(phase));
    glow=sin(3.14159*t)*(.68+.22*cos(phase*2.));
    vec4 view=modelViewMatrix*vec4(p,1.);
    view.xy+=uv*(.042+.016*sin(seed));
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:`varying vec2 corner;
   varying float glow;
   uniform vec3 sunlight;
   void main(){
    float alpha=1.-smoothstep(0.,1.,length(corner));
    gl_FragColor=vec4(vec3(1.,.81,.47)*sunlight,glow*alpha);
   }`
 })
}
function dust(seed){
 const geometry=new BufferGeometry(),points=[],uv=[],seeds=[],indices=[]
 for(let k=0;k<40;k++){
  const u=k*2.41+seed,j=k*4
  for(let i=0;i<4;i++)points.push(1.18*Math.sin(3.71*u),0,.64*Math.cos(u))
  seeds.push(u,u,u,u)
  indices.push(j,j+1,j+2,j,j+2,j+3)
  uv.push(-1,-1,1,-1,1,1,-1,1)
 }
 geometry.setAttribute('position',new Float32BufferAttribute(points,3))
 geometry.setAttribute('seed',new Float32BufferAttribute(seeds,1))
 geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
 geometry.setIndex(indices)
 return geometry
}
function beam(wall,x,motes,seed){
 // A single shear keeps the motes, shafts and projected panes aligned.
 const light=new Group()
 light.matrixAutoUpdate=false
 light.scale.z=.96
 light.matrix.makeShear(0,0,0,0,.28,0).scale(light.scale).setPosition(x,0,-9.8)
 wall.add(light)
 const pane=new Mesh(new PlaneGeometry(3.84,Math.hypot(5.8,7.3)),shafts)
 pane.name='Dawn window light'
 pane.position.set(0,2.9,3.65)
 pane.rotation.x=-Math.atan2(7.3,5.8)
 const patch=new Mesh(new PlaneGeometry(3.15,6.04),poolLight)
 patch.name='Stained glass on flagstones'
 patch.position.set(0,.026,4.28)
 patch.rotation.x=Math.PI/2
 patch.renderOrder=-1
 const specks=new Mesh(dust(seed),motes)
 specks.name='Sunlit dust'
 specks.frustumCulled=false
 specks.userData.ownsMaterial=true
 light.add(pane,patch,specks)
}
export function galleryWindows([north,,south],time){
 if(!glazing){
  glass.value=dawnGlass()
  glazing=new MeshBasicMaterial({map:glass.value,alphaTest:.5})
  glazing.color.copy(sunPane)
  entranceGlass=glazing.clone()
  entranceGlass.color.copy(shadePane)
 }
 const motes=dustMaterial(time)
 let seed=0
 for(const wall of [north,south])for(const x of [-4.78,4.78]){
  const pane=new Mesh(new PlaneGeometry(2.4,4.8),wall===south?entranceGlass:glazing)
  pane.name='Dawn stained glass'
  pane.position.set(x,3.4,-9.81)
  wall.add(pane)
  if(wall===north)beam(wall,x,motes,seed++)
 }
}
