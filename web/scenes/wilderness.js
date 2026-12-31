// Hand-shaped foliage, stone and snow in local metres. Repeated plants share
// models. Shortcut plants live under the same pivot as their retracting ridge.
import {
 BufferGeometry,Color,Float32BufferAttribute,Group,MathUtils,Mesh,MeshStandardMaterial,
 PlaneGeometry,SphereGeometry
} from 'three'
import {mesh,cyl,orb,group,limb} from '../../world.js'
import {Scenery} from '../rendering/scenery.ts'
import {Batch,noise,bough,crown} from './sunvale/valley.js'
import {stoneSurface,windMaterial} from './sunvale/village.js'
import {waterMaterial} from '../rendering/water.js'
import {bankRadius,deckWidth} from '../gameplay/crossings.js'
import {borders} from '../rendering/trailCamera.js'
import {summit,islands,span} from '../gameplay/reaches.js'

const {sin,cos,PI,abs,max,min,hypot}=Math
const tau=2*PI
const smooth=new SphereGeometry(1,12,8)
function cushion(p,c,x,y,z,w,h,d){
 const m=mesh(p,smooth,c,x,y,z)
 m.scale.set(w,h,d)
 return m
}
// A tapered folded leaf, with a separate sunlit midrib and a curling tip.
function blade(width,bend){
 const points=[],colors=[],indices=[]
 for(let j=0;j<=7;j++){
  const f=j/7,w=width*(.02+sin(PI*f)**.72)
  for(let k=-1;k<=1;k++){
   const h=1-abs(k),light=.44+.55*f+.26*h
   points.push(k*w,bend*sin(PI*f)+w*h*.38,f)
   colors.push(light,light,.95*light)
  }
  const a=j*3
  if(j)for(let b=a;b<a+2;b++)indices.push(b-3,b,b+1,b-3,b+1,b-2)
 }
 const geo=new BufferGeometry()
 geo.setIndex(indices)
 geo.setAttribute('position',new Float32BufferAttribute(points,3))
 geo.setAttribute('color',new Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}
const frond=blade(.16,.24),petal=blade(.35,.1),needle=blade(.066,.11)
// batch() reads vertex colours directly, so tint each shared blade once.
const tinted=new Map()
function tint(shape,color){
 const key=shape.id+':'+color
 if(!tinted.has(key)){
  const geo=shape.clone(),a=geo.attributes.color,c=new Color(color)
  for(let j=0;j<a.count;j++)a.setXYZ(j,a.getX(j)*c.r,a.getY(j)*c.g,a.getZ(j)*c.b)
  tinted.set(key,geo)
 }
 return tinted.get(key)
}
function spray(p,x,y,z,n,size,shape,colors,angle,phase=0){
 for(let k=0;k<n;k++){
  const a=phase+k*tau/n
  const m=mesh(p,tint(shape,colors[k%colors.length]),0xffffff,x,y,z)
  m.rotation.set(-angle-.16*sin(4*a+phase),a,.19*cos(3*a),'YXZ')
  m.scale.setScalar(size*(.89+.14*sin(k*17+phase)))
 }
}
const fern=[0x42a059,0x91d94d,0x208055],violet=[0x365599,0x36a4aa,0x674c9e]
// Curled margins and pleats catch alternating bands of light. Small splits
// along the edge interrupt the silhouette without cutting the midrib.
function tropicalLeaf(){
 const b=new Batch()
 for(let j=0;j<=16;j++){
  const t=j/16,w=.31*sin(t*PI)**.64
  for(let k=-3;k<=3;k++){
   const q=abs(k)/3,split=q===1&&(j+2*k)%5===0
   const width=w*(split?.52:1)
   const c=new Color(k===0?0xe6ff94:0xecfff8)
   c.multiplyScalar((.32+.65*t+.32*(1-q))*(j%2?.86:1))
   const m=b.v(width*k/3,.3*sin(PI*t)-.16*t**4+w*q*(.21+.09*cos(j*PI))+.056*(1-q),t+.11*q*w,c)
   if(j&&k>-3)b.quad(m-8,m-1,m,m-7)
  }
 }
 return b.finish(new Group()).geometry
}
const banana=tropicalLeaf()
const palm=[0x13835c,0x6abc3c,0x179a65,0x98cd39]
export function bromeliad(p,x,y,z,size,a){
 spray(p,x,y,z,7,size,banana,palm,.34,a)
 spray(p,x,y,z,4,size*.69,frond,[0xff593b,0xee284e],.89,a)
 spray(p,x,y,z,3,size*.75,frond,[0xffb62e],1.34,a)
}
export function flower(p,x,y,z,size,night){
 const bud=group(p,x,y,z)
 bud.scale.setScalar(size)
 bud.rotation.set(.18*cos(z),x,.23*sin(x))
 spray(bud,0,0,0,5,1,petal,night?[0x9a8bff,0x65faff]:[0xe62975,0xff6986],.14)
 spray(bud,0,.03,0,5,.79,petal,night?[0x92edff]:[0xffb3af,0xff839f],.57,.63)
 spray(bud,0,.08,0,4,.48,petal,[0xffe8b6],.96)
 cushion(bud,0xff9832,0,.23,0,.19,.22,.19)
 for(let k=-1;k<=1;k++){
  limb(bud,0xffce42,[0,.3,0],[k*.11,.56-k*k*.07,0],.021)
  cushion(bud,0xffee71,k*.11,.56-k*k*.07,0,.05,.077,.05)
 }
}
// The gills fan out below a rippled, upturned brim. Reuse a single
// sculpt per pigment, varying the aspect and the lean at planting time.
const caps=new Map()
function toadstool(color,capOnly){
 const key=capOnly?-color:color
 if(caps.has(key))return caps.get(key)
 const b=new Batch(),n=32
 const rows=[[.16,-.08,0x543d78],[.18,.08,0xb193bc],[.11,.33,0xf5ded7],
  [.086,.54,0xc78cc1],[.14,.69,0x92478d],[.32,.61,0xffc9dc],
  [.47,.62,0xffe5a5],[.49,.65,0xffb4cb],[.48,.69,0x8b3366],
  [.43,.8,color],[.31,.92,color],[.16,1,color],[0,1.035,0xffbdcc]]
 const first=capOnly?4:0
 for(const [i,[r,h,c]] of rows.entries()){
  if(i<first)continue
  for(let j=0;j<n;j++){
   const a=j*tau/n,gill=i===5&&j%2,lip=r*(.057*sin(5*a)+.031*cos(3*a))
   const pigment=new Color(c).multiplyScalar(gill?.46:i===9?.64:i===11?1.29:1)
   const m=b.v(.12*h*h+(r+lip*.48)*sin(a),h+lip-(gill?.058:0),r*cos(a),pigment)
   const next=j===n-1?m-n+1:m+1
   if(i>first)b.quad(m-n,next-n,next,m)
  }
 }
 const geometry=b.finish(new Group()).geometry
 caps.set(key,geometry)
 return geometry
}
const spot=new SphereGeometry(1,7,4)
export function mushroom(p,x,y,z,h,color,light){
 const node=group(p,x,y,z)
 node.rotation.y=x*7+z
 node.scale.set(h,h*(.96+.21*sin(x*4+z)),h)
 mushroomModel(node,color,light)
}
export function mushroomModel(node,color,light,capOnly=false){
 mesh(node,toadstool(color,capOnly),0xffffff)
 for(let j=0;j<10;j++){
  const a=j*2.4,r=.09+j*.032,s=j%3?.023:.047
  const dot=mesh(node,spot,j%3?0xffe6ca:light,.11+r*sin(a),1.03-1.34*r*r,r*cos(a))
  dot.rotation.set(0,a,0)
  dot.rotateX(Math.atan(2.68*r))
  dot.scale.set(s,s*.42,s)
 }
}
// A spruce grows in loose whorls. Each bough has a bowed spine,
// hanging needle sprays and a separate, rounded ridge of packed snow.
function spruce(wood,needles,x,y,z,h,r){
 const lean=(r()-.5)*h*.14,wind=(r()-.5)*h*.1
 const axis=t=>[x+lean*t*t,y+t*h,z+wind*t*t]
 bough(wood,[axis(-.12),axis(.25),axis(.63),axis(1)],h*.051,h*.002,10,[0x312435,0x93573b])
 const base=.13+r()*.116,width=h*(.243+r()*.119),start=tau*r()
 const layers=10+Math.floor(h*.65)
 const ink=new Color(0x102d46),sun=new Color(0x488987)
 const blue=new Color(0x93b9de),white=new Color(0xf6fcff)
 for(let level=0;level<layers;level++){
  const f=level/layers,n=9-Math.floor(f*3)
  const spread=width*(1-f)**.66*(.84+.25*r())
  for(let j=0;j<n;j++){
   const a=start+level*2.4+tau*(j+.42*r())/n
   const t=base+(1-base)*f+(r()-.5)*.053
   const [X,Y,Z]=axis(t),u=sin(a),v=cos(a)
   const len=spread*(.73+.49*r()),droop=.43+r()*.34-.79*f
   const wide=len*(.3+.095*r())
   const load=.12+.83*r(),tilt=(r()-.5)*.22
   const point=(q,w,lift)=>{
    const d=q*len
    const bend=len*(.128*Math.sin(q*PI)-q*droop+.081*q**6)
    return [X+d*u+w*v,Y+bend+lift+w*tilt,Z+d*v-w*u]
   }
   // Pairs of side shoots extend out from the central twig.
   for(let k=0;k<7;k++){
    const q=k/8
    for(const s of [-1,1]){
     const size=wide*(.38+sin(PI*q)*.7)*(.69+.41*r())
     const tint=ink.clone().lerp(sun,.15+.52*q+.18*r())
     const m=needles.v(...point(q,0,0),ink)
     needles.v(...point(q+.1,s*size*.72,-.18*wide),tint)
     needles.v(...point(q+.21,s*size,-wide*(.32+r()*.42)),tint)
     needles.v(...point(q+.2,0,-.26*wide),ink)
     needles.quad(m,m+1,m+2,m+3)
    }
   }
   for(let k=0;k<=10;k++){
    const q=k/10,lobe=(.12+.88*sin(PI*q)**.63)*(.79+.31*r())
    for(let j=0;j<5;j++){
     const side=(j-2)*.5,arc=1-side*side
     const snow=load>.33&&q>.045&&q<.99&&abs(side)<1
     const w=side*wide*lobe
     const lift=wide*lobe*(arc*(.32+load*.32)-.18)
     const c=snow?blue.clone().lerp(white,.56+.36*arc+.08*r()):ink.clone().lerp(sun,.18+.52*q)
     const m=needles.v(...point(q,w,lift),c)
     if(k&&j)needles.quad(m-6,m-1,m,m-5)
    }
   }
  }
 }
}
// Each facet has its own normal. Narrow bevels run into the chisel tip.
function iceSpire(){
 const b=new Batch()
 for(let j=0;j<6;j++){
  const a=j*PI/3,c=[0x5097ce,0x96f9ff,0x438dd4,0x48bade,0x94e6f8,0x3676b0][j]
  for(const [k,t] of [-.5,-.42,.42,.5].entries()){
   const u=sin(a+t*PI/3),v=cos(a+t*PI/3),h=.73+.11*u-.09*v
   const edge=k===0||k===3
   const id=b.v(.21*u,-.08,.21*v,0x25468d)
   b.v(.19*u,h*.43,.19*v,edge?0x8bd6f8:c)
   b.v(.163*u,h,.163*v,edge?0xc6ffff:c)
   b.v(.145*u,h+.033,.145*v,0xdfffff)
   b.v(.054,1.06,-.036,j%2?0x63caf9:0xefffff)
   if(k)for(let i=0;i<4;i++)b.quad(id+i-5,id+i,id+i+1,id+i-4)
  }
 }
 return b.finish(new Group()).geometry
}
const shard=iceSpire()
export function crystal(p,x,y,z,size){
 const node=group(p,x,y,z)
 node.rotation.y=x*11+z
 node.scale.setScalar(size)
 for(const s of [-1,0,1]){
  const m=mesh(node,shard,0xffffff,s*.12,0,s*.09)
  m.scale.setScalar(s?.48+.14*s:1)
  m.rotation.set(s*.31,s*2,.16-s*.53)
 }
}
function tree(p,wood,foliage,x,y,z,h,jungle,light,r,far){
 const bark=jungle?[0x322334,0xa76632]:[0x171537,0x794565]
 const dx=h*.13*sin(z),dz=h*.1*cos(x)
 const X=x+dx,Z=z+dz
 bough(wood,[[x,y-.49,z],[x-dz*.37,y+h*.24,z+dx*.31],[X,y+h*.61,Z],[X+.15,y+h,Z]],h*.127,h*.031,14,bark)
 for(let j=0;j<6;j++){
  const a=j*tau/6+x,u=sin(a),v=cos(a)
  bough(wood,[[x,y+h*.25,z],[x+.39*u,y+.35,z+.39*v],[x+1.17*u,y-.37,z+1.17*v]],.24,.036,7,bark)
  const length=h*(.19+r()*.18),A=X+length*u,B=Z+length*v,Y=y+h*(.67+.34*r())
  bough(wood,[[X,y+h*.61,Z],[X+u*.53*length,Y-.51,B-v*.44*length],[A,Y,B]],.21,.044,8,bark)
  if(jungle){
   spray(p,A,Y,B,9,h*.36,far?petal:banana,palm,-.09,a)
   // Sample vine lengths at both distances to keep the next branch in place.
   const vine=j%2===0?h*(.32+r()*.2):0
   if(far)continue
   if(vine){
    bromeliad(p,x+u*h*.09,y+h*(.22+.065*j),z+v*h*.09,h*.23,a)
    const bot=Y-vine
    bough(wood,[[A,Y,B],[A-.13,(bot+Y)*.5,B+.14],[A,bot,B]],.033,.014,5,[0x24502a,0x5f9628])
    for(let k=0;k<9;k++){
     const s=k%2?1:-1
     const leaf=mesh(p,tint(petal,k%2?0x439940:0x92c94e),0xffffff,A-.11,bot+(Y-bot)*k/9,B+.12)
     leaf.rotation.set(.66,s*1.13,.2,'YXZ')
     leaf.scale.setScalar(.39)
    }
   }
   for(let b=0;b<3;b++)cushion(p,0xf9942a,A+.14*cos(b*2),Y-.21,B+.14*sin(b*2),.13,.23,.13)
  }else{
   const palette=j%2?[0x141132,0x573a9a,0xc97acb]:[0x132040,0x334899,0x879fff]
   crown(foliage,r,A,Y+.35,B,h*.31,palette,41)
   const drop=.73+r()*1.42
   if(far)continue
   // Pendulous sprays frame the glowing bells below the canopy.
   for(let k=-1;k<=1;k++){
    const len=h*(.21+.11*cos(k*7+x+a))
    const X=A+k*.34,Z=B-k*.24
    for(let n=0;n<9;n++){
     const f=n/9
     const leaf=mesh(p,tint(petal,n<4?0x614bac:n<7?0xaa78db:0xe7adfa),0xffffff,
      X+.16*sin(f*4+a),Y+.16-f*len,Z+.13*cos(f*4+a))
     leaf.rotation.set(1.21,n*2.4+k,0,'YXZ')
     leaf.scale.setScalar((.43+.14*cos(a))*(1-.57*f))
    }
   }
   limb(p,0x532b54,[A,Y,B],[A,Y-drop,B],.016)
   cushion(p,light,A,Y-drop,B,.114,.205,.114)
   spray(p,A,Y-drop+.15,B,5,.31,petal,[0x9275df,0x418aba],-1.06,a)
   cushion(p,light,A,Y-drop-.28,B,.033,.056,.033)
   cyl(p,0xcd9558,A,Y-drop+.16,B,.052,.122,.097)
  }
 }
}
// Centre lines in local metres [x, z, endX, endZ]. Leave Gloamwood’s
// shortcut unmarked so the trail never leads into a closed ridge.
const tracks=[
 [],
 [ // Gloamwood: southern loop and flower clearings.
  [0,24,0,18],[-17,18,17,18],[-17,18,-17,-1],[-6.25,18,-6.25,-1],
  [-17,-1,4.5,-1],[4.5,-1,4.5,-6],[4.5,-6,17,-6],
  [17,18,17,1],[17,1,16,1],[16,1,16,-6],
  // The narrow saddle between the two long northern ridges.
  [4.5,-6,4.5,-8],[-7,-8,4.5,-8],[-7,-8,-7,-18],
  [-17,-1,-19.7,-1],[-19.7,-1,-19.7,-18],[-12,-15,-12,-18],
  [17,-6,17,-18],[-19.7,-18,17,-18],[0,-18,0,-22],[14,-18,14,-22]
 ],
 [ // Orchid Wilds: entrances around the southern ledges and both wisp ruins.
  [0,24,0,19.5],[-17,19.5,17,19.5],[-17,19.5,-17,0],[-5.5,19.5,-5.5,8],
  [-5.5,8,6.5,8],[0,8,0,-7.5],[6.5,19.5,6.5,-19],
  [-17,0,-6.5,0],[-6.5,8,-6.5,-19],[-6.5,8,-5.5,8],
  [-17,0,-21,0],[-21,0,-21,-12],[-21,-12,-6.5,-12],[-18,-12,-18,-19],
  [-6.5,-7.5,6.5,-7.5],[6.5,3,17,3],[17,19.5,17,14],[17,14,21,14],
  [21,14,21,3],[17,3,21,3],[17,3,17,-19],[-18,-19,17,-19],
  [0,-19,0,-22],[-14,-19,-14,-22]
 ],
 [[0,24,0,15],[0,15,17,15],[17,15,17,7],[0,15,-18,15],[-18,15,-18,2],
  [-17,-10,-17,-18],[-17,-18,0,-18],[0,-18,0,-22]]
]
// Folded leaves in the duff, arched fern fronds in the humid delta.
// A zero bend keeps fallen leaves still under the wind shader.
function forestFloor(p,i,r,trail,clear,time,puppy,patrolCenters){
 const leaves=new Batch()
 function leaf(x,y,z,a,len,w,rise,tint,bend){
  const u=cos(a),v=sin(a),c=new Color(tint)
  const mid=c.clone().multiplyScalar(1.34)
  const k=leaves.v(x,y,z,c.clone().multiplyScalar(.44))
  for(const s of [-1,0,1]){
   leaves.v(x+u*len*.44+s*v*w,y+.55*rise+(s?.006:w*.42),z+v*len*.44-s*u*w,s?c:mid,bend*.47)
  }
  leaves.v(x+u*len,y+rise,z+v*len,c,bend)
  leaves.f.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
 }
 if(i===1){
  const shades=[0xb26360,0xe49458,0x765391,0xa25c8f,0x487e94,0xc77575]
  for(let j=0;j<7300;j++){
   const x=43*r()-21.5,z=r()*45-21.5
   if(!clear(x,z)||r()>(trail(x,z)<-.41?.22:noise(x,z)))continue
   const size=.09+r()*.21
   leaf(x,.004+.009*r(),z,r()*tau,size,.245*size,.025*r(),shades[j%6],0)
  }
  const roots=new Batch()
  for(let j=0;j<105;j++){
   const x=42*r()-21,z=44*r()-21
   if(!clear(x,z)||abs(trail(x,z))>.87)continue
   const u=sin(j)*1.6,v=cos(j)*1.6
   bough(roots,[[x-u,-.17,z-v],[x-u*.59,.01,z-v*.39],[x,.043,z],[x+u*.77,-.058,z+v*.38],[x+u,-.15,z+v]],.125,.016,7,[0x292138,0x81506a])
  }
  if(roots.p.length){
   const m=roots.finish(p)
   m.material=new MeshStandardMaterial({vertexColors:true})
   m.userData.ownsMaterial=true
  }
 }else{
  for(let j=0;j<770;j++){
   const x=r()*43-21.5,z=r()*45-21.5
   if(!clear(x,z)||trail(x,z)<-.12||noise(x*.63,z*.63)<.36)continue
   const size=.38+.63*r()
   for(let k=0;k<6;k++){
    const a=j+k*2.4,u=cos(a),v=sin(a),len=size*(.57+.51*r())
    const tint=[0x227746,0x6bae32,0x32a65a,0x9fc745][(k+j)%4]
    let previous
    for(let b=0;b<=7;b++){
     const t=b/7,h=len*(.42*sin(t*2.42)+t*.19)
     const stem=leaves.v(x+u*t*len+v*.012,h,z+v*t*len-u*.012,tint)
     leaves.v(x+u*t*len-v*.012,h,z+v*t*len+u*.012,tint)
     if(b)leaves.quad(previous,previous+1,stem+1,stem)
     previous=stem
     const l=len*(.24-.17*t)
     for(const side of [-1,1])leaf(x+u*t*len,h,z+v*t*len,a+side*(1.11-.49*t),l,.23*l,.11*len*(1-t),tint,.17*len)
    }
   }
  }
 }
 const cover=leaves.finish(p)
 cover.userData.ownsMaterial=true
 cover.material=windMaterial(time,puppy,patrolCenters)
 if(patrolCenters)cover.castShadow=false
}
function grade(i,z){return i===3?summit(z):0}
const powder=new Color(0xedfaff),shadow=new Color(0x85a6d6)
const packed=new Color(0xa0c3df),iceBlue=new Color(0x6dbfe8)
function snowColor(c,x,z,fine,track,speckle){
 const drift=z+.27*x+.47*sin(1.65*x+z)
 const coarse=noise(.2*x,drift*.88)
 const ice=MathUtils.smoothstep(noise(x*.49+1,z*.38)+.12*coarse,.65,.84)
 return c.copy(shadow).lerp(powder,.82*coarse+.23*fine).lerp(packed,track)
  .lerp(iceBlue,ice*.73).multiplyScalar(.94+.06*cos(drift*8+fine)+.038*speckle)
}

export function* basin(p,i,random,time,puppy,patrolCenters){
 const nx=220,nz=240
 const floor=new PlaneGeometry(1,1,nx,nz)
 const v=floor.attributes.position,colors=[]
 const [shade,turf,path]=[[],[0x191935,0x36476a,0x8961a0],[0x124435,0x74ac3a,0xe7a354],[]][i].map(c=>new Color(c))
 const c=new Color(),ridges=islands[i].slice(0,-1)
 // Keep a mossy verge between the trail and the permanent ridges.
 if(i!==3)ridges.push(...borders[i])
 const level=(_,z)=>grade(i,z)
 function trail(x,z){
  let d=100
  for(const [a,b,u,v] of tracks[i]){
   const dx=x-max(min(a,u),min(x,max(a,u))),dz=z-max(min(b,v),min(z,max(b,v)))
   d=min(d,dx*dx+dz*dz)
  }
  return Math.sqrt(d)-1.26+.95*(noise(x*.36,z*.36)-.5)+.28*sin(x*.72+z*.65)
 }
 function margin(x,z){
  let edge=span-abs(x)
  for(const [a,b,w,d] of ridges)edge=min(edge,hypot(max(0,abs(x-a)-w/2),max(0,abs(z-b)-d/2)))
  return edge
 }
 const clear=(x,z)=>abs(x)<22&&z<23.8&&z> -21.8&&margin(x,z)>.03
 for(let j=0;j<v.count;j++){
  if(j%2048===0)yield
  const z=Math.floor(j/(nx+1))*.2-24,x=(j%(nx+1))*.2-span
  const fine=noise(x*2,z*2)
  v.setXYZ(j,x,level(x,z)-.024+.026*fine,z)
  const edge=margin(x,z)
  let d=trail(x,z)+.52*(fine-.5)
  if(i!==3)d=max(d,.4-edge)
  const track=(1-MathUtils.smoothstep(d,-.63,.54))*.91
  if(i===3)snowColor(c,x,z,fine,track,random())
  else{
   const coarse=noise(.35*x,.35*z)
   c.copy(shade).lerp(turf,.82*coarse+.23*fine).lerp(path,track)
   c.multiplyScalar(i===1?.58+.55*coarse+.24*fine+.08*random():.62+.39*coarse+.11*random()+.21*fine)
  }
  c.multiplyScalar(.51+.49*MathUtils.smoothstep(edge,0,1.8))
  colors.push(...c)
 }
 floor.setAttribute('color',new Float32BufferAttribute(colors,3))
 floor.computeVertexNormals()
 const stone=group(p)
 const ground=new Mesh(floor)
 ground.receiveShadow=true
 stone.add(ground)
 stoneSurface(stone)
 yield
 if(i!==3)forestFloor(p,i,random,trail,clear,time,puppy,patrolCenters)
}

function treeModel(i,height,id,light,bake,far=false){
 const prototype=new Group(),wood=new Batch(),foliage=new Batch()
 let seed=(id+1)*2731
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 if(i===3)spruce(wood,foliage,0,0,0,height,random)
 else tree(prototype,wood,foliage,0,0,0,height,i===2,light,random,far)
 if(wood.p.length)wood.finish(prototype)
 if(foliage.p.length)foliage.finish(prototype)
 return bake(prototype)
}

// Each stand reuses a small family of hand-shaped canopies. Keep separate
// transforms for camera cutaways, while sharing the dense branches and snow.
export function* forest(parts,i,light,bake){
 const variants=new Map()
 for(const parent of parts){
  const {plants,trees}=parent.userData
  yield* plants.finish(parent)
  delete parent.userData.plants
  for(const treeInfo of trees){
   const {x,y,z,h}=treeInfo
   const id=Number(h>5)*5+Math.abs(Math.floor(11*x+71*z))%5
   const height=id<5?4.2:6.5
   if(!variants.has(id)){
    variants.set(id,treeModel(i,height,id,light,bake))
    yield
   }
   const model=variants.get(id).clone()
   model.position.set(x,y,z)
   model.scale.setScalar(h/height)
   model.rotation.y=7*x+z
   treeInfo.model=model
   parent.add(model)
  }
 }
}

// Sculpt each continuous ridge from the collision footprint. A rounded
// perimeter, eroded stone face and soft moss or snow lip share one surface.
export function ridge(p,i,[cx,cz,w,d],random,light,bake,outer=false){
 const plants=p.userData.plants??=new Scenery()
 const snow=i===3,night=i===1,high=outer?1.42:1
 const [rock,face,lichen,top]=[[],[0x211b43,0x6d6292,0x19425d,0x4aa795],
  [0x123838,0x688477,0x226539,0x9dbb39],[0x263657,0x7894bd,0xa4c8ec,0xf6fbff]][i].map(c=>new Color(c))
 function surface(x,z){
  const u=abs(x-cx)-w/2,v=abs(z-cz)-d/2,r=.74
  const edge=r-hypot(max(0,u+r),max(0,v+r))-min(0,max(u+r,v+r))
  const erosion=noise(x*1.4,z*1.4),mass=noise(x*.38+3,z*.38)
  const t=edge+.49*(erosion-.5)+.42*(mass-.5)
  let slope=MathUtils.smoothstep(t,-.62,snow?1.32:.69)
  // Snow collects on shelves above each band of exposed slate.
  if(snow)slope-=.033*sin(4*PI*slope)
  const height=high*(snow?.95+mass*2.65+erosion*.87:night?.63+mass*1.34+erosion*.36:.44+mass*1.65+erosion*.56)
  return {y:grade(i,z)-.22+slope*height,t,mass,erosion}
 }
 const blocks=new Batch(),nx=Math.ceil((w+1.8)*6),nz=Math.ceil((d+1.8)*6)
 for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
  const x=cx+(k/nx-.5)*(w+1.8),z=cz+(j/nz-.5)*(d+1.8)
  const {y,t,mass,erosion}=surface(x,z)
  const color=rock.clone().lerp(face,.61*erosion+.22*mass+.11*random())
  const cap=lichen.clone().lerp(top,.75*mass+.22*erosion+.09*random())
  if(snow){
   const band=y-grade(i,z)+.17*mass+.12*sin(.9*x+z)
   color.multiplyScalar(.76+.21*sin(13*band)+.13*cos(23*band))
   const shelf=.5+.5*cos(7*band)
   color.lerp(cap,MathUtils.smoothstep(t+.49*erosion+.31*shelf,.53,1.04))
  }else color.lerp(cap,MathUtils.smoothstep(t+.28*erosion,.25,.7))
  color.multiplyScalar(.62+.39*MathUtils.smoothstep(t,-.36,.43)+.12*sin(14*y+3*erosion))
  const id=blocks.v(x,y,z,color)
  if(k&&j)blocks.quad(id-nx-2,id-1,id,id-nx-1)
 }
 blocks.finish(p)
 const trees=p.userData.trees??=[]
 function plant(x,y,z,h){
  trees.push({x,y,z,h,radius:h*(snow?.34:.72)})
 }
 const count=Math.ceil(max(w,d)/(outer?3.45:4.7))
 for(let j=0;j<count;j++){
  const u=(j+.31+.4*random())/count-.5
  const x=cx+(w>d?u*w:random()-.5),z=cz+(d>=w?u*d:random()-.5)
  const y=surface(x,z).y-.23,h=(outer?5.1:3.36)+random()*2.68
  plant(x,y,z,h)
  if(snow&&j%2===0){
   const dx=w>d?x+1.29:x+.38,dz=d>=w?z+1.26:z-.46
   plant(dx,surface(dx,dz).y-.08,dz,h*(.33+.34*random()))
  }
 }
 const around=2*(w+d)
 for(let j=0;j<around*2.8;j++){
  const along=random()*around,side=along>w+d?-1:1,a=along%(w+d)
  const inset=random()*1.32-.4
  const x=cx+side*(a<w?a-w/2:w/2-inset),z=cz+side*(a<w?inset-d/2:a-w-d/2)
  const {y,t}=surface(x,z)
  if(t<-.56)continue
  const size=.23+random()*.48
  if(night&&t<.26){
   const c=rock.clone().lerp(face,random()*.86)
   cushion(p,c.getHex(),x,y-.13,z,size,.21+size*.41,size*.82).rotation.y=random()*PI
  }
  if(snow){
   if(t>.14&&j%10===0){
    crystal(p,x,y-.12,z,.91+random()*.79)
   }
   if(t<-.15&&j%3===0){
    const rock=cushion(p,0x526989,x,y-.08,z,size*1.45,size*.71,size)
    rock.rotation.set(.15,j,.22)
    cushion(p,0xe6f4ff,x,y+size*.29,z,size*1.39,size*.55,size*.96).rotation.copy(rock.rotation)
   }
  }else{
   const tilt=.32+random()*.53
   const variant=j%3
   const kind=night?'fern':j%5===0?'bromeliad':'palm'
   plants.place(kind==='bromeliad'?kind:kind+variant,far=>{
    const node=new Group(),angle=.33+variant*.265
    if(kind==='bromeliad'&&!far)bromeliad(node,0,0,0,1,0)
    else{
     const leaf=night?frond:far?petal:banana
     spray(node,0,0,0,night?7:5,1,leaf,night?violet:palm,angle)
     if(kind==='bromeliad')spray(node,0,0,0,3,.73,frond,[0xff593b,0xffb62e],1.04)
    }
    return bake(node)
   },x,y-(night?.04:.07),z,size*(night?1.31:kind==='palm'?1.97:2.18),j,tilt*.12)
   if(night&&j%3===0){
    const h=(.33+1.23*random())*(.48+.52*MathUtils.smoothstep(t,-.3,.32))
    const color=[0xb5489f,0x7654c5,0xd05d89,0x388bbe][j%4]
    const fungi=far=>{
     const node=new Group()
     if(far)mesh(node,toadstool(color,false),0xffffff)
     else mushroomModel(node,color,light)
     return bake(node)
    }
    // Keep both caps over the solid ridge, clear of the walking lane.
    const plantCap=(u,size)=>{
     const margin=size*.58
     const X=MathUtils.clamp(u,cx-w/2+margin,cx+w/2-margin)
     const Z=MathUtils.clamp(z,cz-d/2+margin,cz+d/2-margin)
     plants.place('cap'+color,fungi,X,surface(X,Z).y-.04,Z,size,X*7+Z)
    }
    plantCap(x,h)
    if(j%2===0)plantCap(x+.29,h*.46)
   }
   if(!night&&j%3===0)plants.place('flower',far=>{
    const node=new Group()
    if(far){
     spray(node,0,0,0,5,1,petal,[0xe62975,0xff6986],.14)
     spray(node,0,.11,0,4,.55,petal,[0xffbf61],.65)
    }else{
     flower(node,0,0,0,1,false)
     node.children[0].rotation.x=0
    }
    return bake(node)
   },x,y+size*.78,z,size*1.09,x,.18*cos(z))
  }
 }
}
export function undergrowth(p,i,random,light,banks){
 for(let j=0;j<420;j++){
  const [a,b]=banks[j%banks.length],t=random()*tau,r=2+2.86*random()
  const x=a+sin(t)*r,z=b+cos(t)*r
  if(min(abs(x-a),abs(z-b))<1.7)continue
  const scale=.15+.42*random()
  if(i===3){
   if(j%4===0)crystal(p,x,0,z,scale*.83)
   else cushion(p,0xe4f6ff,x,-.06,z,scale,.13,scale*.65)
  }else{
   spray(p,x,0,z,7,scale,frond,i===1?violet:fern,.76,j)
   if(i===2&&j%5===0)flower(p,x,scale*.42,z,scale*.55,false)
   if(i===1&&j%4===0)orb(p,light,x,scale*.71,z,.047)
  }
 }
}

// A sloping waterline with the same roots and foliage as the next region.
// Sample it for both the mesh and the plantings so every trunk meets soil.
export function* woodedBanks(p,jungle,random,light,bake){
 const trees=new Scenery(),bank=new Batch(),rim=group(p)
 const [deep,rock,moss,top]=(jungle?
  [0x113344,0x446552,0x258253,0x9ec442]:[0x171636,0x49395e,0x1e5e69,0x63619c]).map(c=>new Color(c))
 const model=far=>treeModel(jungle?2:1,6,2,light,bake,far)
 for(const side of [-1,1]){
  function shore(z,d){
   const edge=20.35+sin(z*.43+side)+.68*cos(z*.8)+noise(z,side)*.68
   const x=side*(edge+d)
   const rise=MathUtils.smoothstep(d,0,2.3)
   const y=-1.95+MathUtils.smoothstep(d,0,1.4)*1.47+
    rise*(.24+noise(x*.34,z*.29)*1.08+.19*d)+.42*noise(x*1.4,z*1.6)
   const ends=MathUtils.smoothstep(abs(z),17,21)
   return [x,MathUtils.lerp(y,-2,max(ends,MathUtils.smoothstep(d,7,10))),z]
  }
  // Reverse the rows on the east bank so both surfaces face up.
  const columns=41
  for(let j=0;j<=168;j++){
   for(let k=0;k<columns;k++){
    const [x,y,z]=shore(side*(21-j*.25),k*.25)
    const shade=rock.clone().lerp(deep,MathUtils.smoothstep(-y,.71,1.62))
    shade.lerp(moss,MathUtils.smoothstep(y,-.83,-.29)).lerp(top,noise(x,z)*MathUtils.smoothstep(y,-.43,.27))
    const id=bank.v(x,y,z,shade.multiplyScalar(.66+.57*noise(2*x,2*z)))
    if(j&&k)bank.quad(id-columns-1,id-columns,id,id-1)
   }
  }
  for(let j=0;j<9;j++){
   const [x,y,z]=shore(-16.5+j*4+1.15*random(),2.31+random()*2.35)
   const size=(j%3===1?.56:.91)+random()*.39
   trees.place('Waterside tree',model,x,y-.19,z,size,random()*tau)
  }
  for(let k=0;k<62;k++){
   const [x,y,z]=shore(-17.5+35*random(),1.24+random()*1.91)
   const h=.45+random()*.94
   spray(rim,x,y-.12,z,6,h,frond,jungle?fern:violet,.65,random()*tau)
   if(k%4===0){
    if(jungle)flower(rim,x,y+.33*h,z,h*.81,false)
    else mushroom(rim,x,y-.11,z,h*1.12,k%8?0xb14b9f:0x537ed4,light)
   }
   if(k%2===0){
    const [u,v,w]=shore(z,.54+random()*.47)
    cushion(rim,rock,u,v-.2,w,h*.68,h*.53,h*.81).rotation.set(.22,k,.33)
    spray(rim,u,v-.1,w,6,h*.84,frond,jungle?fern:violet,1.07,k)
   }
  }
  yield
 }
 bank.finish(rim)
 bake(rim)
 yield
 yield* trees.finish(p)
}

// Keep the entire mountain silhouette outside both playable spaces.
// The pass joins Cloudspire along its north shore, which stays open.
export function passRidges(p){
 const rock=new Batch()
 const granite=new Color(0x2b4469),slate=new Color(0x91acc6)
 const snow=new Color(0xe0f1ff)
 for(const side of [-1,1]){
  const length=54,n=length*4
  for(let k=0;k<=52;k++){
   const depth=k*.23
   for(let j=0;j<=n;j++){
    const along=j*.25-length*.5
    const x=side*(23.8+depth)
    const z=along+2
    const fold=noise(x*.55,z*.55)
    const mass=noise(x*.16+7,z*.16)
    const apron=MathUtils.smoothstep(depth,0,3.1)
    const y=-1.96+apron*(1.2+fold*2.3+mass*2.8+depth*(.51+mass*.92))+.24*noise(2*x,2*z)
    const c=granite.clone().lerp(slate,.53*mass+.39*fold)
    const cover=MathUtils.smoothstep(y+fold*3-1.5*mass,2.1,5.3)
    c.lerp(snow,cover*(.54+.46*noise(x*1.6,z*1.6)))
    const m=rock.v(x,y,z,c)
    if(k&&j)rock.quad(m-n-2,m-1,m,m-n-1)
   }
  }
 }
 rock.finish(p)
}

// Follow the walkable disc at the waterline. The ledge below it breaks
// into irregular shelves while the top stays clear of the bridge decks.
export function* shores(p,road,i,radius){
 const banks=new Batch(),n=80
 const [deep,rock,rim,turf]=[
  [0x181736,0x48405d,0x2d6263,0x775990],
  [0x143445,0x566a52,0x1b784f,0xacc94a],
  [0x203765,0x729bcb,0x98d9f6,0xf4faff]
 ][i].map(c=>new Color(c))
 for(const [x,z] of road.banks){
  yield
  for(let j=0;j<=n;j++){
   const a=j*tau/n,u=sin(a),v=cos(a)
   const f=noise(x+u*6,z+v*6),w=noise(x+u*13,z+v*13)
   const stride=25
   const sample=(r,h,c)=>{
    const m=banks.v(x+u*r,h,z+v*r,c)
    if(j&&m%stride)banks.quad(m-stride-1,m-1,m,m-stride)
   }
   sample(radius+.48*f,-1.65,deep)
   sample(radius+.53*w,-1.13,rock)
   sample(radius-.26+.55*f,-.49-.32*w,deep)
   sample(radius+.21*f,-.33,rock)
   sample(radius+.13*f,-.12,rim)
   for(let k=19;k>=0;k--){
    const r=k*radius/19,X=x+r*u,Z=z+r*v
    if(i===2){
     const fine=noise(2*X,2*Z)
     const c=snowColor(new Color(),X,Z,fine,0,noise(7*X,7*Z))
     sample(r,-.045+.026*fine,c.lerp(rim,.65*(k/19)**8))
     continue
    }
    const c=rim.clone().lerp(turf,.81-.59*(k/19)**6+.35*noise(X,Z))
    c.multiplyScalar(.65+.31*noise(.52*X,.52*Z)+.21*noise(3*X,3*Z))
    sample(r,-.037+.009*noise(X,Z),c)
   }
  }
 }
 // Sample the same snow in crossing coordinates across the stone spans.
 if(i===2)for(const [x,z,east] of road.bridges){
  for(let slab=-2;slab<=2;slab++)for(let j=0;j<=5;j++)for(let k=0;k<=22;k++){
   const u=(k/22-.5)*(deckWidth-.18),v=slab+(j/5-.5)*.94
   const X=x+(east?v:u),Z=z+(east?-u:v),fine=noise(2*X,2*Z)
   const c=snowColor(new Color(),X,Z,fine,.45,noise(7*X,7*Z))
   const m=banks.v(X,.011+.016*fine,Z,c)
   if(j&&k)banks.quad(m-24,m-1,m,m-23)
  }
 }
 const land=group(p)
 banks.finish(land)
 stoneSurface(land)
}

export function* lagoon(p,road,time){
 const water=new Batch(),base=new Color(road.water),shallows=new Color(0x65dadb)
 for(let j=0;j<=240;j++)for(let k=0;k<=160;k++){
  if(!k&&j%20===0)yield
  const x=k*.55-44,z=j*.32-47
  let nearest=Infinity
  for(const [a,b] of road.banks)nearest=min(nearest,(x-a)**2+(z-b)**2)
  // Store proximity in the existing bend channel, sampled once per vertex.
  const depth=Math.sqrt(nearest)-bankRadius-.43*noise(x,z)
  const shore=1-MathUtils.smoothstep(depth,-.42,1.46)
  const c=base.clone().multiplyScalar(.59+.64*noise(.21*x,.16*z)).lerp(shallows,.36*shore)
  const m=water.v(x,-1.46,z,c,shore)
  if(k&&j)water.quad(m-162,m-1,m,m-161)
 }
 const m=water.finish(p)
 m.name='Lagoon'
 m.castShadow=false
 m.userData.ownsMaterial=true
 m.material=waterMaterial(time,{open:true})
}

// A shallow cup with radiating ribs and a slit facing away from the path.
function padGeometry(){
 const b=new Batch(),n=72
 for(let j=0;j<=n;j++){
  const rib=j%6
  const a=tau*(j+(rib===1?-.69:rib===5?.69:0))/n,u=sin(a),v=cos(a)
  const notch=Math.exp(-Math.min(j,n-j)*1.33)
  for(let k=0;k<=9;k++){
   const f=min(k/8,1),r=f*(1-.58*notch+.026*sin(7*a)+.018*sin(12*a))
   const vein=rib===0
   const y=k===9?-.15:.027*f**6*(1+sin(a*5))+(vein?.005*f:0)
   const color=new Color(0x397838).lerp(new Color(0x9cca3f),.71*f+.22*cos(a))
   if(vein)color.lerp(new Color(0xc4df5a),.26)
   if(k===9)color.multiplyScalar(.37)
   const m=b.v(u*r,y,v*r,color)
   if(j&&k)b.quad(m-11,m-10,m,m-1)
  }
 }
 return b.finish(new Group()).geometry
}
const pad=padGeometry()
export function lilyPad(p,x,y,z,s){
 const m=mesh(p,pad,0xffffff,x,y,z)
 m.rotation.y=s*PI/2+.22*sin(z)
 m.scale.set(1.23,1,1.44)
 flower(p,x+s*.97,y+.025,z,.46,false)
}
