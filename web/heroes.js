// The heroine and Toto use the same object references as the game controller.
// Every mesh carries linear vertex colour so the renderer can batch by finish.
import * as T from 'three'
import {modelHand} from './hands.js'
import {hairFinish} from './hair.js'
import {group,pi,sin,cos,V} from '../world.js'
import {body,pack,head,legs,arms,scarf} from '../actors.js'
import {pup,muzzle,paws,wag} from '../friends.js'

const gold=0xffbd33, shine=0xffe985, brass=0xb76424, cream=0xffefca
const aqua=0x33d8c7, marine=0x18385a, cacao=0x43212a, onyx=0x170e24
const pearl=0xfffdf4, silk=0xe5e3fd, shadow=0x9184ba, plum=0x552243, purple=0x583197, violet=0x51477d, ink=0x282143
const skin=0xffe1c8, mulberry=0x782565, root=0x350f3d, orchid=0x973e90
const ellipse=new T.SphereGeometry(1,20,12), smooth=new T.SphereGeometry(1,40,28)
const gem=new T.OctahedronGeometry(1)
const base={vertexColors:true,side:T.DoubleSide}
const satin=new T.MeshPhysicalMaterial({...base,roughness:.51,sheen:.38,sheenColor:0xbca4fc,sheenRoughness:.58})
const velvet=new T.MeshPhysicalMaterial({...base,roughness:.71,sheen:.51,sheenColor:0xf9dcb1,sheenRoughness:.72})
const metal=new T.MeshStandardMaterial({...base,roughness:.264,metalness:.66})
const enamel=new T.MeshPhysicalMaterial({...base,roughness:.29,clearcoat:.34,clearcoatRoughness:.24})
const gloss=new T.MeshPhysicalMaterial({...base,roughness:.166,clearcoat:.69,clearcoatRoughness:.103})
const porcelain=new T.MeshStandardMaterial({...base,roughness:.655})
const sparkle=new T.MeshBasicMaterial({...base,toneMapped:false})
const metals=new Set([gold,shine,brass])
function mesh(parent,shape,c,x=0,y=0,z=0,finish){
 let geo=shape
 if(!geo.attributes.color){
  geo=shape.clone()
  const n=geo.attributes.normal,color=new T.Color(c)
  const paint=new T.BufferAttribute(new Float32Array(n.count*3),3)
  for(let j=0;j<n.count;j++){
   const k=.934+.105*n.getY(j)
   paint.setXYZ(j,color.r*k,color.g*k,color.b*(.98+.02*n.getY(j)))
  }
  geo.setAttribute('color',paint)
 }
 const surface=finish??(metals.has(c)?metal:c===aqua?gloss:satin)
 const out=new T.Mesh(geo,surface)
 out.position.set(x,y,z)
 out.castShadow=out.receiveShadow=surface!==sparkle
 parent.add(out)
 return out
}
function orb(p,c,x,y,z,w,h,d){
 const out=mesh(p,gem,c,x,y,z)
 out.scale.set(w,h,d)
 return out
}
function oval(p,c,x,y,z,w,h=w,d=w,detail=false){
 const shape=mesh(p,detail?smooth:ellipse,c,x,y,z)
 shape.scale.set(w,h,d)
 return shape
}
function painted(p,xyz,index,rgb){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(index)
 geo.computeVertexNormals()
 return mesh(p,geo,0xffffff)
}
// Each row specifies height, two radii, tint, and optional X/Z center.
function loft(p,rows,n=28,shape){
 const xyz=[],rgb=[],index=[]
 rows.forEach(([y,w,d,c,x=0,z=0],j)=>{
  for(let k=0;k<n;k++){
   const a=2*pi*k/n, col=new T.Color(c)
   const v=new V(x+w*sin(a),y,z+d*cos(a))
   if(shape)shape(v,a,j,col)
   xyz.push(...v);rgb.push(...col)
   if(j){
    const u=(j-1)*n+k,r=(j-1)*n+(k+1)%n
    index.push(u,r,u+n,r,r+n,u+n)
   }
  }
 })
 return painted(p,xyz,index,rgb)
}
// Tapered, smoothly shaded sweeps for piping, the silhouette of each lock,
// small strands of fur and fine embroidered motifs.
function sweep(p,path,r,c,segments=20,sides=10){
 const spline=new T.CatmullRomCurve3(path.map(v=>new V(...v)))
 const {normals,binormals}=spline.computeFrenetFrames(segments,false)
 const xyz=[],rgb=[],index=[]
 for(let j=0;j<=segments;j++){
  const t=j/segments,center=spline.getPointAt(t),width=typeof r==='function'?r(t):r
  for(let k=0;k<sides;k++){
   const a=2*pi*k/sides
   const pt=center.clone().addScaledVector(normals[j],cos(a)*width).addScaledVector(binormals[j],sin(a)*width)
   xyz.push(...pt)
   rgb.push(...(typeof c==='function'?c(t,a,pt,center):new T.Color(c)))
   if(j){
    const u=(j-1)*sides+k,v=(j-1)*sides+(k+1)%sides
    index.push(u,v,u+sides,v,v+sides,u+sides)
   }
  }
 }
 const m=painted(p,xyz,index,rgb)
 if(metals.has(c))m.material=metal
 return m
}
function badge(p,x,y,z,r,reversed=false){
 const g=group(p,x,y,z)
 if(reversed)g.rotation.y=pi
 g.scale.setScalar(r)
 oval(g,brass,0,0,0,1.04,1.04,.265)
 oval(g,marine,0,0,-.13,.872,.872,.202)
 mesh(g,new T.TorusGeometry(.866,.102,7,30),gold,0,0,-.241)
 for(let j=0;j<8;j++){
  const q=group(g);q.rotation.z=j*pi/4
  orb(q,j%2?gold:shine,0,.459,-.33,.14,j%2?.221:.5,.11,true)
 }
 oval(g,gold,0,0,-.365,.299,.299,.148)
 oval(g,aqua,0,0,-.423,.221,.221,.187)
}
function ears(drops){
 for(const s of [-1,1]){
  oval(head,0xee8861,s*.376,-.114,-.054,.072,.097,.06).rotation.z=-s*.44
  const stud=group(head,.394*s,-.16,-.082)
  drops.push(stud)
  mesh(stud,new T.TorusGeometry(.04,.008,8,28),gold,0,-.041,0)
  orb(stud,aqua,0,-.101,-.009,.026,.044,.031)
 }
}

function curls(ringlets){
 oval(head,root,0,.083,.084,.459,.431,.422,true).material=hairFinish
 const colors=[0x712464,0x552052,0x873578,0x5f205e,0x742d73]
 // Each lock is a flattened, tapered ribbon with a rounded underside. Carry
 // the grain around bends with the cross section so it follows the hair.
 function lock(points,r,tint,{parent=head,steps=40,flat=.62,crown=false,glint=.37,drape=false}={}){
  const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
  const frames=path.computeFrenetFrames(steps,false)
  const dark=new T.Color(0x260720),mid=new T.Color(tint),light=new T.Color(0xc864ad)
  mid.multiply(new T.Color(1.34,.51,.95))
  const sides=r>.11?42:r>.06?32:r>.035?24:12
  const xyz=[],rgb=[],index=[],uv=[]
  // Keep the wide axis in the plane of the bangs, then twist at the tip.
  const roll=Math.atan2(-frames.binormals[0].z,-frames.normals[0].z)
  for(let i=0;i<=steps;i++){
   const t=i/steps,p=path.getPointAt(t),axis=frames.tangents[i]
   const depth=crown?p.clone().sub(new V(0,.07,.085)):frames.normals[i].clone()
   if(!crown){
    const phase=roll+.57*t
    depth.multiplyScalar(cos(phase)).addScaledVector(frames.binormals[i],sin(phase))
   }
   const wide=new V().crossVectors(axis,depth).normalize()
   depth.crossVectors(wide,axis)
   const scale=drape ? .013+sin(pi*t**.95)**.55*(1.04-.14*t) : crown ? .14+1.02*sin(pi*t)**.58
                     : (.025+.99*Math.min(1,t*9))*(.90+.10*sin(pi*t*1.47))*(1-.996*t**3)
   for(let k=0;k<sides;k++){
    const a=2*pi*k/sides,grain=6*a+t*2.75+.74*sin(4*t+2*a)
    const ridge=cos(grain)+.46*cos(1.5*grain+.8)
    const radius=r*scale*(1+.021*ridge)
    const v=p.clone().addScaledVector(wide,radius*cos(a)).addScaledVector(depth,radius*flat*sin(a))
    xyz.push(...v)
    const exposed=crown ? .5+.5*sin(a) : .32+.68*Math.abs(sin(a))
    // Carry the fibres around bends without a seam on the underside.
    uv.push(.5+.32*cos(a+.21*t+.05*sin(5*t+a)),t)
    const value=Math.min(1,.27+.48*exposed+v.y*.17+ridge*.137)
    const band=Math.exp(-((t-glint+.04*sin(2*a))**2)/.014)
    const glow=exposed*(.048+.034*cos(grain)+band*(drape?.084:.16))
    rgb.push(...dark.clone().lerp(mid,value).lerp(light,glow))
    if(i){
     const u=(i-1)*sides+k,w=(i-1)*sides+(k+1)%sides
     index.push(u,w,u+sides,w,w+sides,u+sides)
    }
   }
  }
  const strand=painted(parent,xyz,index,rgb)
  strand.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  strand.material=hairFinish
 }
 const knot=new V(-.162,.531,.267)
 // Sweep the nape up and across to the clasp. The part is offset so the
 // lifted strands on the long side wrap farther around the crown.
 for(let i=0;i<16;i++){
  const a=-2.377+i*.317+.043*sin(i*3.65),points=[]
  for(let j=0;j<=16;j++){
   const t=j/16,h=-1.31+2.82*t
   const arc=sin(pi*t)
   const b=a+(.31-.19*a+.068*sin(i*2.7))*arc-.23*sin(2*pi*t)
   const p=new V(.452*sin(b)*cos(h),.431*sin(h),.421*cos(b)*cos(h))
   p.multiplyScalar(1+.046*sin(i*2.3)*arc)
   p.lerp(new V(-.162,.407,.232),t**3.3)
   p.setLength(.449-.038*(1-t)**10+.022*sin(i*2.3)*arc+.006*arc)
   points.push([...p.add(new V(0,.069,.083))])
  }
  lock(points,.107+.026*sin(4*i),colors[i%5],{steps:29,crown:true,glint:.598+.057*cos(i)})
 }
 // Carry the short side of the part over the crown and under the tie.
 lock([[-.074,.368,-.208],[-.207,.427,-.111],[-.257,.457,.018],[-.233,.46,.151],[-.153,.475,.263]],
  .101,0x712464,{steps:29,crown:true,glint:.58})
 lock([[-.108,.371,-.23],[-.137,.448,-.131],[-.166,.494,-.012],[-.193,.503,.127],[-.151,.486,.269]],
  .107,0x803071,{steps:29,crown:true,glint:.53})
 lock([[-.091,.367,-.235],[-.014,.464,-.133],[-.027,.521,.004],[-.096,.522,.147],[-.162,.485,.265]],
  .108,0x742967,{steps:29,crown:true,glint:.48})
 // Loose locks blend the part into the gathered crown at the temples.
 for(const s of [-1,1]){
  lock([[.068*s,.38,-.254],[.252*s,.399,-.146],[.371*s,.351,.024],[.314*s,.417,.187],[.121*s,.486,.251],[-.158,.485,.301]],
   .099,0x722a6a,{steps:25,crown:true,glint:.43})
  lock([[.297*s,.245,-.194],[.443*s,.238,-.068],[.417*s,.298,.107],[.342*s,.379,.217],[.058*s,.464,.262]],
   .084,0x6d245c,{steps:25,crown:true,glint:.496})
 }
 // The front sections share an off-centre part. Smaller ribbons curl back
 // into the temple, leaving the eyelids and brows clear when she squints.
 lock([[-.191,.358,-.119],[.086,.426,-.234],[.318,.365,-.237],[.454,.22,-.225],[.458,.143,-.133],[.423,.065,-.109]],.138,mulberry)
 lock([[-.099,.365,-.214],[.041,.376,-.329],[.18,.329,-.356],[.342,.255,-.351],[.432,.137,-.284],[.417,.067,-.174]],.098,orchid)
 lock([[-.105,.362,-.255],[.056,.33,-.401],[.222,.28,-.403],[.383,.181,-.336],[.429,.091,-.242]],.04,mulberry)
 lock([[.004,.379,-.131],[-.269,.348,-.231],[-.421,.236,-.217],[-.458,.106,-.151],[-.449,.056,-.019],[-.41,.129,.157]],.147,mulberry)
 lock([[-.046,.359,-.225],[-.174,.348,-.362],[-.312,.266,-.353],[-.434,.146,-.279],[-.481,.113,-.093],[-.414,.164,.05]],.111,0x863575)
 lock([[-.079,.347,-.351],[-.179,.316,-.424],[-.309,.208,-.389],[-.438,.108,-.308],[-.494,.104,-.165]],.045,orchid)
 lock([[-.123,.376,-.334],[-.047,.317,-.424],[.037,.184,-.432],[.035,.08,-.442],[.004,.022,-.444]],.039,mulberry)
 lock([[-.115,.371,-.187],[.071,.446,-.282],[.281,.512,-.27],[.385,.599,-.217],[.316,.676,-.195],[.073,.638,-.183]],.02,0x883571)
 lock([[.006,.364,-.277],[-.087,.4,-.304],[-.241,.403,-.311],[-.433,.303,-.251],[-.501,.17,-.172]],.037,0x83366f)
 for(const s of [-1,1]){
  const pivot=group(head,.395*s,.172,-.22)
  const parent=group(pivot,-pivot.position.x,-pivot.position.y,-pivot.position.z)
  ringlets.push(pivot)
  const path=[[.395,.205,-.217],[.419,.068,-.23],[.406,-.057,-.246],[.467,-.158,-.26],[.504,-.246,-.255],[.441,-.347,-.225],[.427,-.428,-.194],[.482,-.505,-.149],[.518,-.598,-.17],[.447,-.663,-.224],[.419,-.601,-.232]]
  lock(path.map(([x,y,z])=>[x*s,y+.016*s*sin(12*y),z]),.073,mulberry,{parent,steps:55,flat:.82})
  lock([[.421*s,.126,-.231],[.421*s,-.029,-.309],[.478*s,-.149,-.276],[.547*s,-.245,-.271],[.495*s,-.355,-.165],[.518*s,-.418,-.168],[.552*s,-.461,-.145]],.014,0x9a4683,{parent})
  lock([[.403*s,.172,-.264],[.38*s,-.053,-.307],[.445*s,-.158,-.309],[.5*s,-.263,-.302],[.411*s,-.388,-.243],[.463*s,-.512,-.196]],.028,orchid,{parent})
 }
 // Loose waves fan out from behind the temples, then curl back over
 // the shoulders. A separate nape pivot lets them trail head turns.
 const waves=group(head,0,.085,.27)
 const loose=group(waves,0,-.085,-.27)
 // Pair the lengths across the nape. Offset the bends a little on each
 // side so the curls end along one rounded line without looking mirrored.
 for(let j=0;j<11;j++){
  const side=Math.sign(j-5),rank=Math.abs(j-5),u=rank/5
  const angle=(j-5)*.28,sx=sin(angle),sz=cos(angle)
  const end=-.91+.196*u*u+.014*cos(rank*3.7),layer=[.071,.054,.068,.051,.07,.048][rank]
  const phase=-2.86+rank*.56+.19*side,swing=.082-.021*u
  const path=[]
  for(let k=0;k<=28;k++){
   const t=k/28,fall=t**1.35
   const y=.49+(end-.49)*t
   const wave=t*8.6+phase+.73*sin(5*t+phase)
   const curl=side*(.038*sin(t*5.6+phase*.23)+swing*sin(wave)*(.22+fall))
   const sweep=curl*(.44+.56*u)+.08*(1-u)*sin(t*8.5+phase+.55*side)
   const radius=.44+.052*t+layer+.029*cos(wave)*fall
   const fan=1-.72*(1-t)**(10-4*u*u)
   path.push([sx*radius*fan+sweep-.124*(1-t)**4-.02*sx*sin(2*pi*t),y,
    .088+sz*radius*fan+.065*sin(wave+.6)*fall])
  }
  const [x,y,z]=path.at(-1),tip=side?-.078*side:.045
  path.push([x+tip,y-.041,z-.047],[x+tip*1.42,y+.015,z-.104])
  lock(path,.151+.012*cos(rank*4),colors[j%5],
   {parent:loose,steps:78,flat:.68,glint:.28+.096*sin(phase*2),drape:true})
 }
 for(const side of [-1,1]){
  // A second curl underneath each cheek frames the front ringlets.
  lock([[.356,.258,-.076],[.447,.096,-.088],[.462,-.065,-.126],[.53,-.17,-.112],
   [.54,-.271,-.084],[.484,-.38,-.073],[.542,-.508,-.037],[.575,-.62,-.039],
   [.525,-.706,-.073],[.452,-.692,-.106],[.453,-.622,-.125]].map(([x,y,z])=>[side*x,y,z]),
   .102,orchid,{parent:loose,steps:54,flat:.93})
 }
 // Only the top section is tied up. Taper the short ponytail into a flick.
 head.add(scarf)
 scarf.position.copy(knot)
 scarf.scale.setScalar(1)
 const hair=group(scarf,-knot.x,-knot.y,-knot.z)
 const tail=new T.CatmullRomCurve3([knot,new V(-.254,.641,.393),new V(-.361,.621,.506),
  new V(-.462,.442,.554),new V(-.481,.272,.58),new V(-.449,.121,.613),
  new V(-.507,.034,.619),new V(-.583,.074,.582),new V(-.566,.145,.543)])
 for(let j=0;j<5;j++){
  const points=[]
  for(let i=0;i<=36;i++){
   const t=i/36,q=tail.getPoint(t),a=j*2*pi/5+t*3.2
   const span=.081*(1-t*t)*Math.min(1,t*6)
   q.x+=span*sin(a)
   q.z+=span*cos(a)
   q.y+=span*sin(a)*(1-t)**3
   points.push([...q])
  }
  lock(points,.071,colors[j],{parent:hair,steps:46,flat:.87,glint:.27+.03*sin(j)})
 }
 const tie=group(head,...knot)
 tie.scale.setScalar(.68)
 oval(tie,root,0,0,0,.19,.087,.19,true).material=hairFinish
 tie.quaternion.setFromUnitVectors(new V(0,1,0),new V(-.656,.267,.702).normalize())
 loft(tie,[[-.117,.175,.175,brass],[-.068,.204,.204,shine],[-.055,.198,.198,gold],[.036,.196,.196,gold],[.058,.211,.211,shine],[.069,.196,.196,brass]],48).material=metal
 for(let k=0;k<14;k++){
  const a=2*pi*k/14
  const bead=orb(tie,shine,.198*sin(a),-.009,.198*cos(a),.026,.039,.01)
  bead.rotation.y=a
 }
 return waves
}

// Gold braid along a split overskirt. Independent panels keep the embroidered
// edges crisp without a texture atlas, including the square inset pattern.
function overskirt(s){
 const n=47,m=28,xyz=[],index=[],rgb=[]
 function point(u,v,c){
  const edge=.146+.308*v
  const a=edge+(pi-edge)*u*(1+.72*(1-v)*(1-u))
  const wave=cos(7*a+.31*sin(3*a)*v),tuck=cos(14*a+.49*sin(3*a)*v)
  const fold=(.033*wave-.008*tuck)*v
  const w=.289+.37*v+.037*sin(v*pi),d=.239+.29*v+.033*sin(v*pi)
  const fall=.49+.039*cos(3*a)-.017*cos(a)+.012*wave+.057*(1-u)**12
  if(c)c.multiplyScalar(.892+.14*wave-.032*tuck)
  return [s*(w+fold)*sin(a),1.108-fall*v,-(d+fold)*cos(a)]
 }
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const trim=i<2||j>=25||(j>=22&&(i+5)%10<4)||(i<4&&(j+4)%10<4)
  const start=xyz.length/3
  for(let [x,y] of [[i,j],[i+1,j],[i,j+1],[i+1,j+1]]){
   const u=x/n,v=y/m
   const c=trim?new T.Color(0xe99726).lerp(new T.Color(0xffdf68),.4*v+.5*sin(v*3)):
    new T.Color(0x351630).lerp(new T.Color(0x823765),.22*v+.64*sin(v*3))
   xyz.push(...point(u,v,c))
   rgb.push(...c)
  }
  const q=start
  index.push(...(s===1?[q,q+1,q+2,q+1,q+3,q+2]:[q,q+2,q+1,q+1,q+2,q+3]))
 }
 const g=painted(body,xyz,index,rgb)
 // Match normals where a fold crosses a change of fabric colour.
 const normals=g.geometry.attributes.normal
 for(let x=0;x<=n;x++)for(let y=0;y<=m;y++){
  const vertices=[]
  for(const i of [x-1,x])for(const j of [y-1,y]){
   if(i>=0&&i<n&&j>=0&&j<m)vertices.push((m*i+j)*4+(x-i)+2*(y-j))
  }
  const average=new V()
  for(const i of vertices)average.add(new V().fromBufferAttribute(normals,i))
  average.normalize()
  for(const i of vertices)normals.setXYZ(i,...average)
 }
 sweep(body,Array.from({length:m+1},(_,i)=>point(0,i/m)),.008,shine,m,8)
 sweep(body,Array.from({length:n+1},(_,i)=>point(i/n,1)),.007,gold,n,8)
}
function gown(){
 // A gathered petticoat shows beneath the deeper, heavier folds of the skirt.
 const flutter=(v,a,j,c)=>{
  const f=Math.min(1,Math.max(0,(1.08-v.y)*1.54))
  const t=16*a+1.7*v.y+.45*sin(a*5)+.62*sin(3*a+v.y)
  const fold=.071*cos(t)-.016*cos(2*t)+.036*cos(8*a+.212)+.018*sin(3*a+v.y)
  v.x*=1+fold*f;v.z*=1+fold*f
  v.y+=f*(.027+.029*cos(8*a)+.028*sin(a+.9)+.017*cos(3*a+.44)+.01*cos(t))
  c.multiplyScalar(.828+.241*cos(t)-.053*cos(2*t))
 }
 loft(body,[[.269,.55,.436,ink],[.233,.629,.497,shadow],[.242,.656,.517,pearl],
  [.261,.663,.524,silk],[.285,.643,.503,shadow],[.315,.606,.478,ink]],144,(v,a,j,c)=>{
  flutter(v,a,j,c)
  v.y+=(j<4?.011:.004)*cos(32*a)
 })
 loft(body,[[.286,.659,.524,ink],[.294,.672,.536,violet],[.308,.672,.536,0x9a84ca],
  [.316,.67,.534,0x514780],[.328,.666,.53,0x443269],[.334,.665,.529,0xb8a4db],
  [.34,.66,.526,0x4f3f88],[.382,.641,.504,0x53418f],[.454,.619,.491,0x59499a],
  [.519,.587,.466,0x443a75],[.612,.532,.411,0x362958],[.7,.484,.369,0x30224a],
  [.796,.415,.333,0x453b7e],[.903,.36,.288,violet],[1.08,.249,.223,ink]],144,flutter)
 overskirt(-1);overskirt(1)

 // A fluted blouse, gathered at the sash and under a two-tiered collar.
 loft(body,[[1.034,.367,.308,shadow],[1.027,.38,.317,silk],[1.037,.376,.312,pearl],
  [1.063,.344,.28,silk],[1.096,.305,.251,silk],[1.115,.276,.235,pearl],[1.163,.269,.221,0xc5bfe1],
  [1.217,.28,.226,silk],[1.286,.297,.245,pearl],[1.401,.318,.242,pearl],
  [1.468,.304,.237,silk],[1.514,.231,.195,silk],[1.545,.129,.129,shadow]],96,(v,a,j,c)=>{
  const f=cos(a*16+.6*sin(6*a)),flounce=Math.min(1,Math.max(0,(5-j)/3))
  if(j<5){
   v.y+=flounce*(-.018*f+.007*cos(6*a))
   const fall=1.11-v.y
   const rim=.013*flounce+flounce*.012*f
   v.x=(.289+1.123*fall+rim)*sin(a)
   v.z=(.248+.89*fall+rim)*cos(a)
  }else{
   v.x*=1+.009*f;v.z*=1+.009*f
  }
  c.multiplyScalar(.944+.06*f+flounce*(.168*f-.122))
 })
 loft(body,[[1.103,.294,.249,brass],[1.116,.296,.249,shine],[1.126,.29,.245,plum],
  [1.154,.286,.242,plum],[1.167,.288,.244,gold],[1.176,.282,.238,brass]],52)
 loft(body,[[1.465,.131,.12,0xd79261],[1.802,.137,.124,skin]])
 loft(body,[[1.455,.292,.245,shadow],[1.468,.302,.252,pearl],[1.487,.276,.239,silk],
  [1.544,.198,.178,silk],[1.57,.166,.157,shadow],[1.587,.177,.168,silk],
  [1.615,.193,.183,pearl],[1.619,.166,.156,silk],[1.58,.124,.118,shadow]],112,(v,a,j,c)=>{
  const fold=cos(14*a),loose=j<=2||j===6||j===7
  const f=loose?.067:.023
  v.x*=1+f*fold;v.z*=1+f*fold
  v.y+=.019*cos(2*a)*(j<4?-1:1)+f*.147*fold
  c.multiplyScalar(.919+.139*fold)
 })

 // Ribbon narrows into the knot, opens out, then folds back underneath.
 // The same cut, in a smaller size, ties the sash at the back.
 function bow(back){
  const knot=back?group(body,0,1.143,.257):group(body,0,1.434,-.238)
  if(back){knot.rotation.y=pi;knot.scale.set(.84,.77,1)}
  for(const s of [-1,1]){
   function ribbon(n,m,point){
    const xyz=[],rgb=[],index=[]
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const [x,y,z,c]=point(i/n,2*j/m-1)
     xyz.push(s*x,y,z);rgb.push(...c)
     if(i&&j){
      const q=j*(n+1)+i
      index.push(q-n-2,q-1,q-n-1,q-n-1,q-1,q)
     }
    }
    painted(knot,xyz,index,rgb)
   }
   ribbon(36,24,(u,v)=>{
    const reach=sin(pi*u),rise=sin(2*pi*u)
    const gather=cos(2*pi*v+.33*rise)
    const x=.012+.256*reach*(1-.116*v*v)
    const y=.046*reach-.014*rise+v*(.025+.084*reach)
    const z=-.04+.038*reach-rise*(.064-.016*gather)-.023*(1-v*v)-.014*v**4
    const c=new T.Color(0x310c35).lerp(new T.Color(0x8c299d),.33+.26*rise-.25*gather+.13*v)
    return [x,y,z,c]
   })
   ribbon(16,16,(t,v)=>{
    const x=.03+.101*t+v*(.038+.034*t)
    const y=-.005-.249*t+.048*t**5*(1-Math.abs(v))
    const wave=cos(1.25*pi*v+.84*t)
    const z=-.04-.013*wave-(back?.107*t:-.016*sin(pi*t))
    const c=new T.Color(0x370f40).lerp(new T.Color(0x8a30a0),.51+.33*wave+.14*t)
    return [x,y,z,c]
   })
  }
  oval(knot,0x371951,0,0,-.035,.054,.062,.064)
  loft(knot,[[-.072,.032,.027,plum,0,-.066],[-.058,.053,.035,purple,0,-.071],
   [-.017,.059,.039,0x452478,0,-.069],[.027,.059,.041,0x6542a9,0,-.068],
   [.053,.053,.037,purple,0,-.066],[.069,.032,.029,plum,0,-.065]])
  if(!back)badge(knot,0,.001,-.113,.043)
 }
 bow(false);bow(true)
}
function gauntlet(arm,from,to){
 const a=new V(...from),d=new V(...to).sub(a)
 const cuff=group(arm,...a)
 cuff.quaternion.setFromUnitVectors(new V(0,1,0),d.clone().normalize())
 const h=d.length()+.024
 loft(cuff,[[0,.095,.095,shadow],[.009,.11,.11,plum],[.021,.111,.111,shine],[.032,.11,.11,0xd9bff0],[h*.58,.089,.089,0xd4b3e8],[h,.074,.074,shadow]],36)
}
// First-person receiving pose, using the same gloves and cuffs as the rig.
export function receivingHands(parent){
 return [-1,1].map(side=>{
  const hand=group(parent)
  modelHand(hand,side)
  gauntlet(hand,[side*.11,-.29,.34],[0,0,.07])
  const sleeve=group(hand,side*.11,-.29,.34)
  sleeve.rotation.z=side*.32
  sleeve.rotation.x=-.52
  loft(sleeve,[[-1.8,.23,.19,purple],[-.34,.15,.145,violet],[-.024,.13,.128,gold],[0,.13,.128,gold]],24)
  return hand
 })
}
function makeArm(arm,s){
 const elbow=group(arm,0,-.395,0)
 loft(arm,[[-.396,.089,.089,skin],[-.342,.095,.095,skin],[-.292,.097,.097,0xe89c78],
  [-.236,.099,.099,0xe89c78]]).material=porcelain
 oval(elbow,skin,0,0,0,.09).material=porcelain
 loft(elbow,[[-.163,.078,.078,0xf1ac81],[-.102,.09,.09,skin],[0,.089,.089,skin]]).material=porcelain
 gauntlet(elbow,[0,-.112,0],[0,-.329,0])
 const hand=modelHand(elbow,s)
 hand.position.y=-.38
 hand.name=s>0?'Right glove':'Left glove'
 return {elbow,hand}
}

function regalia(){
 // A gold-edged leather frog hangs from the front of the sash.
 for(const s of [-1,1]){
  const x=.157+.054*s
  const path=[[x,1.146,-.21+.032*s],[x+.046,1.072,-.295+.016*s],
   [.29+.064*s,.954,-.382],[.411+.046*s,.826,-.39]]
  sweep(body,path,.042,plum)
  sweep(body,path.map(([a,b,c])=>[a+.027*s,b,c-.026]),.009,gold)
  oval(body,shine,x+.006,1.135,-.25+.032*s,.024,.023,.013)
 }
 const sheath=group(body)
 sheath.name='Frostblade sheath'
 loft(sheath,[[.088,.134,.078,brass],[.095,.135,.079,shine],[.105,.133,.078,plum],
  [.179,.13,.076,plum],[.188,.131,.077,gold],[.196,.128,.074,brass]],36)
 // The lip folds back into a dark lining. Filigree on both faces stays
 // visible in the over-the-shoulder game camera and the portrait camera.
 loft(sheath,[[.047,.001,.001,onyx],[.042,.109,.054,onyx],[0,.11,.055,ink],
  [-.009,.117,.066,shine],[0,.138,.08,gold],[.026,.139,.081,shine],[.039,.131,.075,brass],
  [.082,.128,.071,gold],[.091,.127,.068,shine]],40).material=metal
 loft(sheath,[[.08,.124,.066,marine],[.143,.118,.063,0x37316d],[.26,.12,.063,0x463679],
  [.61,.12,.063,0x332b64],[.704,.103,.059,ink],[.789,.054,.039,marine]],40).material=enamel
 loft(sheath,[[.676,.115,.063,brass],[.689,.115,.064,shine],[.707,.111,.063,gold],
  [.72,.107,.062,brass],[.803,.063,.043,gold],[.857,.029,.026,shine],[.867,.001,.001,brass]],32).material=metal
 for(const s of [-1,1]){
  badge(sheath,0,.128,.062*s,.067,s>0)
  for(const edge of [-1,1]){
   sweep(sheath,[[edge*.05,.13,s*.057],[edge*.088,.22,s*.044],[edge*.085,.54,s*.046],[edge*.009,.699,s*.065]],.006,gold)
  }
  orb(sheath,aqua,0,.28,.064*s,.038,.081,.016)
  orb(sheath,shine,0,.41,.064*s,.016,.034,.009)
  orb(sheath,gold,0,.5,.064*s,.012,.023,.009)
 }
 const wand=group(body)
 wand.name='Frostblade'
 loft(wand,[[-.336,.038,.038,brass],[-.315,.051,.051,shine],[-.286,.046,.046,plum],[.125,.041,.041,ink],[.145,.058,.058,gold]]).material=metal
 const bar=group(wand,0,.155,0)
 bar.rotation.z=pi/2
 loft(bar,[[-.229,.006,.01,gold],[-.212,.027,.03,shine],[-.18,.022,.025,gold],[-.119,.018,.022,brass],[-.055,.022,.028,gold],[0,.046,.048,shine],[.055,.022,.028,gold],[.119,.018,.022,brass],[.18,.022,.025,gold],[.212,.027,.03,shine],[.229,.006,.01,gold]],20).material=metal
 for(const s of [-1,1])oval(wand,shine,.217*s,.155,0,.029)
 loft(wand,[[.143,.038,.031,0x8ea8dc],[.213,.083,.041,0xb2d7f9],[.72,.104,.047,0xe7faff],[.866,.0005,.0005,0xffffff]],4,(v,a,j,c)=>{
  c.multiplyScalar(.879+.116*cos(a))
 }).material=enamel
 for(const s of [-1,1]){
  sweep(wand,[[.082*s,.212,0],[.096*s,.576,0],[.104*s,.72,0],[0,.866,0]],t=>.006*(1-t**4)+.001,0xf7ffff,24).material=sparkle
  orb(wand,0x92dbfc,0,.326,s*.04,.022,.096,.013).material=gloss
 }
 badge(wand,0,.155,-.041,.047)
 badge(wand,0,.155,.041,.047,true)
 const crystals=group(wand)
 crystals.visible=false
 for(let i=0;i<9;i++){
  const a=i*2*pi/9
  const star=group(crystals,.145*cos(a),.098*sin(4*a),.135*sin(a))
  star.rotation.z=.43*cos(3*a)
  orb(star,0xabf5ff,0,0,0,.014,.054,.014).material=sparkle
  orb(star,0xffffff,0,0,0,.036,.009,.009).material=sparkle
 }
 return {sheath,wand,crystals}
}
function limbs(){
 const prop=regalia(),gloves=[]
 for(const [i,s] of [[0,-1],[1,1]]){
  const leg=legs[i],arm=arms[i]
  loft(leg,[[-.651,.089,.081,ink],[-.581,.096,.101,ink],[-.492,.094,.1,pearl],[-.281,.106,.12,silk],[-.16,.122,.131,shadow],[0,.134,.134,ink]])
  loft(leg,[[-.848,.103,.12,onyx,0,-.027],[-.752,.117,.127,0x361e38],[-.654,.111,.122,onyx],[-.618,.124,.132,plum],[-.59,.123,.121,onyx],[-.562,.137,.136,plum],[-.548,.138,.136,gold],[-.532,.119,.122,brass]])
  oval(leg,onyx,0,-.818,-.069,.126,.043,.214)
  oval(leg,0x49233c,0,-.778,-.082,.129,.074,.21,true)
  oval(leg,0x351c33,0,-.752,-.035,.12,.087,.132)
  sweep(leg,[[-.097,-.682,-.058],[0,-.713,-.155],[.097,-.682,-.058]],.014,plum)
  orb(leg,gold,0,-.695,-.155,.032,.041,.019)
  const sleeve=group(arm)
  sleeve.rotation.z=-.303*s
  loft(sleeve,[[-.301,.132,.147,shadow,.095*s],[-.287,.158,.148,silk,.092*s],[-.246,.11,.127,pearl,.083*s],[-.222,.127,.129,shadow,.083*s],[-.213,.123,.125,silk,.082*s],[-.178,.178,.173,pearl,.074*s],[-.126,.19,.189,silk,.068*s],[-.062,.206,.191,pearl,.054*s],[.024,.195,.178,pearl,.037*s],[.084,.162,.159,pearl,.021*s],[.124,.087,.103,silk],[.131,.0001,.0001,silk]],88,(v,a,j,c)=>{
   const f=.024*cos(10*a)*Math.max(0,1-j/7)
   if(j<=1)v.y+=f*.76
   v.x+=f*sin(a);v.z+=f*cos(a)
   c.multiplyScalar(.939+3.72*f)
  })
  gloves.push(makeArm(arm,s))
 }
 return {gloves,prop}
}
// Scatter locks over a sphere, then blend the overlapping rounds into
// one coat. Working in 3D keeps the curls continuous across the seam.
function plush(parent,center,size,color,count,depth,shape){
 const curls=[],rows=[],steps=Math.ceil(6.5*Math.sqrt(count)),blend=.86
 for(let i=0;i<count;i++){
  const y=1-2*(i+.5)/count,r=Math.sqrt(1-y*y)
  const a=i*pi*(3-Math.sqrt(5))+.53*center[0]+.62*center[2]
  curls.push(new V(r*cos(a),y,r*sin(a)))
 }
 for(let i=0;i<=steps;i++){
  const a=pi*(i/steps-.5),r=Math.max(.001,cos(a))
  rows.push([sin(a),r,r,color])
 }
 const sample=new V()
 const coat=loft(parent,rows,steps*2,(v,a,j,c)=>{
  const {x,y,z}=v
  // A gentle bend and varying spacing keep adjacent locks from lining up.
  sample.set(x+.074*sin(6*y+2*z),y+.061*sin(5*z-3*x),z+.075*cos(6*x+3*y)).normalize()
  let d=2
  for(const curl of curls){
   const q=(1-sample.dot(curl))*count*.36
   if(q>d+blend)continue
   const overlap=Math.max(0,blend-Math.abs(q-d))
   d=Math.min(q,d)-overlap*overlap/(4*blend)
  }
  const amount=shape?.(v,c)??1
  const wave=amount*(.33-d)
  v.multiplyScalar(1+depth*wave)
  v.set(v.x*size[0],v.y*size[1],v.z*size[2])
  c.multiplyScalar(1+.052*y+.125*wave)
 })
 coat.position.set(...center)
 coat.material=velvet
 return coat
}

function puppy(){
 const fur=0xefa45f,apricot=0xe7934b,pad=0xb95b38,coffee=0x53281b
 const honey=new T.Color(0xffce86),caramel=new T.Color(0xd37b40)
 const smooth=T.MathUtils.smoothstep
 const parts=[]
 function pivot(parent,...point){
  const joint=group(parent,...point)
  parts.push({parent,joint})
  return joint
 }
 // The toe pads sit just inside the sole when standing. In the sitting
 // pose the hind feet turn towards the viewer, revealing the pads.
 for(const paw of paws){
  plush(paw,[0,.036,.009],[.098,.155,.103],fur,14,.084)
  plush(paw,[0,-.061,-.024],[.114,.085,.128],fur,12,.085,v=>smooth(v.y,-.76,.03))
  oval(paw,pad,0,-.142,-.013,.05,.009,.036)
  for(let i=-1;i<=1;i++){
   const z=-.095+.019*i*i
   oval(paw,fur,i*.054,-.074,z,.052,.068,.062)
   oval(paw,pad,i*.048,-.14,z+.007,.018,.008,.022)
  }
 }
 plush(pup,[0,.375,.073],[.278,.276,.443],fur,32,.057,(v,c)=>{
  c.lerp(caramel,.38*smooth(v.y,-.2,.91))
  return .15+.85*smooth(-v.y,.1,.87)
 })
 const hips=[]
 for(const s of [-1,1]){
  const hip=pivot(pup)
  hips.push(hip)
  plush(hip,[0,0,0],[.137,.172,.2],fur,18,.036)
 }
 // A short upturned puff, with a narrow root to bend from as he wags.
 sweep(wag,[[0,0,0],[0,.032,.118],[0,.123,.176],[0,.212,.162]],.078,apricot)
 plush(wag,[0,.212,.16],[.122,.142,.132],fur,18,.156,(v,c)=>{c.lerp(honey,.63*smooth(v.y,-.5,.86))})
 // A plum collar, gold piping and a free-swinging eight-point star tag.
 // Anchor the front at the tag. Carry the band up and over the shoulders
 // so both gold edges clear the coat at the nape.
 const collar=pivot(pup,0,.315,-.49)
 // Fill the scruff between head and chest when the muzzle reaches forward.
 plush(collar,[0,.091,.354],[.276,.249,.341],fur,48,.091,(v,c)=>{
  c.lerp(honey,.68*smooth(-v.z,0,.89))
  return smooth(-v.y,.23,.72)
 })
 loft(collar,[
  [-.066,.265,.26,plum],[-.059,.284,.278,gold],[-.05,.29,.284,shine],
  [-.042,.289,.282,purple],[.042,.289,.282,0x7b4aad],
  [.05,.29,.284,shine],[.059,.284,.278,gold],[.066,.265,.26,plum]
 ],80,(v,a)=>{
  const back=cos(a),turn=T.MathUtils.smoothstep(back,-.73,.8)
  const edge=v.y*.84
  const rise=.5*(back+Math.sqrt(back*back+.072))
  v.y=.061+.23*v.z+.245*rise+edge*(1-turn)
  v.z=.354+.35*back-edge*turn
 })
 oval(pup,gold,0,.357,-.488,.024,.021,.029)
 const tag=pivot(pup,0,.345,-.502)
 mesh(tag,new T.TorusGeometry(.021,.007,8,22),gold,0,0,0)
 badge(tag,0,-.064,-.011,.068)

 // A wide, low cheek line and a narrower, domed crown. Use the same
 // profile to seat the little chocolate eyes and nose flush with the fur.
 const cheek=new T.Color(0xff8a68)
 const width=y=>.427*(1-.148*y)
 const depth=y=>.389*(1-.075*y)
 const faceZ=(x,y)=>{
  const h=(y-.067)/.374
  return -.046-depth(h)*Math.sqrt(1-h*h-(x/width(h))**2)
 }
 plush(muzzle,[0,.067,-.046],[1,.374,1],fur,83,.076,(v,c)=>{
  const {x,y,z}=v
  v.x*=width(y)
  v.z*=depth(y)
  const blush=Math.exp(-(((Math.abs(x)-.537)/.157)**2+((y+.516)/.095)**2))
  if(z<0){
   c.lerp(honey,.74*Math.exp(-((x/.39)**2+((y+.51)/.31)**2)))
   c.lerp(cheek,.49*blush)
  }
  // Keep a scalloped outline at the crown, fading to short fur at the nape.
  return smooth(z+.34*Math.max(0,y),-.65,-.17)*(1-.94*smooth(z,-.26,.34))
 })
 const eyes=[],ears=[]
 for(const s of [-1,1]){
  const ear=pivot(muzzle,.315*s,.147,-.093)
  ears.push(ear)
  plush(ear,[.149*s,-.18,0],[.167,.198,.168],apricot,24,.138,(v,c)=>{
   c.lerp(caramel,.65*smooth(-v.y,-.14,.87))
   v.x=v.x*(1-.14*v.y)-s*.296*v.y
   v.z+=.17*v.y
  })
  const eye=pivot(muzzle)
  eyes.push(eye)
  oval(eye,coffee,0,0,0,.039,.046,.013,true).material=porcelain
  oval(eye,0xffebcd,.009,.016,-.012,.0055).material=sparkle
 }
 const nose=faceZ(0,-.06)
 loft(muzzle,[[-.081,.002,.002,coffee,0,nose],[-.078,.012,.009,coffee,0,nose],
  [-.065,.024,.016,coffee,0,nose],[-.054,.027,.018,coffee,0,nose],
  [-.045,.023,.015,coffee,0,nose],[-.041,.014,.009,0x713820,0,nose],
  [-.04,.001,.001,0x713820,0,nose]],32).material=porcelain
 // Keep the smile on the coat while the jaw and tongue move underneath.
 const smile=[[-.066,-.098],[-.05,-.114],[-.027,-.116],[0,-.101],
  [.027,-.116],[.05,-.114],[.066,-.098]]
 sweep(muzzle,smile.map(([x,y])=>[x,y,faceZ(x,y)-.003]),t=>.001+.0065*sin(pi*t)**.35,coffee,32).material=porcelain
 const mouth=pivot(muzzle,0,-.109,faceZ(0,-.109)-.002)
 mouth.rotation.x=-.4
 oval(mouth,cacao,0,-.025,0,.055,.038,.009,true).material=porcelain
 const tongue=pivot(mouth,0,-.028,-.01)
 loft(tongue,[[-.072,.001,.001,0xed6278,0,-.016],[-.068,.017,.011,0xff8794,0,-.017],
  [-.056,.029,.014,0xff8291,0,-.017],[-.038,.034,.015,0xff7888,0,-.015],
  [-.018,.034,.013,0xf5566c,0,-.011],[.003,.028,.012,0xd74459],
  [.009,.016,.008,0xac2a4d],[.01,.001,.001,cacao]],28,(v,a)=>{
  v.z+=.003*Math.exp(-((v.x/.006)**2))*Math.max(0,-cos(a))
 }).material=enamel
 for(const o of [pup,...paws])o.traverse(m=>{if(m.isMesh&&m.material===satin)m.material=velvet})

 function animate({t,resting,sit,pant,woof,blink,excited,pace,look,tracking,sweep,inhale,stride}){
  const joy=Number(excited)
  const happy=Math.max(joy,pace,.7*look)*(1-tracking)
  mouth.visible=!resting&&happy+woof>.04
  mouth.scale.y=.07+happy*(.54+.39*pant)+.34*woof
  mouth.scale.x=1-.3*woof
  tongue.scale.y=.56+.44*pant
  tongue.rotation.set(.39+.11*pant,0,.09*sin(7*t)+.07*pace)
  // Follow the neck forward in the play bow without moving the tag.
  collar.scale.set(1-.036*tracking,1-.086*tracking,1-.32*tracking)
  tag.rotation.set(.11*sin(4*t)+.2*pace*sin(stride),0,.22*pace*sin(stride*.5)+.15*joy*sin(13*t))
  for(let i=0;i<2;i++){
   const s=i?1:-1,flutter=sin(stride+.25*s)
   // Let his gaze lift slightly as he bows, following the curve of the face.
   const x=.159*s+.008*look-.017*sweep,y=-.039+.009*look+.006*woof+.024*tracking
   const eye=eyes[i]
   eye.position.set(x,y,faceZ(x,y)-.002)
   eye.rotation.set(-.22+.07*tracking,-.35*s,0,'YXZ')
   eye.scale.set(1+.05*look,1-.927*blink,1-.54*blink)
   const perk=.123*look+.15*joy+.136*woof
   ears[i].rotation.set(-.06-.46*pace-.12*pace*flutter+.04*sin(t*3+s)+.64*tracking,-.08*s-.22*sweep,
    s*(perk+.125*pace*(1+flutter)+.038*sin(3*t+s)+.049*inhale+.14*tracking))
   hips[i].position.set(s*(.152+.06*sit),.304-.074*sit,.257-.13*sit)
   hips[i].scale.set(1+.19*sit,1,1+.19*sit)
  }
 }
 return {parts,animate,collar}
}

export const headScale=1.285
export function dressHeroes(){
 // Keep animation references stable and rebuild the visible parts under them.
 for(const joint of [body,pack,head,scarf,...legs,...arms,pup,muzzle,wag,...paws])joint.clear()
 body.add(head,...arms)
 pup.add(muzzle,wag)
 head.position.set(0,2.046,0)
 for(let i=0;i<2;i++){
  arms[i].position.set(i?.324:-.324,1.406,0)
  legs[i].position.set(i?.162:-.162,.86,0)
 }
 const ringlets=[],drops=[]
 ears(drops)
 const waves=curls(ringlets)
 gown()
 const gesture=limbs()
 const dog=puppy()
 // Preserve unit scale on the root joints for local animation and batching.
 for(const child of head.children){
  child.scale.multiplyScalar(headScale)
  child.position.multiplyScalar(headScale)
 }
 return {ringlets,waves,drops,dog,gesture}
}
