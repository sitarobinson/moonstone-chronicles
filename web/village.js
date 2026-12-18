import {
 BoxGeometry,BufferAttribute,CanvasTexture,Color,CylinderGeometry,DataTexture,DoubleSide,Group,
 LinearFilter,LinearMipmapLinearFilter,MathUtils,Mesh,MeshBasicMaterial,MeshStandardMaterial,
 OctahedronGeometry,PlaneGeometry,PointLight,RGBAFormat,RepeatWrapping,SRGBColorSpace,
 TorusGeometry,Vector2,Vector3
} from 'three'
import {cauldron} from './cauldron.js'
import {batch} from './batch.js'
import {surfacePixels} from './grain.js'
import {chests,lampSites} from '../game.js'
import {gate,trailheads} from './reaches.js'
import {clockSite,sites,height,world,chestHomes} from './sites.js'
import {landmarks} from './landmarks.js'
import {bellSwing} from './bell.js'
import {landscape,plant} from './valley.js'
import {cottage,loft} from './homes.js'
import {chest,poseSunstone,pickupDuration} from './treasures.js'

const {sin,cos,PI}=Math
const common={vertexColors:true,side:DoubleSide}
const pigment=new MeshStandardMaterial({...common,roughness:.73})
const metal=new MeshStandardMaterial({...common,metalness:.63,roughness:.32})
const glow=new MeshBasicMaterial({...common,color:new Color(1.85,1.47,1.18)})
const gold=new Set([0xffc554,0xd38a36,0xffd880,0xf2ac42,0xffe9a0,0xf8b752,0x2b343d,0xd58643])
const standard=o=>o.material.isMeshBasicMaterial?glow:gold.has(o.material.color.getHex())?metal:pigment

function cottageFinish(){
 const n=768,{albedo,normal}=surfacePixels(n)
 const map=(data,srgb=false)=>{
  const tex=new DataTexture(data,n,n,RGBAFormat)
  if(srgb)tex.colorSpace=SRGBColorSpace
  tex.magFilter=LinearFilter;tex.minFilter=LinearMipmapLinearFilter
  tex.anisotropy=4
  tex.generateMipmaps=tex.needsUpdate=true
  return tex
 }
 const rough=new Uint8Array(albedo.length)
 for(let i=0;i<albedo.length;i+=4)rough[i+1]=albedo[i+3]
 const finish=new MeshStandardMaterial({...common,map:map(albedo,true),normalMap:map(normal),
  roughnessMap:map(rough),normalScale:new Vector2(.8,.8)})
 return o=>standard(o)===pigment?finish:standard(o)
}

// Each pair of doors opens onto a single straight cross street.
const lanes=[[0,29,0,-16],[0,-16,gate.x,-16],[gate.x,-16,gate.x,gate.z]]
lanes.push([trailheads[0].x,-13,trailheads[0].x,gate.z],[0,-13,clockSite.x,-13],[clockSite.x,-13,clockSite.x,clockSite.z])
for(let i=0;i<sites.length;i++){
 const [x,z]=world(i,0,3)
 lanes.push([x,z,0,z])
}
function distance(x,z){
 let d=Infinity
 for(const [a,b,c,e] of lanes){
  const t=MathUtils.clamp(((x-a)*(c-a)+(z-b)*(e-b))/((a-c)**2+(b-e)**2),0,1)
  d=Math.min(d,Math.hypot(x-a-(c-a)*t,z-b-(e-b)*t)-(a===c?2:1.48))
 }
 return d
}
function clear(x,z,pad=.15){
 if(Math.abs(x-clockSite.x)<2.35+pad&&Math.abs(z-clockSite.z)<2.3+pad)return false
 for(const [a,b,r,,,width=1] of sites){
  if(Math.abs((x-a)*cos(r)-(z-b)*sin(r))<3.7*width+pad&&Math.abs((x-a)*sin(r)+(z-b)*cos(r))<3.1+pad)return false
 }
 return true
}

// Keep the sniff rehearsal on the same flower route without loading the village.
export function studioFlowers(){
 const flowers=[]
 plant(null,distance,clear,flowers)
 return flowers
}

function outdoors(scene,time,flowers,puppy){
 const terra=new Group(),forest=new Group(),grass=new Group()
 landscape(terra,forest,grass,distance,clear,flowers)
 // Preserve the large indexed leaf and mountain batches in place. Only
 // consolidate the hundreds of small trunks that share the same material.
 const bark=new Group()
 for(const o of [...forest.children]){
  if(o.geometry.attributes.color)o.material=pigment
  else bark.add(o)
 }
 batch(bark,standard)
 stoneSurface(terra)
 const wind=windMaterial(time,puppy)
 for(const o of grass.children){o.castShadow=false;o.material=wind}
 scene.add(terra,forest,bark,grass)
 return terra
}
let sandstone
export function stoneSurface(terra){
 if(!sandstone){
  // World-scale grain stays continuous down the grade. Keep the stones'
  // beveled normals, and add fine pores instead of flattening their facets.
  const grain=new Uint8Array(256*256*4)
  for(let i=0;i<grain.length;i+=4){
   const f=Math.sin(i*12.8787+973.12)*43758.5453
   const u=f-Math.floor(f)
   grain[i]=grain[i+1]=grain[i+2]=255-16*u-49*u**16
   grain[i+3]=255
  }
  const tex=new DataTexture(grain,256,256)
  tex.wrapS=tex.wrapT=RepeatWrapping
  tex.minFilter=LinearMipmapLinearFilter;tex.magFilter=LinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  sandstone=new MeshStandardMaterial({...common,map:tex,bumpMap:tex,bumpScale:.075,roughness:.79})
 }
 for(const obj of terra.children){
  const xyz=obj.geometry.attributes.position
  const uv=new BufferAttribute(new Float32Array(xyz.count*2),2)
  for(let j=0;j<xyz.count;j++)uv.setXY(j,xyz.getX(j)*.2,xyz.getZ(j)*.2)
  obj.geometry.setAttribute('uv',uv)
  obj.material=sandstone
 }
}
export function windMaterial(time,puppy,patrolCenters){
 const wind=new MeshStandardMaterial({...common,roughness:.93})
 if(patrolCenters)wind.defines.PATROL_COUNT=patrolCenters.value.length
 wind.onBeforeCompile=shader=>{
  shader.uniforms.clock=time
  shader.uniforms.puppy=puppy
  if(patrolCenters)shader.uniforms.patrolCenters=patrolCenters
  shader.vertexShader=`attribute float bend; uniform float clock; uniform vec3 puppy;
   #ifdef PATROL_COUNT
    uniform vec2 patrolCenters[PATROL_COUNT];
   #endif
   `+shader.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>
    float gust=sin(.72*position.x+.48*position.z+clock*2.36);
    float rustle=.38*sin(1.91*position.z-.67*position.x+clock*3.93);
    transformed.xz+=bend*vec2(.089,-.033)*(gust+rustle);
    // Stems part under Toto's chest and spring back as he moves on.
    vec2 offset=position.xz-puppy.xz;
    float press=(1.-smoothstep(.15,.87,length(offset)))*min(1.,bend*1.7);
    transformed.xz+=.68*offset*press;
    transformed.y-=.84*max(0.,position.y-puppy.y)*press;
    #ifdef PATROL_COUNT
     // Flatten stems and leaflets together, easing back up behind the feet.
     float nearest=4.;
     for(int i=0;i<PATROL_COUNT;i++){
      vec2 delta=transformed.xz-patrolCenters[i];
      nearest=min(nearest,dot(delta,delta));
     }
     transformed.y*=mix(.018,1.,smoothstep(1.,2.25,nearest));
    #endif
    `)
 }
 return wind
}
// Put the lettering on a separate surface so the grain atlas preserves its UVs.
function cottageSign(root,i){
 if(typeof document==='undefined')return
 const title=['Bakery','Apothecary','Mapmaker','Weaver','Lodge','Grocery'][i]
 const canvas=document.createElement('canvas')
 canvas.width=1024
 canvas.height=224
 const ctx=canvas.getContext('2d')
 const tint='#'+sites[i][4].toString(16).padStart(6,'0')
 const wash=ctx.createLinearGradient(0,0,0,224)
 wash.addColorStop(0,tint)
 wash.addColorStop(1,'#26152a')
 ctx.fillStyle=wash
 ctx.fillRect(0,0,1024,224)
 ctx.lineWidth=9
 ctx.strokeStyle='#ffce74'
 ctx.strokeRect(9,9,1006,206)
 ctx.lineWidth=2
 ctx.strokeRect(24,24,976,176)
 ctx.fillStyle='#ffce74'
 for(const x of [60,964]){
  ctx.beginPath()
  ctx.moveTo(x,77)
  ctx.lineTo(x+19,112)
  ctx.lineTo(x,147)
  ctx.lineTo(x-19,112)
  ctx.fill()
 }
 ctx.font='bold 180px "Snell Roundhand", "Brush Script MT", "Segoe Script", "Apple Chancery", cursive'
 ctx.fillStyle='#fff3c4'
 ctx.textAlign='center'
 ctx.shadowColor='#210d16'
 ctx.shadowBlur=6
 ctx.shadowOffsetY=6
 const metrics=ctx.measureText(title)
 const h=metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent
 ctx.translate(512,112)
 ctx.scale(Math.min(1.23,795/metrics.width),166/h)
 const baseline=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2
 ctx.strokeStyle='#ffe4a6'
 ctx.lineWidth=2
 ctx.strokeText(title,0,baseline)
 ctx.fillText(title,0,baseline)
 const texture=new CanvasTexture(canvas)
 texture.colorSpace=SRGBColorSpace
 texture.anisotropy=8
 const plank=new Mesh(new BoxGeometry(4.34,.91,.21),new MeshStandardMaterial({color:0x552b25}))
 plank.position.set(0,4.17,3.46)
 const lettering=new Mesh(new PlaneGeometry(4.27,.865),new MeshBasicMaterial({map:texture}))
 lettering.position.z=.108
 plank.name=title+' sign'
 plank.add(lettering)
 root.add(plank)
}

export function createVillage(scene,flowers){
 const time={value:0}
 const puppy={value:new Vector3()}
 const terrain=outdoors(scene,time,flowers,puppy)
 const bits={}
 const tower=new Group()
 const clocks=landmarks(tower,lampSites,(key,obj)=>{bits[key]=batch(obj,standard);scene.add(obj)})
 bits.bell.add(bits.clapper)
 const [building,...posts]=tower.children
 // Preserve each dial's outward orientation before merging the stonework.
 for(const {pivot,hour,minute} of clocks){
  tower.attach(pivot)
  batch(hour,standard)
  batch(minute,standard)
 }
 for(const post of posts)batch(post,standard)
 batch(building,standard)
 scene.add(tower)
 let clockSecond
 const finish=cottageFinish()
 const homes=sites.map((site,i)=>{
  const {root,door}=cottage(i)
  batch(root,finish,true);batch(door,finish,true)
  root.add(door);scene.add(root)
  cottageSign(root,i)
  return {root,door,upper:null}
 })
 const simmer=cauldron(homes[1].root)
 const lamp=new PointLight(0xffdca5,0,6.6)
 scene.add(lamp)
 const facet=new OctahedronGeometry(1)
 const glimmer=new MeshBasicMaterial({color:new Color(2.8,1.65,.42)})
 for(let i=0;i<chests.length;i++){
  chest((key,obj)=>bits[key]=obj,i)
  const c=bits['chest'+i],lid=bits['lid'+i],star=bits['sun'+i]
  c.remove(lid,star);batch(c,standard);batch(lid,standard);batch(star,()=>glow)
  c.add(lid,star);c.position.copy(chests[i])
  const sparks=bits['sparks'+i]=new Group()
  c.add(sparks)
  for(let j=0;j<10;j++)sparks.add(new Mesh(facet,glimmer))
  c.position.y+=.945
  c.rotation.y=sites[chestHomes[i]][2]+PI/2
  c.scale.setScalar(.61)
  scene.add(c)
 }
 const coins=Array.from({length:5},()=>{
  const coin=new Group()
  const rim=new Mesh(new CylinderGeometry(.217,.217,.072,32),new MeshStandardMaterial({color:0xffb925,metalness:.4,roughness:.32}))
  rim.rotation.x=PI/2
  coin.add(rim)
  for(const side of [-1,1]){
   const band=new Mesh(new TorusGeometry(.184,.017,8,32),new MeshBasicMaterial({color:0xffe189}))
   band.position.z=side*.039
   const star=new Mesh(new OctahedronGeometry(.131),band.material)
   star.scale.set(.7,1,.34)
   star.position.z=side*.04
   coin.add(star,band)
  }
  scene.add(coin)
  return coin
 })
 return (g,cam,now=Date.now())=>{
  simmer(g)
  coins.forEach((coin,i)=>{
   const p=g.pickups[i]
   coin.visible=!p.taken&&!g.upstairs&&!g.reaches.active
   coin.position.copy(p)
   coin.position.y+=.62+.09*sin(g.t*2+i)
   coin.rotation.y=g.t*1.9+i
  })
  // Sample local wall time independently of the adventure and its pauses.
  const second=Math.floor(now/1000)
  if(second!==clockSecond){
   clockSecond=second
   const local=new Date(now)
   const minutes=local.getMinutes()+local.getSeconds()/60
   const hours=local.getHours()%12+minutes/60
   for(const {hour,minute} of clocks){
    hour.rotation.z=-hours*PI/6
    minute.rotation.z=-minutes*PI/30
   }
  }
  const t=time.value=g.t,p=g.pos
  const lean=.36*g.tracking
  puppy.value.set(g.pet.x-lean*sin(g.petYaw),g.pet.y,g.pet.z-lean*cos(g.petYaw))
  const dx=cam.position.x-p.x,dz=cam.position.z-p.z
  const length=Math.max(.001,Math.hypot(dx,dz))
  for(let i=0;i<lampSites.length;i++){
   const lamp=bits['lamp'+i],[x,z]=lampSites[i]
   const along=((x-p.x)*dx+(z-p.z)*dz)/length
   const cross=((x-p.x)*dz-(z-p.z)*dx)/length
   posts[i].visible=lamp.visible=!(along>0&&along<length+.33&&Math.abs(cross)<1.14)
   lamp.rotation.z=.095*sin(t*2+i)
  }
  const swing=g.done?bellSwing(t-g.ring):0
  bits.bell.rotation.z=.56*swing
  bits.clapper.rotation.z=-.62*swing
  const upstairs=g.upstairs&&!cam.isOrthographicCamera
  terrain.visible=!upstairs
  for(let i=0;i<chests.length;i++){
   bits['chest'+i].visible=!upstairs
   bits['lid'+i].rotation.x=-g.lid[i]*1.87
   const sun=bits['sun'+i],sparks=bits['sparks'+i]
   const age=g.collected[i]?t-g.collectedAt[i]:0
   sun.visible=g.opened[i]&&age<pickupDuration
   if(sun.visible)poseSunstone(sun,age)
   sparks.visible=age>.35&&age<pickupDuration
   if(sparks.visible)sparks.children.forEach((spark,j)=>{
    const u=MathUtils.clamp((age-.35-.035*j)/.57,0,1)
    const a=j*2.4+u,r=.24+.39*u
    const size=.028*sin(PI*u)
    spark.position.set(r*sin(a),1.03+u*(1.04+.15*(j%3)),r*cos(a))
    spark.scale.set(size,2.4*size,size)
   })
  }
  homes.forEach((home,i)=>{
   const {root,door}=home
   const show=upstairs&&g.room===i
   if(show&&!home.upper){
    home.upper=loft(i)
    batch(home.upper,finish,true)
    scene.add(home.upper)
   }
   root.visible=!show
   if(home.upper)home.upper.visible=show
   const f=g.open[i]
   door.rotation.y=f*f*(3-2*f)*1.61
  })
  lamp.intensity=upstairs?14:g.room>=0?6:0
  if(g.room>=0){
   const {position}=homes[g.room].root
   lamp.position.copy(position)
   lamp.position.y+=2.86
  }
 }
}
