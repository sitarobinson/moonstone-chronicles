import {
 AdditiveBlending,Int8BufferAttribute,Sprite,SpriteMaterial,
 BoxGeometry,BufferAttribute,CanvasTexture,Color,CylinderGeometry,DataTexture,DoubleSide,Group,
 LinearFilter,LinearMipmapLinearFilter,MathUtils,Mesh,MeshBasicMaterial,MeshStandardMaterial,
 OctahedronGeometry,PlaneGeometry,PointLight,RGBAFormat,RepeatWrapping,SRGBColorSpace,
 TorusGeometry,Vector2,Vector3
} from 'three'
import {cauldron} from './cauldron.js'
import {batch} from '../../rendering/batch.js'
import {surfacePixels} from '../../rendering/grain.js'
import {chests,lampSites} from '../../../game.js'
import {gate,trailheads} from '../../gameplay/reaches.js'
import {clockSite,sites,height,world,chestHomes} from '../../gameplay/sites.js'
import {landmarks} from './landmarks.js'
import {bellSwing} from '../../story/bell.js'
import {landscape,plant} from './valley.js'
import {cottage,loft} from './homes.js'
import {chest,poseSunstone,pickupDuration} from '../treasures.js'

const {sin,cos,PI}=Math
const common={vertexColors:true,side:DoubleSide}
const pigment=new MeshStandardMaterial({...common,roughness:.73})
const metal=new MeshStandardMaterial({...common,metalness:.63,roughness:.32})
const glow=new MeshBasicMaterial({...common,color:new Color(1.85,1.47,1.18)})
const gold=new Set([0xffc554,0xd38a36,0xffd880,0xf2ac42,0xffe9a0,0xf8b752,0x2b343d,0xd58643])
const standard=o=>o.material.isMeshBasicMaterial?glow:gold.has(o.material.color.getHex())?metal:pigment

function cottageFinish(panes,litGlass){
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
 return o=>o.userData.pane?panes:o.userData.litGlass?litGlass:standard(o)===pigment?finish:standard(o)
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

// Only the streets and low plants receive the lamp pools. Bake their falloff
// once, along with the change in light as each pendant swings left or right.
// A single animated vector can then light every pool without extra lights or
// a per-pixel loop over all the posts and front doors.
function lamplight(scene,bits){
 const sources=lampSites.map((_,i)=>{
  const {x,z}=bits['lamp'+i].position
  return {x,z,r:4.1,power:.84,a:cos(i),b:sin(i)}
 })
 sites.forEach((_,i)=>{
  const [x,z]=world(i,0,3.64)
  sources.push({x,z,r:3.37,power:.58,a:0,b:0})
 })
 function bake(geometry){
  const p=geometry.attributes.position
  const weights=new Int8Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)
   let base=0,a=0,b=0
   for(const source of sources){
    const dx=x-source.x,dz=z-source.z
    const r2=source.r*source.r,d2=dx*dx+dz*dz
    if(d2>=r2)continue
    const u=1-d2/r2,w=source.power*u*u*u
    base+=w*u
    const slope=8*w*dx/r2
    a+=slope*source.a
    b+=slope*source.b
   }
   weights[3*i]=Math.round(127*Math.min(1,base))
   weights[3*i+1]=Math.round(127*a)
   weights[3*i+2]=Math.round(127*b)
  }
  geometry.setAttribute('lampPool',new Int8BufferAttribute(weights,3,true))
 }
 const swing={value:new Vector3()}
 function shade(shader){
  shader.uniforms.lampSwing=swing
  shader.vertexShader='attribute vec3 lampPool; uniform vec3 lampSwing; varying float lightPool;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',`#include <project_vertex>
    lightPool=max(0.,dot(lampPool,lampSwing));`)
  shader.fragmentShader='varying float lightPool;\n'+shader.fragmentShader.replace(
   '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=lightPool*diffuseColor.rgb*vec3(1.,.537,.164);`)
 }
 // Put a single, depth-tested feather of light around each glowing lens.
 const n=64,pixels=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
  const r2=((i%n+.5)/n-.5)**2+((Math.floor(i/n)+.5)/n-.5)**2
  pixels.set([255,255,255,Math.round(255*(.65*Math.exp(-55*r2)+.35*Math.exp(-22*r2)))],4*i)
 }
 const map=new DataTexture(pixels,n,n)
 map.minFilter=map.magFilter=LinearFilter
 map.needsUpdate=true
 const halo=new SpriteMaterial({name:'Lantern halo',color:0xffb14f,map,blending:AdditiveBlending,depthWrite:false})
 // Keep the glow outside the fixture's physical bounds.
 const sprites=lampSites.map(()=>{
  const sprite=new Sprite(halo)
  sprite.scale.set(2.79,2.79,1)
  scene.add(sprite)
  return sprite
 })
 return {bake,shade,sprites,update(t,night,overhead){
  swing.value.set(night,.17*night*sin(t*2),.17*night*cos(t*2))
  halo.visible=!overhead&&night>.001
  halo.opacity=.73*night
 }}
}

function outdoors(scene,time,flowers,puppy,lamps){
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
 stoneSurface(terra,lamps)
 const wind=windMaterial(time,puppy,null,lamps)
 for(const o of grass.children){
  lamps.bake(o.geometry)
  o.castShadow=false
  o.material=wind
 }
 scene.add(terra,forest,bark,grass)
 return terra
}
let sandstone
export function stoneSurface(terra,lamps){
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
 // Regional terrain shares the texture but has no Sunvale lamp attributes.
 const surface=lamps?sandstone.clone():sandstone
 if(lamps)surface.onBeforeCompile=lamps.shade
 for(const obj of terra.children){
  lamps?.bake(obj.geometry)
  const xyz=obj.geometry.attributes.position
  const uv=new BufferAttribute(new Float32Array(xyz.count*2),2)
  for(let j=0;j<xyz.count;j++)uv.setXY(j,xyz.getX(j)*.2,xyz.getZ(j)*.2)
  obj.geometry.setAttribute('uv',uv)
  obj.material=surface
 }
}
export function windMaterial(time,puppy,patrolCenters,lamps){
 const wind=new MeshStandardMaterial({...common,roughness:.93})
 if(lamps)wind.defines.LAMP_POOL=1
 if(patrolCenters)wind.defines.PATROL_COUNT=patrolCenters.value.length
 wind.onBeforeCompile=shader=>{
  lamps?.shade(shader)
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
 const bits={}
 const tower=new Group()
 const clocks=landmarks(tower,lampSites,(key,obj)=>{bits[key]=batch(obj,standard);scene.add(obj)})
 const lamps=lamplight(scene,bits)
 const terrain=outdoors(scene,time,flowers,puppy,lamps)
 bits.bell.add(bits.clapper)
 const hands=metal.clone()
 hands.emissive.setHex(0xffbd61)
 const [building,...posts]=tower.children
 // Preserve each dial's outward orientation before merging the stonework.
 for(const {pivot,hour,minute} of clocks){
  tower.attach(pivot)
  batch(hour,()=>hands)
  batch(minute,()=>hands)
 }
 for(const post of posts)batch(post,standard)
 batch(building,standard)
 scene.add(tower)
 let clockSecond
 const panes=new MeshBasicMaterial({name:'Window light',vertexColors:true,transparent:true,depthWrite:false})
 const litGlass=new MeshStandardMaterial({...common,name:'Porch glass',emissive:0xffad52})
 const finish=cottageFinish(panes,litGlass)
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
 return (g,cam,now=Date.now(),night=0)=>{
  lamps.update(g.t,night,cam.isOrthographicCamera)
  panes.visible=night>.001
  panes.opacity=.71*night
  litGlass.emissiveIntensity=1.27*night
  hands.emissiveIntensity=.53*night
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
   const sprite=lamps.sprites[i]
   sprite.visible=lamp.visible&&sprite.material.visible
   if(sprite.visible)sprite.position.set(0,-.93,0).applyQuaternion(lamp.quaternion).add(lamp.position)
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
