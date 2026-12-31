// Sunvale landscape. Build in meter space so the walking surface, footfalls,
// planting, and changing grades at the six houses share a single datum.
import {BufferGeometry,CatmullRomCurve3,Color,Float32BufferAttribute,Vector3} from 'three'
import {mesh,limb} from '../../../world.js'
import {height,court,grove,cottageTrees,lane,laneX,lotPoint,yard,ranchWidth,ranchDepth} from '../../gameplay/sites.js'
import {porchAt} from '../../gameplay/porch.js'
import {boundary,trailheads,gate,sanctuarySize,origin,trailOffsets,joinDistance,span} from '../../gameplay/reaches.js'

const bridge=trailheads[0],pavingEnd=bridge.z+.24

const {sin,cos,PI,min,max,abs}=Math, tau=2*PI
const sat=v=>max(0,min(1,v))
const smooth=t=>sat(t)**2*(3-2*sat(t))
const hue=(a,b,t)=>new Color(a).lerp(new Color(b),sat(t))
const tint=(a,t)=>new Color(a).multiplyScalar(t)
const vector=(x,y,z)=>new Vector3(x,y,z)
function hash(i,j){
 let n=Math.imul(i,374761393)+Math.imul(j,668265263)
 n=Math.imul(n^(n>>>13),1274126177)
 return ((n^(n>>>16))>>>0)/4294967296
}
export function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j)
 return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j))+v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1))
}
function stream(seed){return ()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)}
// Indexed geometry and separate wind weights for roots, stems and petals.
export class Batch {
 p=[]; c=[]; f=[]; sway=[]; n=[]
 v(x,y,z,c,s=0,normal){
  this.p.push(x,y,z)
  if(!c.isColor)c=new Color(c)
  this.c.push(c.r,c.g,c.b)
  this.sway.push(s)
  if(normal)this.n.push(...normal)
  return this.sway.length-1
 }
 quad(a,b,c,d){this.f.push(a,b,d,b,c,d)}
 finish(group){
  const g=new BufferGeometry()
  for(const [key,a,k] of [['position',this.p,3],['color',this.c,3],['bend',this.sway,1]])
   g.setAttribute(key,new Float32BufferAttribute(a,k))
  g.setIndex(this.f)
  if(this.n.length===this.p.length)g.setAttribute('normal',new Float32BufferAttribute(this.n,3))
  else g.computeVertexNormals()
  return mesh(group,g,0xffffff)
 }
}

function treeShade(trees,x,z){
 let shade=1
 for(const [a,b,scale=1] of trees){
  const r=((x-a)**2+(z-b)**2)/(14*scale*scale)
  if(r<1)shade*=.59+.41*smooth(r)
 }
 return shade
}

function earth(parent,roads){
 const soil=new Batch(),q=300,patch=[]
 for(let j=-q/2;j<=q/2;j++)for(let i=-q/2;i<=q/2;i++){
  // Finer samples near the doors, looser spacing on the distant slopes.
  const axis=a=>a*.23+Math.sign(a)*max(abs(a)-104,0)**2*.02
  const x=axis(i)*1.27,z=axis(j)*1.21,v=noise(x*.3,z*.3),fleck=noise(x*2,z*2)
  const street=roads.street(x,z),path=min(street,roads.cottage(x,z))
  const edge=.32*(fleck-.5)+.36*(v-.5)+.32
  const field=hue(0x3b8051,0xa6bf49,v*.8+.22*fleck)
  field.lerp(new Color(0x437372),smooth((Math.hypot(min(abs(x),31),z)-33)/18))
  const dirt=hue(0xb0794d,0xe0b172,v*.5+fleck*.36)
  const shade=treeShade(grove,x,z),lotShade=treeShade(cottageTrees,x,z)
  const before=smooth((street+edge)*1.45),after=smooth((path+edge)*1.45)
  const paved=before!==after||lotShade<1?dirt.clone().lerp(field,after).multiplyScalar(shade):null
  const c=dirt.lerp(field,before).multiplyScalar(shade*lotShade)
  // Drop the hillside at the wall, but keep solid ground underneath
  // the temple paving when the camera looks out through the cutaway.
  const base=smooth(sanctuarySize.width/2+1-abs(x-gate.x))*sanctuarySize.depth
  // The marsh is offset west of town. Sink the whole northern slope
  // below its waterline, including the bank beyond the west cottages.
  const bank=smooth((bridge.z-base-z)/1.2)
  const approach=smooth((2.3-abs(x-bridge.x))/.7)*smooth((pavingEnd+1-z)/1.1)
  const y=height(x,z)
  const k=soil.v(x,y+(bridge.y-y)*approach-.022-bank*24,z,c)
  if(paved)patch.push([k,c,paved])
  // Cut out the actual soil beneath the sliding cover. The retaining
  // walls overlap the outermost cells even along the coarser south bank.
  const cut=x>court.x&&soil.p[3*(k-1)]<court.x+court.length&&
   z>court.z-court.width/2&&soil.p[3*(k-q-1)+2]<court.z+court.width/2
  if(!cut&&j>-q/2&&i>-q/2)soil.quad(k-q-2,k-1,k,k-q-1)
 }
 // Restore the grass and tree shade together when returning to an empty lot.
 const ground=soil.finish(parent)
 ground.name='Sunvale ground'
 const colors=ground.geometry.attributes.color
 return built=>{
  for(const [k,grass,dirt] of patch)(built?dirt:grass).toArray(colors.array,k*3)
  colors.needsUpdate=true
 }
}

// Clip each polygon against the perpendicular bisectors of its neighbors.
// Insetting each cell twice gives the worn facets a dark recessed mortar line.
function paving(parent,roads,clear){
 const street=new Batch(),cottage=new Batch(),random=stream(78235)
 const omit=(d,limit,r)=>d>limit||r<.04+smooth(d+1)*.39
 const seed=(i,j)=>[i+.76*(hash(i,j)-.5),j+.81*(hash(i+114,j+73)-.5)]
 for(let i=-55;i<=55;i++)for(let j=-68;j<85;j++){
  const [u,v]=seed(i,j),x=u*.61,z=v*.42,r=random(),limit=.07-.3*random()
  const road=roads.street(x,z),d=min(road,roads.cottage(x,z))
  if(omit(d,limit,r)||!clear(x,z,-.18)||abs(x)>32||z>34)continue
  // Keep stones shared by the junction on the permanent street.
  const rock=omit(road,limit,r)?cottage:street
  // Clip the whole stone, including its bevel, at the first plank.
  const edge=abs(x-bridge.x)<2.5?max(-2,(pavingEnd-z)/.42):-2
  if(edge>=0)continue
  let poly=[[-2,edge],[2,edge],[2,2],[-2,2]]
  for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++){
   if(a===i&&b===j)continue
   const [l,m]=seed(a,b),dx=l-u,dz=m-v
   const dot=([p,q])=>p*dx+q*dz-(dx*dx+dz*dz)*.5
   const next=[]
   for(let k=0;k<poly.length;k++){
    const A=poly[k],B=poly[(k+1)%poly.length],h=dot(A),g=dot(B)
    if(h<=0)next.push(A)
    if((h>0)!==(g>0))next.push([A[0]+(B[0]-A[0])*h/(h-g),A[1]+(B[1]-A[1])*h/(h-g)])
   }
   poly=next
  }
  const color=hue(0xa6816b,0xffdfaa,random()*.77+.11)
  color.lerp(new Color(0xb6b3ac),random()**3*.86)
  const top=.004+.015*random(),size=.97-.16*random()**2-.16*smooth(d+.77)
  const k=rock.v(x,height(x,z)+top+.007,z,tint(color,1.045)),n=poly.length
  for(let ring=0;ring<2;ring++)for(let t=0;t<n;t++){
   const [a,b]=poly[t],s=size*(ring?1:.85+.088*random()),X=x+.61*a*s,Z=z+.42*b*s
   const m=rock.v(X,height(X,Z)+(ring?-.027:top-.004*random()),Z,tint(color,ring?.52:.87+.18*random()))
   const next=t===n-1?m-n+1:m+1
   if(ring)rock.quad(m-n,next-n,next,m)
   else rock.f.push(k,next,m)
  }
 }
 street.finish(parent).name='Sunvale paving'
 const path=cottage.finish(parent)
 path.name='Cottage paving'
 path.visible=false
 return path
}
export function plant(parent,roads,clear,flowers){
 // Reserve the future walkway so flower positions and Toto's routes stay fixed.
 const distance=(x,z)=>min(roads.street(x,z),roads.cottage(x,z))
 const r=stream(97255),patches=new Map()
 let cottage
 // Keep each tuft and blossom intact. The wind shader then only runs
 // for patches in view, including on the shared ground around the crates.
 function patchAt(x,z){
  if(cottage)return cottage
  const key=Math.floor(x/16)+32*Math.floor(z/16)
  if(!patches.has(key))patches.set(key,new Batch())
  return patches.get(key)
 }
 // Let grass grow through the yard, but keep Toto's flower targets
 // outside the space where the player can stack crates.
 const inYard=(x,z)=>z<yard.south+1&&z>yard.north-1&&x>yard.left-1&&x<yard.right+1
 const blocked=(x,z)=>!cottage&&porchAt(x,z)>0
 function blade(x,y,z,h,w,a,lean,c,sway){
  if(!parent||blocked(x,z))return
  const dx=cos(a),dz=sin(a)
  const field=patchAt(x,z)
  const root=tint(c,.34),mid=tint(c,.86),tip=c.clone().lerp(new Color(0xffe879),.22)
  const k=field.v(x-w*dz,y,z+w*dx,root,0,[-.32*dz,.91,.32*dx])
  field.v(x+w*dz,y,z-w*dx,root,0,[.32*dz,.91,-.32*dx])
  for(let s of [-1,1])
   field.v(x+dx*lean*.34+dz*w*.68*s,y+.65*h,z+dz*lean*.34-dx*w*.68*s,mid,sway*.32,[dx*.3+s*.25*dz,.9,dz*.3-s*.25*dx])
  field.v(x+dx*lean,y+h,z+dz*lean,tip,sway,[dx*.5,.82,dz*.5])
  field.quad(k,k+2,k+3,k+1);field.f.push(k+2,k+4,k+3)
 }
 const daisy={x:3.54,z:19.08}
 function flower(x,z,h,id,placed=false){
  const y=height(x,z)-.03,s=.52+r()*.43,l=.18*h,Y=y+h
  // Sample the whole blossom before clipping so the rest of the meadow
  // and Toto's studio route keep the same seed.
  const a=r()*tau,f=.075+.079*r(),count=id===0?8:5
  const bends=Array.from({length:count},()=>.16+r()*.27)
  if(inYard(x,z)||blocked(x,z))return
  // Leave the approach to the hand-placed daisy clear even when the
  // village footprint changes the seeded distribution of flower patches.
  if(!placed&&Math.hypot(x-daisy.x,z-daisy.z)<.86)return
  const up=[0,1,0]
  const field=patchAt(x,z)
  let k=field.v(x-.011,y,z,0x316242,0,up)
  field.v(x+.011,y,z,0x316242,0,up)
  field.v(x+l+.009,Y,z,0x94b947,s,up)
  field.v(x+l-.009,Y,z,0x94b947,s,up)
  field.quad(k,k+1,k+2,k+3)
  x+=l
  const t=[0xfff4dc,0xff6142,0xa089ff,0xffd03c,0xfffdf3,0x669aff][id]
  const dark=hue(t,0xb2283e,.46)
  // Only permanent blossoms stay available for Toto after construction.
  if(!cottage)flowers?.push({x,y:Y+.024,z})
  const center=field.v(x,Y+.024,z,0xffdc47,s,up)
  for(let j=0;j<count;j++){
   const q=a+tau*j/count,dx=cos(q)*f,dz=sin(q)*f,b=bends[j]
   const normal=[-.4*cos(q),.91,-.4*sin(q)]
   k=field.v(x+.2*dx,Y,z+.2*dz,dark,s,normal)
   field.v(x+.83*dx+.38*dz,Y+b*f-.43*dz,z+.83*dz-.38*dx,t,s,normal)
   field.v(x+dx,Y+b*f-.43*dz,z+dz,t,s,normal)
   field.v(x+.83*dx-.38*dz,Y+b*f-.43*dz,z+.83*dz+.38*dx,t,s,normal)
   field.quad(k,k+3,k+2,k+1)
   field.f.push(center,j===count-1?center+1:k+4,k)
  }
 }
 function tuft(x,z,d,i,lawn=false){
  const patch=noise(x*.49,z*.49),h=(.13+.32*r())*(.7+.7*patch)*(.68+.39*smooth(d))*(lawn?.52:1)
  const color=hue(0x409353,0xbdd746,.47*noise(x*.3,z*.3)+.52*r())
  const y=height(x,z)-.059
  for(let j=0;j<4;j++){
   const a=r()*tau
   blade(x+.072*cos(a),y,z+.072*sin(a),h*(.65+r()*.55),.019+r()*.026,a,.067+r()*.22,color,min(1,h*1.86))
  }
  if(!lawn&&(patch>.61&&i%5===0||i%49===0)){
   const id=Math.floor(noise(x*.24+3,z*.24+6)*5.98)
   flower(x,z,.32+r()*.29,id)
  }
 }
 // Keep the seeded town planting stable as the back gardens expand.
 const samples=44000,depth=60,meadowEdge=38
 for(let i=0;i<samples;i++){
  const x=(2*r()-1)*meadowEdge,z=r()*depth-25,d=distance(x,z)
  if(z< -22||d<.02+r()*.17||!clear(x,z)||abs(x)>30&&r()<.52)continue
  tuft(x,z,d,i)
 }
 // Larger rosettes line the dirt shoulders and tree bases.
 for(let i=0;i<4200;i++){
  const x=r()*37-18,z=r()*46-21,d=distance(x,z)
  if(d<.17||!clear(x,z)||d>.95&&r()<.73)continue
  const y=height(x,z)-.035,t=hue(0x21736b,0x86ae35,r())
  for(let j=0;j<8;j++)blade(x,y,z,.13+.26*r(),.06+r()*.051,j*2.4,.1+r()*.32,t,.3)
 }
 // Clusters of white daisies and cornflowers accent the edge of the path.
 for(let i=0;i<142;i++){
  const z=-12+36*r(),sign=i%2?1:-1,x=1.28*sin(.19*(20-z))+sign*(2.44+r()*2.8)
  for(let j=0;j<7;j++){
   const X=x+.54*sin(j*2.4)*r(),Z=z+.72*cos(j*2.4)*r()
   if(clear(X,Z,.38)&&distance(X,Z)>.16)flower(X,Z,.384+.31*r(),[0,2,3,4,5,0][i%6])
  }
 }
 // A daisy on the south verge gives Toto a short first visit from spawn.
 flower(daisy.x,daisy.z,.36,0,true)
 if(!parent)return
 const margin=boundary.side-meadowEdge
 for(let i=0;i<samples*margin/meadowEdge;i++){
  const x=(i%2?1:-1)*(meadowEdge+margin*r()),z=r()*depth-25
  if(z<boundary.north||r()<.48||!clear(x,z))continue
  tuft(x,z,distance(x,z),i,true)
 }
 for(const patch of patches.values())patch.finish(parent).name='Sunvale meadow'

 // Fill only the gaps left for the cottage, porch and path. Sampling last
 // keeps the rest of the village identical when the lot changes hands.
 cottage=new Batch()
 const width=ranchWidth+.5,back=ranchDepth+.5,front=abs(lane[1][0])-laneX
 const count=Math.ceil(samples*width*(back+front)/(meadowEdge*depth))
 for(let i=0;i<count;i++){
  const [x,z]=lotPoint(1,(2*r()-1)*width,r()*(back+front)-back)
  const d=roads.street(x,z),edge=.02+r()*.17
  if(d<edge||abs(x)>30&&r()<.52)continue
  if(clear(x,z)&&porchAt(x,z)!==1&&roads.cottage(x,z)>=edge)continue
  tuft(x,z,d,i)
 }
 const cover=cottage.finish(parent)
 cover.name='Cottage meadow'
 return cover
}

// A tapered curved branch with fluted bark and a little moss near the roots.
export function bough(batch,points,radius,end,count=9,bark=[0x462637,0x996039]){
 const path=new CatmullRomCurve3(points.map(p=>vector(...p))),steps=points.length*2
 const frames=path.computeFrenetFrames(steps,false)
 for(let i=0;i<=steps;i++){
  const t=i/steps,A=path.getPointAt(t)
  for(let j=0;j<count;j++){
   const a=j*tau/count,r=(end+(radius-end)*(1-t)**1.2)*(1+.083*cos(5*a+t*2))
   const p=A.clone().addScaledVector(frames.normals[i],r*cos(a)).addScaledVector(frames.binormals[i],r*sin(a))
   const c=hue(bark[0],bark[1],.45+.34*sin(4*a+t*2)+.18*t)
   const k=batch.v(...p,c)
   const l=j===count-1?k+1-count:k+1
   if(i)batch.quad(k-count,l-count,l,k)
  }
 }
}
export function crown(foliage,r,x,y,z,size,palette,fans=89){
  const [shadow,mid,bright]=palette
  const paint=(v,t)=>hue(hue(shadow,mid,(v+.71)*.98),bright,v*.81+t*.44)
  const m=13
  for(let i=0;i<=7;i++){
   const lat=-PI*.499+i*PI*.998/7,v=sin(lat)
   for(let j=0;j<m;j++){
    const a=tau*(j+.32*(i%2))/m,f=size*(.8+.34*r())
    const X=x+cos(a)*f*cos(lat),Z=z+sin(a)*f*cos(lat)
    const k=foliage.v(X,y+.64*f*v,Z,paint(v,r()-.55))
    const l=j===m-1?k+1-m:k+1
    if(i)foliage.quad(k-m,k,l,l-m)
   }
  }
  // Painted leaf fans break up the crown against the sky.
  for(let j=0;j<fans;j++){
   const a=r()*tau,h=r()*1.9-.84,w=Math.sqrt(max(0,1-h*h)),f=size*(.87+.19*r())
   const X=x+w*f*cos(a),Z=z+w*f*sin(a),Y=y+h*f*.61
   const c=paint(h+.14,r()),k=foliage.v(X,Y,Z,tint(c,.83))
   for(let t=-1;t<2;t++){
    const ang=a+.93*t,l=.17+r()*.2,dx=l*cos(ang),dz=l*sin(ang),v=l*(h*.63+.11+r()*.47)
    const m=foliage.v(X+dx*.5-dz*.28,Y+v*.44,Z+dz*.5+dx*.28,c)
    foliage.v(X+dx,Y+v,Z+dz,tint(c,1.26))
    foliage.v(X+dx*.5+dz*.28,Y+v*.7,Z+dz*.5-dx*.28,tint(c,1.07))
    foliage.quad(k,m,m+1,m+2)
   }
  }
 }
// Prune the permanent trees in the narrow gardens between the ranches.
function gardenSpread(x,z){
 let spread=1
 for(const [a,b] of lane.slice(1)){
  const gap=Math.hypot(max(0,abs(x-a)-ranchDepth),max(0,abs(z-b)-ranchWidth))
  spread=min(spread,max(.34,(gap-.24)/5.35))
 }
 return spread
}
function orchard(parent,trees,seed){
 // Preserve the stream order and tree detail while allowing the camera
 // and the sun to cull entire groups of trees beyond their field of view.
 const r=stream(seed),cells=new Map()
 for(const [index,[x,z,scale]] of trees.entries()){
  const key=trees===cottageTrees?0:Math.floor(x/18)+32*Math.floor(z/18)
  if(!cells.has(key))cells.set(key,[new Batch(),new Batch()])
  const [wood,foliage]=cells.get(key)
  const y=height(x,z),s=(.92+.23*r())*(scale??1),a=r()*tau
  const spread=scale??gardenSpread(x,z)
  const b=a+PI*.8,X=x+.32*sin(b),Z=z+.32*cos(b)
  const palette=index%5===0||index===3?[0xc44c79,0xff99ae,0xffefd7]:
   index%3===0?[0x905233,0xe6882b,0xffd557]:[0x12564c,0x72ad37,0xf2dd5c]
  bough(wood,[[x,y-.36,z],[x+.18*sin(a),y+.54,z+.18*cos(a)],[X,y+2.25,Z],[x,y+3.4,z],[x+.31,y+5.77*s,z+.71]],.56,.13,15)
  for(let j=0;j<7;j++){
   const angle=a+tau*j/7,u=cos(angle),v=sin(angle)
   bough(wood,[[x,y+.66,z],[x+.39*u,y+.21,z+.39*v],[x+u, height(x+u,z+v)-.08,z+v]],.208,.04,6)
  }
  for(let j=0;j<13;j++){
   const ang=j*2.399+a,u=cos(ang),v=sin(ang),h=(4.54+j*.195+r()*.65)*s,D=spread*(2.05+1.13*r())*Math.sqrt(1-j/13)
   const U=x+u*D,V=z+v*D
   bough(wood,[[X,y+2.48+j*.153,Z],[x+u*.53*D,y+.8*h,z+v*.53*D],[U,y+h-.24,V]],.186,.054)
   for(let k=0;k<3;k++){
    const f=spread*(.68*k-.62)
    const dx=U+v*f+u*r()*.46,dz=V-u*f+v*r()*.46,dy=y+h+r()*.54-.21*k
    crown(foliage,r,dx,dy,dz,(.85+r()*.54)*spread,palette)
   }
  }
 }
 return [...cells.values()].flatMap(cell=>cell.map(part=>part.finish(parent)))
}

// A snow line that can be picked out from the village. Keep the whole
// massif beyond Cloudspire, with three summits along the northern ridge.
function skyline(bank,north,r){
 const n=300
 for(let i=0;i<=22;i++){
  const t=i/22
  for(let j=0;j<=n;j++){
   const u=(j-n/2)*2
   const x=u+8*sin(.13*u+t*2)*(1-t)
   const facet=noise(u*.042,t*4.7),fold=noise(u*.086+t*.7,4+t*3.8)
   const rim=smooth((300-abs(x))/65)
   const peak=max(54,163-1.32*abs(x+81),192-1.51*abs(x-14),144-1.22*abs(x-113))
   const crest=rim*(peak+32*(noise(.074*x,2)-.5)+11*(noise(.22*x,6)-.5))
   const y=-18+t*(crest+18)+t*(3*r()-1.5)
   const z=north-88-139*t+28*facet+12*fold+11*cos(.08*x+3*t)
   const c=hue(0x263e62,0x86b6e2,facet*.65+fold*.33)
   const snow=smooth((y+37*fold+27*facet+19*r()-151)/15)
   c.lerp(new Color(0xf1f8ff),snow)
   const k=bank.v(x,y,z,c)
   if(i&&j)bank.quad(k-n-2,k-n-1,k,k-1)
  }
 }
}

// Track the village origin in each region's local frame, using the same
// translations as crossBank. The last northern edge is beyond the Sky Temple.
export function mountainRange(parent,material){
 const offsets=[new Vector3()]
 for(const shift of trailOffsets){
  const next=offsets.at(-1).clone().sub(shift)
  next.z+=joinDistance
  offsets.push(next)
 }
 const north=boundary.north-sanctuarySize.depth-offsets.at(-1).z
 const halfDepth=(boundary.south-north)/2,center=boundary.south-halfDepth
 const halfWidth=max(boundary.side,...offsets.slice(1).map(p=>abs(origin-p.x)+span))
 const r=stream(64479),ridges=new Batch()
 for(let layer=0;layer<2;layer++){
  const n=668
  for(let i=0;i<=23;i++){
   const t=i/23
   for(let j=0;j<n;j++){
    // Put a vertex on each corner so triangles never cut across the bounds.
    const a=tau*(j+.5)/n,f=j/n+layer*.172
    const peak=7+17*layer+19*noise(56*sin(a),22*cos(a))+10*noise(12*cos(a),14*sin(a))+4*noise(112*cos(a),112*sin(a))
    // Keep the skyline low over the forests, rising behind Cloudspire.
    const pad=58+layer*16+t*32+5*cos(45*a+.37*layer)+5*sin(21*a+t*5)
    const scale=max(abs(cos(a)),abs(sin(a)))
    const x=(halfWidth+pad)*cos(a)/scale,z=center+(halfDepth+pad)*sin(a)/scale
    const elevation=.84+.16*smooth((north+68-z)/80)
    const y=-15+(peak*elevation+15)*t+1.3*(r()-.5)+2.6*sin(32*f+t*6)
    const c=hue(layer?0x50678c:0x285565,layer?0xabb7d1:0x7b9faf,.25+.5*t+.17*cos(a*42+t))
    c.lerp(new Color(0xf3f6fe),smooth((y/elevation-28-layer*5+4*sin(213*a)+2*r())/3.8))
    const k=ridges.v(x,y,z,tint(c,.85+.17*r()))
    const l=j===n-1?k+1-n:k+1
    if(i)ridges.quad(k-n,l-n,l,k)
   }
  }
 }
 skyline(ridges,north,r)
 const range=ridges.finish(parent)
 range.name='World mountains'
 range.material=material
 range.castShadow=range.receiveShadow=false
 return reaches=>{
  range.visible=!reaches.temple
  range.position.copy(offsets[reaches.area])
  if(reaches.road)range.position.sub(trailOffsets[reaches.area])
 }
}

function conifers(parent,clear){
 // Keep the trees on their own seed when the ridgeline changes.
 const r=stream(3690842591),needles=new Batch()
 for(let i=0;i<690;i++){
  const x=r()*94-47,z=r()*94-47
  if(abs(x)<boundary.side+2&&z<boundary.south+2||!clear(x,z,3))continue
  const h=3.5+r()**2*10,y=height(x,z)-.48
  const c=hue(0x164947,0x457c63,r())
  const n=14
  for(let j=0;j<6;j++){
   const t=j/6,H=y+h*(.21+t*.74)
   const k=needles.v(x,H+(.28-.11*t)*h,z,tint(c,1.09+t*.65))
   for(let s=0;s<n;s++){
    const a=tau*s/n+j*2.4,d=(.127+.047*r())*h*(1-.91*t)*(s%2?1:.72)
    const u=x+d*sin(a),v=z+d*cos(a)
    const l=needles.v(u,H+(s%2?-.045:.018)*h+r()*.042*h,v,tint(c,.58+t*.66+r()*.38))
    needles.f.push(k,l,s===n-1?k+1:l+1)
   }
  }
  limb(parent,0x433438,[x,y-.5,z],[x,y+h*.4,z],h*.021,.037,5)
 }
 needles.finish(parent)
}
export function landscape(ground,outdoors,grass,roads,clear,flowers){
 const colorPath=earth(ground,roads)
 const path=paving(ground,roads,clear)
 const cover=plant(grass,roads,clear,flowers)
 orchard(outdoors,grove,18823)
 const trees=orchard(outdoors,cottageTrees,5831)
 for(const mesh of trees)mesh.name='Cottage trees'
 conifers(outdoors,clear)
 return paved=>{
  if(path.visible===paved)return
  path.visible=paved
  cover.visible=!paved
  for(const mesh of trees)mesh.visible=!paved
  colorPath(paved)
 }
}
