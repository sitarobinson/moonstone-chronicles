// Kilnwing's body, horns and scales share the wing, frill and tail pivots
// used in flight. The face has its own animated surface in dragonFace.js.
import {
 BufferGeometry,CatmullRomCurve3,Color,DoubleSide,Float32BufferAttribute,Group,MathUtils,Mesh,
 Matrix4,MeshStandardMaterial,PlaneGeometry,Skeleton,SkinnedMesh,Sphere,SphereGeometry,Uint16BufferAttribute,Vector3
} from 'three'
import {dragon,wings,tail,tailStep} from '../../rigs/dragon.js'
import {surface} from './dragonFace.js'

const {sin,cos,PI}=Math
const tau=2*PI
const V=(x,y,z)=>new Vector3(x,y,z)
const color=hex=>new Color(hex)
const coral=0xff8696,rose=0xd84d79,blush=0xffb5af,cream=0xfff7ec,peach=0xffd1b9
const paint=new MeshStandardMaterial({vertexColors:true,side:DoubleSide})

function finish(parent,geometry,tint){
 geometry.setAttribute('color',new Float32BufferAttribute(tint,3))
 const m=new Mesh(geometry,paint)
 m.castShadow=m.receiveShadow=true
 parent.add(m)
 return m
}

function oval(parent,at,size,base,tip=base,tilt=0){
 const geo=new SphereGeometry(1,28,18),p=geo.attributes.position
 const tint=[],c=color(base),high=color(tip)
 for(let i=0;i<p.count;i++)tint.push(...c.clone().lerp(high,.5+.5*p.getY(i)))
 const part=finish(parent,geo,tint)
 part.position.set(...at)
 part.scale.set(...size)
 part.rotation.z=tilt
 return part
}

// Build a curved surface from rings, closing the seam with shared normals.
function rings(parent,rows,sides,point){
 const pos=[],tint=[],index=[]
 for(let j=0;j<=rows;j++){
  const section=point(j/rows)
  for(let i=0;i<sides;i++){
   const [v,dye]=section(tau*i/sides)
   pos.push(...v)
   tint.push(...dye)
   if(j){
    const a=j*sides+i,b=j*sides+(i+1)%sides
    index.push(a-sides,b-sides,a,a,b-sides,b)
   }
  }
 }
 const geo=new BufferGeometry()
 geo.setAttribute('position',new Float32BufferAttribute(pos,3))
 geo.setIndex(index)
 geo.computeVertexNormals()
 return finish(parent,geo,tint)
}

// Flatten a scale along the surface it grows from. A broad round
// root blends under the next layer, with a convex ridge down to the tip.
function scale(parent,points,normal,width,depth,base,tip,faceted=false){
 const path=new CatmullRomCurve3(points.map(p=>V(...p)))
 const n=V(...normal),start=color(base),end=color(tip)
 return rings(parent,16,faceted?20:18,t=>{
  const at=path.getPoint(t),dir=path.getTangent(t)
  const across=n.clone().cross(dir).normalize(),up=dir.cross(across)
  const size=faceted?sin(PI*t**.727)**.926:Math.sqrt(1-(2*t-1)**2)*(1.38-1.01*t)
  const dye=start.clone().lerp(end,MathUtils.smoothstep(t,.13,1))
  return a=>{
   const w=cos(a),h=sin(a)
   if(!faceted)return [at.clone().addScaledVector(across,width*size*w)
    .addScaledVector(up,depth*size*h),dye]
   // A central ridge and a fine pearl bevel catch light as the head turns.
   const ridge=h>0?1-.53*Math.abs(w)-.47*w**6:h*.662
   const rim=MathUtils.smoothstep(Math.abs(w),.735,.938)
   const shine=Math.max(0,h)**9
   const face=dye.clone().lerp(end,.32*Math.max(0,h)+.113*rim)
   face.multiplyScalar(.825+.17*Math.max(0,ridge)+.214*shine-.145*rim)
   if(h>.15&&h<.45)face.lerp(end,.864*sin(PI*t)**2)
   return [at.clone().addScaledVector(across,width*size*w)
    .addScaledVector(up,depth*size*ridge),face]
  }
 })
}

// A single pear-shaped body, with the bib and the rose spots painted into
// the skin. The arms can swing across it without catching on a chest ruff.
function torso(){
 const profile=new CatmullRomCurve3([
  V(-1.23,-1.235,0),V(-1.21,-1.174,.598),V(-1.17,-.87,.918),
  V(-1.14,-.505,1.043),V(-1.18,-.056,.957),V(-1.312,.39,.763),
  V(-1.447,.769,.57),V(-1.455,1.066,0)
 ])
 const shade=color(0xda537d),light=color(0xff9295),low=color(0xffc9bb),high=color(cream)
 rings(dragon,56,80,t=>{
  const {x,y,z:r}=profile.getPoint(t)
  const bib=low.clone().lerp(high,MathUtils.smoothstep(y,-1.1,.35))
  return a=>{
   const front=cos(a),side=sin(a)
   const dye=shade.clone().lerp(light,.46+.35*front+.17*y)
   const edge=.62+.14*MathUtils.smoothstep(y,-.55,.3)-.06*Math.cos(5*side)
   dye.lerp(bib,MathUtils.smoothstep(front,edge-.032,edge+.029))
   return [V(x-r*front,y,r*side),dye]
  }
 })
 // Dorsal plates continue into the tail, down the ridge between the wings.
 for(const [x,y,r] of [[-.65,.72,.41],[-.39,.39,.39],[-.24,.038,.32],[-.188,-.246,.245]]){
  scale(dragon,[[x-.254,y-.166,0],[x,y,0],[x+r,y+.126,0]],[0,0,1],r*.71,r*.49,rose,blush)
 }
}

// Grow the crest from the same curved forehead as the face. Smaller
// overlapping scales lead into the swept points between the horns.
function crest(){
 const spike=(points,width,depth,side=0)=>{
  scale(dragon,points,[-1,1,side],width,depth,0xec899a,cream,true)
 }
 spike([[-2.46,2.66,0],[-2.345,3.097,0],[-2.062,3.391,0],[-1.671,3.884,0]],.323,.229)
 spike([[-2.017,2.911,0],[-1.755,3.321,0],[-1.24,3.562,0],[-.864,3.775,0]],.338,.284)
 spike([[-1.583,2.856,0],[-1.205,3.206,0],[-.516,3.486,0]],.306,.252)
 spike([[-1.101,2.639,0],[-.817,2.95,0],[-.212,3.076,0]],.236,.197)
 // The central plates bridge the seam where the left and right fans meet.
 for(const [y,size] of [[1.916,.107],[2.123,.132],[2.355,.168]]){
  const points=[0,.45,1].map(t=>surface(0,y+size*2.775*t,size*(.057+.775*t)))
  spike(points.reverse(),size,.436*size)
 }
 for(const s of [-1,1]){
  spike([[-2.376,2.692,.227*s],[-2.175,3.041,.394*s],[-1.894,3.325,.515*s],
   [-1.506,3.601,.769*s]],.234,.183,.61*s)
  spike([[-1.986,2.798,.307*s],[-1.702,3.133,.546*s],[-1.085,3.401,.997*s]],.248,.218,.79*s)
  spike([[-1.562,2.71,.342*s],[-1.16,2.981,.641*s],[-.655,3.075,.863*s]],.204,.183,.91*s)
  for(const [angle,y,sweep,lift,width] of [
   [.041,2.01,.148,.255,.074],[.082,2.128,.228,.306,.102],
   [.074,2.304,.343,.349,.124],[.06,2.493,.449,.39,.16],
   [.224,2.381,.367,.326,.114],[.362,2.536,.551,.301,.158],
   [.478,2.698,.676,.232,.151],[.541,2.541,.685,.257,.131]
  ]){
   const points=[0,.48,1].map(t=>surface(s*(angle+sweep*t),y+lift*t,.003+width*t*.92))
   spike(points,width,.481*width,s*(angle+sweep))
  }
 }
}

function horn(s){
 // Grow out from the temples, then curl back in to frame the crest.
 const path=new CatmullRomCurve3([V(-1.515,2.06,s*.91),V(-1.524,2.335,s*1.279),
  V(-1.494,2.813,s*1.464),V(-1.532,3.289,s*1.249)])
 const base=color(0x9662a5),pink=color(0xff819c),tip=color(0xffefd3)
 rings(dragon,56,32,t=>{
  const at=path.getPoint(t),axis=path.getTangent(t)
  const side=V(1,0,0).cross(axis).normalize(),up=axis.cross(side)
  const dye=base.clone().lerp(pink,t).lerp(tip,MathUtils.smoothstep(t,.61,1))
  const width=.337*(1-.26*t)*Math.sqrt(1-t**3)
  return a=>{
   const groove=(.5+.5*cos(t*2.77*tau+s*a))**6
   const r=width*(1-.095*groove)
   return [at.clone().addScaledVector(side,r*cos(a)).addScaledVector(up,r*sin(a)),
    dye.clone().multiplyScalar(1-.25*groove)]
  }
 })
}

// The ear opens like a tiny wing. Loft both sides from the cheek to
// three scalloped points, raising the ribs out of the pale inner skin.
function ear(s){
 const fan=new Group()
 fan.position.set(-1.648,1.426,1.197*s)
 dragon.add(fan)
 const tips=[V(.656,.048,1.086),V(.632,-.415,.957),V(.419,-.636,.658),V(.124,-.594,.164)]
 const web=color(0xffe3b9),rim=color(0xff8990),root=color(0xdc5179)
 rings(fan,28,96,t=>{
  const arch=sin(PI*t),taper=Math.sqrt(1-t*t)
  return a=>{
   const along=3*Math.min(a,tau-a)/PI
   const k=Math.min(2,Math.floor(along)),u=along-k
   const hollow=sin(PI*u),rib=1-MathUtils.smoothstep(hollow,.035,.468)
   const tip=tips[k].clone().lerp(tips[k+1],u)
   tip.z-=hollow*[.154,.088,.028][k]
   tip.y+=hollow*[.038,.103,.078][k]
   const y=along/3
   const p=V(-.187,.297-.569*y,-.054).lerp(tip,t)
   p.y+=arch*(.161-.114*y)
   p.x-=.127*arch+sin(a)*taper*(.108+.026*rib)+.028*rib*arch+.112*hollow*t*t
   p.z*=s
   const dye=root.clone().lerp(rim,.35+.65*t)
   const panel=MathUtils.smoothstep(t,.193,.649)*(1-MathUtils.smoothstep(t,.946,1))
   dye.lerp(web,(1-rib)*panel*(a<PI?.51:.99))
   return [p,dye]
  }
 })
 return fan
}

// The small hands rest against the breast. Keep the arm and wrist on
// one surface and taper the two ivory claws towards the belly.
function forearm(s){
 const arm=new Group()
 arm.name='Dragon forearm'
 arm.position.set(-1.57,.36,.594*s)
 dragon.add(arm)
 const path=new CatmullRomCurve3([
  V(.206,.088,0),V(-.062,-.068,.251),V(-.378,-.295,.314),
  V(-.57,-.44,.236),V(-.62,-.538,0)
 ])
 const shade=color(0xe86784),light=color(0xffa19a),spot=color(0xf3667c)
 rings(arm,44,48,t=>{
  const at=path.getPoint(t),z=.086*sin(PI*t)-.156*t*t
  return a=>{
   const front=cos(a),r=at.z
   const mark=Math.exp(-(((t-.49-.07*sin(a))/.046)**2))+.81*Math.exp(-(((t-.63-.07*sin(a))/.039)**2))
   const dye=shade.clone().lerp(light,.67+.31*front).lerp(spot,mark*MathUtils.smoothstep(front,.72,1))
   return [V(at.x-.567*r*front,at.y+.824*r*front,s*(z+r*sin(a))),dye]
  }
 })
 for(const [x,z,r] of [[-.66,-.22,.084],[-.717,-.015,.061]]){
  scale(arm,[[x+.071,-.439,s*z],[x,-.508,s*z],[x-.038,-.608,s*(z-.038)]],
   [-1,0,0],r,.85*r,peach,cream)
 }
 return arm
}

function foot(s){
 const leg=new Group()
 dragon.add(leg)
 const x=-1.159,z=.842
 const profile=new CatmullRomCurve3([V(-.225,-1.308,0),V(-.203,-1.298,.337),
  V(-.127,-1.129,.496),V(.01,-.826,.588),V(.04,-.549,.534),
  V(.04,-.313,.361),V(.04,-.215,0)])
 const foot=color(0xe46886),knee=color(coral),spot=color(blush)
 rings(leg,40,64,t=>{
  const at=profile.getPoint(t),r=at.z
  return a=>{
   const dye=foot.clone().lerp(knee,MathUtils.smoothstep(t,.27,.82))
   const side=s*sin(a)
   for(const [h,u,size] of [[-.631,.627,.084],[-.775,.812,.047],[-.753,.45,.041]]){
    const d=Math.hypot(at.y-h,(side-u)*.71)
    dye.lerp(spot,(1-MathUtils.smoothstep(d,size*.7,size*1.17))*Math.max(0,-cos(a)))
   }
   return [V(x+at.x+r*cos(a),at.y,s*z+.846*r*sin(a)),dye]
  }
 })
 for(let j=-1;j<=1;j++){
  const outer=j*j,tx=x-.542+.058*outer,tz=s*(z+.179*j)
  oval(leg,[tx,-1.164,tz],[.244,.144,.151],0xe46682,0xff9899)
  scale(leg,[[tx-.143,-1.167,tz],[tx-.217,-1.197,tz],[tx-.326,-1.274,tz]],
   [0,1,0],.074,.073,peach,cream)
 }
 leg.userData.sole=V(x-.542,-1.308,s*z)
 return leg
}

// One membrane per span. Pull the trailing edge between the rays inward
// while keeping the leading edge arched and the wrist attached to the back.
function sail(parent,s){
 const wrist=V(-.3,1.48,1.9)
 const ribs=[
  [[-.24,2.48,3.48],[.19,2.99,4.99],[.98,3.02,6.23]],
  [[.47,1.95,3.67],[1.33,1.99,4.97],[2.13,1.83,5.63]],
  [[.82,1.51,3.16],[1.93,1.19,3.93],[2.91,.9,4.14]],
  [[.69,1.004,2.764],[1.79,.53,2.83],[2.49,.056,2.58]],
  [[.58,.693,1.86],[1.18,.113,1.42],[1.31,-.24,.55]],
  [[-.143,1.067,1.32],[-.18,.528,.733],[-.42,.047,.047]]
 ].map(row=>new CatmullRomCurve3([wrist,...row.map(p=>V(...p))]))
 const rows=28,cols=18
 for(let j=0;j<ribs.length-1;j++){
  const geo=new PlaneGeometry(1,1,cols,rows),p=geo.attributes.position,tint=[]
  for(let k=0;k<=rows;k++){
   const t=k/rows,a=ribs[j].getPoint(t),b=ribs[j+1].getPoint(t)
   for(let i=0;i<=cols;i++){
    const u=i/cols,arch=sin(PI*u),at=a.clone().lerp(b,u)
    at.lerp(wrist,arch*t**3*(j===4?.05:.137))
    at.y+=.196*arch*sin(t*PI)
    at.z+=.112*arch*sin(t*PI)
    p.setXYZ(k*(cols+1)+i,at.x,at.y,at.z*s)
    const dye=color(0xc64574).lerp(color(0xff9d9f),.19+.72*arch)
    dye.lerp(color(0xffd7bd),.65*arch*t+.13*sin(PI*t))
    dye.lerp(color(rose),.81*MathUtils.smoothstep(t,.91,1))
    tint.push(...dye)
   }
  }
  geo.computeVertexNormals()
  finish(parent,geo,tint)
 }
 for(const [j,rib] of ribs.entries()){
  rings(parent,28,12,t=>{
   const at=rib.getPoint(t),axis=rib.getTangent(t)
   const side=V(0,1,0).cross(axis).normalize(),up=axis.cross(side)
   const r=(j===0?.154:.065)*(1-.966*t)
   const dye=color(0xc84166).lerp(color(coral),t)
   return a=>{
    const p=at.clone().addScaledVector(side,r*cos(a)).addScaledVector(up,r*sin(a))
    p.z*=s
    return [p,dye]
   }
  })
 }
 scale(parent,[[-.48,-.09,0],[-.35,.65,1.01*s],[-.3,1.48,1.9*s],[-.225,2.07,2.73*s]],
  [-1,0,0],.215,.19,rose,coral)
}

// Build the tail straight, with a soft ridge and little plates along the
// spine. Skin both to the same bones so the tip can curl without gaps.
function tailMesh(){
 const skin=new Group()
 const length=tailStep*tail.length
 const root=color(rose),light=color(coral),tip=color(peach),base=color(0xffd1c3)
 const radius=t=>.584*(1-.75*t)*Math.sqrt(1-t**6)
 rings(skin,72,36,t=>{
  const r=radius(t)
  return a=>{
   const dye=root.clone().lerp(light,.45+.38*cos(a))
    .lerp(base,MathUtils.smoothstep(-cos(a),.46,.65))
    .lerp(tip,MathUtils.smoothstep(t,.751,1))
   const spot=Math.hypot(.32*cos(a)-.036,(t*10%1-.5)*.38)
   dye.lerp(tip,.61*(1-MathUtils.smoothstep(spot,.024,.053))*(1-t))
   return [V(t*length,r*cos(a),r*sin(a)),dye]
  }
 })
 for(let j=1;j<=7;j++){
  const x=j*tailStep,r=radius(x/length),h=.486-j*.044
  scale(skin,[[x-.143,r-.182,0],[x,r,0],[x+.236,r+h,0]],
   [0,0,1],.237-j*.016,.168-j*.012,rose,blush)
 }
 return skin
}

export function bindTail(geo,material){
 const vertices=geo.attributes.position,index=[],weights=[]
 for(let i=0;i<vertices.count;i++){
  const along=MathUtils.clamp(vertices.getX(i)/tailStep,0,tail.length-1)
  const bone=Math.min(Math.floor(along),tail.length-2)
  index.push(bone,bone+1,0,0)
  weights.push(1-(along-bone),along-bone,0,0)
 }
 geo.setAttribute('skinIndex',new Uint16BufferAttribute(index,4))
 geo.setAttribute('skinWeight',new Float32BufferAttribute(weights,4))
 const mesh=new SkinnedMesh(geo,material)
 const inverses=tail.map((_,i)=>new Matrix4().makeTranslation(-i*tailStep,0,0))
 mesh.bind(new Skeleton(tail,inverses),new Matrix4())
 mesh.boundingSphere=new Sphere(tail[0].position.clone(),tailStep*tail.length+.55)
 return mesh
}

export function sculptDragon(){
 for(const child of [...dragon.children]){
  if(!wings.includes(child)&&child!==tail[0])dragon.remove(child)
 }
 torso()
 crest()
 const frills=[],feet=[],arms=[]
 for(const [i,wing] of wings.entries()){
  const side=i?1:-1
  horn(side)
  frills.push(ear(side))
  feet.push(foot(side))
  arms.push(forearm(side))
  wing.clear()
  sail(wing,side)
 }
 return {frills,feet,arms,tailParts:tailMesh()}
}
