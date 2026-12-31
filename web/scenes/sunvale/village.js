import {waterMaterial} from '../../rendering/water.js'
import {chestYaw,vault,roof,tileHeight,statueSlide,treasureBlocked} from '../../gameplay/sunstones.js'
import {createSunstoneSites} from './sunstoneSites.js'
import {box,orb,cyl} from '../../../world.js'
import {
 AdditiveBlending,Int8BufferAttribute,Sprite,SpriteMaterial,
 Box3,BoxGeometry,BufferAttribute,CanvasTexture,Color,DataTexture,DoubleSide,Group,
 LinearFilter,LinearMipmapLinearFilter,MathUtils,Mesh,MeshBasicMaterial,MeshStandardMaterial,
 OctahedronGeometry,PlaneGeometry,PointLight,Ray,RGBAFormat,RepeatWrapping,SRGBColorSpace,
 Vector2,Vector3
} from 'three'
import {cauldron} from './cauldron.js'
import {batch} from '../../rendering/batch.js'
import {surfacePixels} from '../../rendering/grain.js'
import {chests,lampSites} from '../../../game.js'
import {gate,sanctuarySize,trailheads} from '../../gameplay/reaches.js'
import {clockSite,sites,lane,laneDoors,laneX,ranchWidth,ranchDepth,height,world} from '../../gameplay/sites.js'
import {landmarks,towerFlag} from './landmarks.js'
import {bellSwing} from '../../story/bell.js'
import {landscape,plant} from './valley.js'
import {garden,favors,lotFloor} from '../../gameplay/lane.js'
import {rockingChairs,rockChair} from './veranda.js'
import {ranch,trophy,constructionSite} from './residence.js'
import {workshop,displayStands} from './workshop.js'
import {household} from './household.js'
import {furnitureStyle} from './cottageExterior.js'
import {cottage,loft,houseGift} from './homes.js'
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
 // The grain atlas already stores linear roughness in the alpha channel.
 // Use the existing diffuse sample instead of fetching a duplicate texture.
 const finish=new MeshStandardMaterial({...common,map:map(albedo,true),normalMap:map(normal),
  normalScale:new Vector2(.8,.8)})
 finish.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
   'float roughnessFactor=roughness*sampledDiffuseColor.a;')
 }
 return o=>o.userData.pane?panes:o.userData.litGlass?litGlass:standard(o)===pigment?finish:standard(o)
}

// Each pair of doors opens onto a single straight cross street.
const northStreet=-13
const lanes=[[clockSite.x,clockSite.z,gate.x,gate.z,2],
 [trailheads[0].x,northStreet,trailheads[0].x,gate.z,2],[0,lane[0][1],lane[0][0]-3,lane[0][1]]]
// Set the paving slightly in from the clear route past the crates. The
// narrower side streets leave a grass verge on both sides of each front walk.
const sideStreetX=laneX-.72
const [cottageLane,...neighborLanes]=laneDoors.slice(1).map(([x,z])=>[Math.sign(x)*sideStreetX,z,x,z])
lanes.push(...neighborLanes)
for(const sign of [-1,1]){
 const x=sideStreetX*sign
 lanes.push([x,northStreet,x,21])
 for(const z of [northStreet,-1.5,9.5,21])lanes.push([0,z,x,z])
}
const footprints=[...sites,...lane]
for(let i=0;i<sites.length;i++){
 const [x,z]=world(i,0,3)
 lanes.push([x,z,0,z])
}
function laneDistance(x,z,[a,b,c,e,halfWidth=1.48]){
 const t=MathUtils.clamp(((x-a)*(c-a)+(z-b)*(e-b))/((a-c)**2+(b-e)**2),0,1)
 return Math.hypot(x-a-(c-a)*t,z-b-(e-b)*t)-halfWidth
}
const roads={
 street(x,z){
  // Continue the forecourt beneath the arch for the view back into town.
  let d=Math.max(Math.abs(x-gate.x)-sanctuarySize.width/2-.4,gate.z-z-sanctuarySize.depth/2,z-northStreet)
  for(const line of lanes)d=Math.min(d,laneDistance(x,z,line))
  return d
 },
 cottage:(x,z)=>laneDistance(x,z,cottageLane)
}
// Movable crates cover the same short grass as the rest of the village.
const noCrates=[]
function clear(x,z,pad=.15){
 if(treasureBlocked(x,z,pad,-Infinity,noCrates))return false
 if(Math.abs(x-clockSite.x)<2.35+pad&&Math.abs(z-clockSite.z)<2.3+pad)return false
 for(const [a,b,r,,,width=1] of footprints){
  const ranch=Math.abs(a)>20
  if(Math.abs((x-a)*cos(r)-(z-b)*sin(r))<(ranch?ranchWidth+.1:3.7*width)+pad&&
     Math.abs((x-a)*sin(r)+(z-b)*cos(r))<(ranch?ranchDepth+.1:3.1)+pad)return false
 }
 return true
}

// Keep the sniff rehearsal on the same flower route without loading the village.
export function studioFlowers(){
 const flowers=[]
 plant(null,roads,clear,flowers)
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
 const updateCottageLot=landscape(terra,forest,grass,roads,clear,flowers)
 // Preserve the large indexed foliage batches in place. Only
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
 return {terrain:terra,updateCottageLot}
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
function cottageSign(root,i,lot){
 if(typeof document==='undefined')return
 const title=lot?.[3]??['Bakery','Apothecary','Mapmaker','Weaver','Lodge','Grocery'][i]
 const canvas=document.createElement('canvas')
 canvas.width=1024
 canvas.height=224
 const ctx=canvas.getContext('2d')
 const tint='#'+(lot??sites[i])[4].toString(16).padStart(6,'0')
 const wash=ctx.createLinearGradient(0,0,0,224)
 wash.addColorStop(0,tint)
 wash.addColorStop(1,'#'+new Color(tint).multiplyScalar(.19).getHexString())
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
 // Keep the hands, flag and hanging bell with the masonry when the
 // player turns away from the tower. Street lamps have separate pivots.
 const [building,...posts]=tower.children
 const clockParts=[building,bits.bell,...clocks.map(dial=>dial.pivot)]
 // Include the space occupied by the projecting clock faces at the edge
 // of the frame. Leave the last metre clear when looking at the tower.
 const bounds=new Box3(
  new Vector3(clockSite.x-3.12,building.position.y-1,clockSite.z-3.12),
  new Vector3(clockSite.x+3.12,building.position.y+19,clockSite.z+3.12))
 const sight=new Ray(),hit=new Vector3()
 const lamps=lamplight(scene,bits)
 const {terrain,updateCottageLot}=outdoors(scene,time,flowers,puppy,lamps)
 bits.bell.add(bits.clapper)
 const hands=metal.clone()
 hands.emissive.setHex(0xffbd61)
 // Preserve each dial's outward orientation before merging the stonework.
 for(const {pivot,hour,minute} of clocks){
  tower.attach(pivot)
  batch(hour,()=>hands)
  batch(minute,()=>hands)
 }
 for(const post of posts)batch(post,standard)
 batch(building,standard)
 const waveFlag=towerFlag(building)
 scene.add(tower)
 let clockSecond
 const panes=new MeshBasicMaterial({name:'Window light',vertexColors:true,transparent:true,depthWrite:false})
 const litGlass=new MeshStandardMaterial({...common,name:'Porch glass',emissive:0xffad52})
 const surface=cottageFinish(panes,litGlass),still=waterMaterial(time)
 const finish=o=>o.userData.water?still:surface(o)
 const warm=panes.clone(),porch=litGlass.clone()
 // Keep a warm silhouette down the lane. Close to a window, let the
 // actual furniture show through the glass, even on a wide facade.
 for(const glass of [panes,warm])glass.onBeforeCompile=shader=>{
  shader.vertexShader='varying float glassLight;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',`#include <project_vertex>
    glassLight=mix(.045,1.,smoothstep(5.,18.,length(mvPosition.xyz)));`)
  shader.fragmentShader='varying float glassLight;\n'+shader.fragmentShader.replace(
   '#include <color_fragment>',`#include <color_fragment>
    diffuseColor.a*=glassLight;`)
 }
 const lit=o=>o.userData.pane?warm:o.userData.litGlass?porch:finish(o)
 const homes=sites.map((site,i)=>{
  const {root,door}=cottage(i)
  batch(root,i===4?lit:finish,true,14);batch(door,finish,true)
  root.add(door);scene.add(root)
  cottageSign(root,i)
  return {root,door,upper:null}
 })
 const houses=lane.map((lot,i)=>{
  const {root,door}=i?ranch(i):cottage(furnitureStyle,lot)
  root.name=lot[3]
  const paint=i===1?lit:finish
  if(!i)displayStands(root)
  const clock=i>1?household(root,i):null
  batch(root,paint,true,14)
  if(clock){
   root.add(clock.pivot)
   clocks.push(clock)
  }
  batch(door,paint,true)
  root.add(door)
  if(!i)cottageSign(root,0,lot)
  if(i===1)root.add(trophy())
  scene.add(root)
  return {root,door,rockers:i?rockingChairs(root,i,paint):[]}
 })
 const site=constructionSite()
 batch(site,finish,true)
 scene.add(site)
 const shop=workshop(houses[0].root,houses[1].root,lit)
 const gifts=favors.map((_,j)=>{
  const item=new Group()
  houseGift(item,j)
  batch(item,lit,true)
  houses[1].root.add(item)
  return item
 })
 const bed=new Group(),sprouts=new Group(),flowersOpen=new Group()
 bed.position.set(garden.x,lotFloor(1),garden.z)
 scene.add(bed)
 for(const side of [-1,1]){
  box(bed,0x884731,side*.77,.22,0,.14,.47,1.14)
  box(bed,0xaf6438,0,.22,side*.5,1.57,.43,.14)
 }
 box(bed,0x452233,0,.33,0,1.45,.12,.91)
 for(let k=-2;k<=2;k++){
  const x=k*.28,z=.21*sin(k*4),h=.96+.15*cos(k)
  cyl(sprouts,0x347339,x,.59,z,.025,.03,.45)
  orb(sprouts,0x68ad4a,x,.59,z,.13,.068,.11)
  orb(flowersOpen,0xffcd54,x,h,z,.094)
  for(let j=0;j<5;j++)orb(flowersOpen,0xffb9da,x+.117*sin(j*1.26),h-.047,z+.117*cos(j*1.26),.096,.08,.098)
 }
 for(const obj of [bed,sprouts,flowersOpen])batch(obj,finish)
 bed.add(sprouts,flowersOpen)
 const simmer=cauldron(homes[1].root)
 const lamp=new PointLight(0xffdfb8,0,6.6)
 lamp.name='Interior lamp'
 scene.add(lamp)
 const updateSites=createSunstoneSites(scene,standard)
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
  if(i===roof){
   // Seat the hinge, lock and contents together on the curved shingles.
   const {x,z}=c.position
   const normal=new Vector3(0,1,tileHeight(x,z-.5)-tileHeight(x,z+.5))
   c.quaternion.setFromUnitVectors(c.up,normal.normalize())
  }
  c.rotateY(chestYaw[i])
  c.scale.setScalar(.78)
  scene.add(c)
 }
 function update(g,cam,now=Date.now(),night=0){
  lamps.update(g.t,night,cam.isOrthographicCamera)
  const on=g.closed?0:night
  warm.visible=night>.001
  warm.opacity=.71*night
  porch.emissiveIntensity=1.27*night
  panes.visible=on>.001
  panes.opacity=.71*on
  litGlass.emissiveIntensity=1.27*on
  site.visible=!!g.home.readyAt
  updateCottageLot(g.cottageStarted)
  houses.forEach(({root,door,rockers},i)=>{
   root.visible=i!==1||g.home.moved
   if(root.visible)rockers.forEach((seat,j)=>rockChair(seat,g.t,2*i+j,g.porchSeat?.seat.house===i))
   door.rotation.y=1.61*(g.laneDoors[i]??0)
  })
  shop.update(g)
  if(g.home.moved)gifts.forEach((item,i)=>item.visible=g.home.completed>i)
  bed.visible=g.home.moved
  sprouts.visible=!!g.home.planted
  flowersOpen.visible=g.home.planted>0&&g.t>=g.home.planted
  hands.emissiveIntensity=.53*night
  simmer(g)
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
  sight.origin.copy(cam.position)
  sight.direction.copy(p).sub(cam.position)
  sight.direction.y+=1.65
  const distance=sight.direction.length()
  sight.direction.normalize()
  const cutsTower=!cam.isOrthographicCamera&&(bounds.containsPoint(cam.position)||
   sight.intersectBox(bounds,hit)&&hit.distanceTo(cam.position)<distance-1)
  for(const part of clockParts)part.visible=!cutsTower
  if(!cutsTower)waveFlag(t)
  const swing=g.done?bellSwing(t-g.ring):0
  bits.bell.rotation.z=.56*swing
  bits.clapper.rotation.z=-.62*swing
  const upstairs=g.upstairs&&!cam.isOrthographicCamera
  terrain.visible=!upstairs
  const slide=statueSlide(g)
  updateSites(g,cam,slide,upstairs)
  for(let i=0;i<chests.length;i++){
   const c=bits['chest'+i]
   c.visible=!upstairs&&(i!==vault||slide>0)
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
  // Reuse one light for the occupied room or the cottage being viewed
  // from the porch. Keep it inside the walls as the player approaches.
  const lot=g.laneRoom
  lamp.distance=6.6
  lamp.intensity=upstairs?14:g.room>=0||lot===0?6:0
  if(g.room>=0||lot===0){
   lamp.position.copy((g.room>=0?homes[g.room]:houses[0]).root.position)
   lamp.position.y+=2.86
  }else if(!g.reaches.active){
   for(let i=1;i<houses.length;i++){
    if(!houses[i].root.visible)continue
    const [a,b]=lane[i],side=Math.sign(a)
    const v=(a-g.pos.x)*side,u=g.pos.z-b
    const approach=Math.hypot(Math.max(0,Math.abs(u)-ranchWidth),Math.max(0,v-ranchDepth))
    if(lot!==i&&(v<ranchDepth||approach>=6))continue
    const light=i===1?night:on
    const power=lot===i?11+10*night:18*light*(1-MathUtils.smoothstep(approach,2,6))
    lamp.intensity=power
    lamp.distance=8.5
    lamp.position.set(a-side*MathUtils.clamp(v,-3.2,2.2),lotFloor(i)+3.04,b+MathUtils.clamp(u,-5.1,5.1))
    break
   }
  }
 }
 update.workshop=shop
 return update
}
