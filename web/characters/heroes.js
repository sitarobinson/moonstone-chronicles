// The heroine and Toto use the same object references as the game controller.
// Every mesh carries linear vertex colour so the renderer can batch by finish.
import {
 BufferAttribute,BufferGeometry,CatmullRomCurve3,Color,DoubleSide,Float32BufferAttribute,
 MathUtils,Mesh,MeshBasicMaterial,MeshPhysicalMaterial,MeshStandardMaterial,OctahedronGeometry,
 SphereGeometry,TorusGeometry
} from 'three'
import {pigment} from './character.js'
import {baseFur as fur,marking,blush as rosy,furFinish} from './coat.js'
import {modelHand} from './hands.js'
import {gearFinish} from './wardrobe.js'
import {hairFinish,hairLocks,sidePart} from './hair.js'
import {group,pi,sin,cos,V} from '../../world.js'
import {body,head,legs,arms,ponytail} from '../rigs/hero.js'
import {companionBody,muzzle,paws,wag} from '../rigs/companion.js'

const gold=0xffbd33, shine=0xffe985, brass=0xb76424, cream=0xffefca
const aqua=0x33d8c7, marine=0x18385a, cacao=0x43212a, onyx=0x170e24
const pearl=0xfffdf4, silk=0xe5e3fd, shadow=0x9184ba, plum=0x552243, purple=0x583197, violet=0x51477d, ink=0x282143
const mulberry=0x782565, orchid=0x973e90
const ellipse=new SphereGeometry(1,20,12), smooth=new SphereGeometry(1,40,28)
const gem=new OctahedronGeometry(1)
const base={vertexColors:true,side:DoubleSide}
const satin=new MeshPhysicalMaterial({...base,roughness:.51,sheen:.38,sheenColor:0xbca4fc,sheenRoughness:.58})
const velvet=new MeshPhysicalMaterial({...base,roughness:.71,sheen:.51,sheenColor:0xf9dcb1,sheenRoughness:.72})
const metal=new MeshStandardMaterial({...base,roughness:.264,metalness:.66})
const enamel=new MeshPhysicalMaterial({...base,roughness:.29,clearcoat:.34,clearcoatRoughness:.24})
const gloss=new MeshPhysicalMaterial({...base,roughness:.166,clearcoat:.69,clearcoatRoughness:.103})
const porcelain=new MeshStandardMaterial({...base,roughness:.655})
const sparkle=new MeshBasicMaterial({...base,toneMapped:false})
const metals=new Set([gold,shine,brass])
function mesh(parent,shape,c,x=0,y=0,z=0,finish){
 let geo=shape
 if(!geo.attributes.color){
  geo=shape.clone()
  const n=geo.attributes.normal,color=new Color(c)
  const paint=new BufferAttribute(new Float32Array(n.count*3),3)
  for(let j=0;j<n.count;j++){
   const k=.934+.105*n.getY(j)
   paint.setXYZ(j,color.r*k,color.g*k,color.b*(.98+.02*n.getY(j)))
  }
  geo.setAttribute('color',paint)
 }
 const surface=finish??(metals.has(c)?metal:c===aqua?gloss:satin)
 const out=new Mesh(geo,surface)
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
 const geo=new BufferGeometry()
 geo.setAttribute('position',new Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new Float32BufferAttribute(rgb,3))
 geo.setIndex(index)
 geo.computeVertexNormals()
 return mesh(p,geo,0xffffff)
}
// Each row specifies height, two radii, tint, and optional X/Z center.
function loft(p,rows,n=28,shape){
 const xyz=[],rgb=[],index=[]
 rows.forEach(([y,w,d,c,x=0,z=0],j)=>{
  for(let k=0;k<n;k++){
   const a=2*pi*k/n, col=new Color(c)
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
 const spline=new CatmullRomCurve3(path.map(v=>new V(...v)))
 const {normals,binormals}=spline.computeFrenetFrames(segments,false)
 const xyz=[],rgb=[],index=[]
 for(let j=0;j<=segments;j++){
  const t=j/segments,center=spline.getPointAt(t),width=typeof r==='function'?r(t):r
  for(let k=0;k<sides;k++){
   const a=2*pi*k/sides
   const pt=center.clone().addScaledVector(normals[j],cos(a)*width).addScaledVector(binormals[j],sin(a)*width)
   xyz.push(...pt)
   rgb.push(...(typeof c==='function'?c(t,a,pt,center):new Color(c)))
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
 mesh(g,new TorusGeometry(.866,.102,7,30),gold,0,0,-.241)
 for(let j=0;j<8;j++){
  const q=group(g);q.rotation.z=j*pi/4
  orb(q,j%2?gold:shine,0,.459,-.33,.14,j%2?.221:.5,.11,true)
 }
 oval(g,gold,0,0,-.365,.299,.299,.148)
 oval(g,aqua,0,0,-.423,.221,.221,.187)
}
function earrings(drops,design){
 for(const s of [-1,1]){
  const stud=group(head,.394*s,-.16,-.082)
  drops.push(stud)
  if(design.gender)continue
  mesh(stud,new TorusGeometry(.04,.008,8,28),gold,0,-.041,0)
  orb(stud,aqua,0,-.101,-.009,.026,.044,.031)
 }
}

function curls(ringlets,design){
 const {gender,style}=design
 const color=new Color(pigment(design,'hair'))
 const root=design.hair?color.clone().multiplyScalar(.36):0x350f3d
 if(gender)oval(head,root,0,.096,.069,.414,.405,.387,true).material=hairFinish
 else oval(head,root,0,.083,.084,.459,.431,.422,true).material=hairFinish
 const colors=[0x712464,0x552052,0x873578,0x5f205e,0x742d73]
 const lock=hairLocks(head,color,{mulberry:!design.hair})
 function sideLock(s){
  const pivot=group(head,.395*s,.172,-.22)
  ringlets.push(pivot)
  return group(pivot,-pivot.position.x,-pivot.position.y,-pivot.position.z)
 }
 const waves=group(head,0,.085,.27)
 const loose=group(waves,0,-.085,-.27)
 if(gender){
  const shaggy=style===2
  if(style===1){
   for(let j=-3;j<=3;j++){
    const x=j*.114,side=j>1?1:-1
    const tip=.094+.068*sin(j*3.9)
    lock([[.078,.413,-.111],[.09+x*.28,.436,-.24],[.077+x*.69,.332,-.386+.65*x*x],
     [x,.205+.06*cos(j),-.459+.91*x*x],[x+.089*side,tip,-.454+1.04*x*x]],
     .111,colors[(j+3)%5],{flat:.51})
   }
   for(const s of [-1,1]){
    lock([[0,.361,-.2],[.081*s,.518,-.081],[.184*s,.611,-.067],[s*.292,.591,-.048]],.062,orchid)
    lock([[.25*s,.364,.018],[.421*s,.353,.08],[.553*s,.384,.108]],.084,mulberry)
   }
  }else{
   sidePart(lock,{shaggy})
   // An off-center cowlick lifts above the crown, then flicks out.
   if(shaggy)lock([[.134,.324,-.214],[.091,.487,-.264],[.028,.594,-.231],[-.094,.666,-.168],[-.211,.661,-.124]],
    .083,mulberry,{highlight:true})
   lock([[.063,.418,-.177],[-.146,.533,-.109],[-.312,.469,-.058],[-.458,.381,-.048],[-.535,.429,-.037]],.107,0x823373)
   if(shaggy){
    lock([[.081,.423,-.047],[.222,.5,-.08],[.271,.598,-.131],[.208,.684,-.121]],.029,orchid)
    lock([[.099,.466,-.023],[.286,.494,-.088],[.438,.422,-.141],[.514,.363,-.135]],.077,0x712464)
    lock([[-.127,.352,-.201],[-.328,.345,-.253],[-.475,.282,-.174],[-.573,.3,-.13],[-.6,.35,-.107]],.079,orchid)
   }
  }
  for(const s of [-1,1]){
   lock([[.122*s,.332,-.163],[.27*s,.295,-.24],[.352*s,.199,-.266],[.419*s,.073,-.205]],.116,0x5f205e)
   lock([[.054*s,.375,-.046],[.28*s,.409,-.062],[.436*s,.239,-.135],[.466*s,.096,-.142],[.496*s,.021,-.095]],.119,0x6d245c)
   lock([[.125,.415,-.091],[.218*s,.504,.021],[.346*s,.424,.128],[.464*s,.303,.135],[.546*s,.304,.175]],.096,mulberry)
   lock([[.274*s,.301,-.114],[.432*s,.18,-.202],[.416*s,.045,-.222],[.353*s,-.066,-.226],[.314*s,-.165,-.193]],.085,mulberry,{parent:sideLock(s)})
   if(shaggy)lock([[.356*s,.252,-.083],[.435*s,.141,-.15],[.519*s,.087,-.126],[.569*s,.108,-.081],[.611*s,.158,-.038]],.095,0x712464)
   lock([[.271*s,.394,-.047],[.422*s,.291,.019],[.495*s,.138,.102],[.595*s,.166,.216]],.092,0x712464)
   lock([[.391*s,.264,-.072],[.473*s,.131,-.083],[.501*s,.018,-.017],[.567*s,-.045,.061]],.081,orchid)
   lock([[.412*s,.201,-.016],[.451*s,.061,-.044],[.438*s,-.049,.018],[.46*s,-.143,.097]],.075,0x712464)
   lock([[.378*s,.155,.1],[.447*s,.029,.176],[.463*s,-.109,.235],[.527*s,-.159,.271]],.071,mulberry)
  }
  // Stagger two short layers, with a few tips kicking out from the nape.
  for(let i=-5;i<=5;i++){
   const a=i*.303,d=sin(a),z=cos(a),flick=sin(i*2.3+.4)
   const length=.127+.136*z+.027*flick
   lock([[d*.21,.428,.206],[d*.415,.187,.074+z*.428],[d*.452,.016,.07+z*.422],
    [d*.41+.027*flick,-length*.7,.071+z*.414],[d*.413+.069*flick,-length,.058+z*.409]],
    .116,colors[(i+5)%5],{parent:loose,flat:.74})
   if(i>=-4&&i<4){
    const x=sin(a+.15),w=cos(a+.15)
    lock([[x*.349,.216,.078+w*.35],[x*.447,.02,.069+w*.414],
     [x*.407-.026,-length*.61,.07+w*.396],[x*.371+.049*flick,-length+.01,.064+w*.368]],
     .083,colors[(i+6)%5],{parent:loose,drape:true,flat:.74})
   }
   const sweep=a+.16+.077*flick,u=sin(sweep),v=cos(sweep)
   lock([[.085,.47,.038],[d*.281,.444,.081+z*.302],[d*.456,.249,.096+z*.456],
    [u*.471,.13+.073*flick,.085+v*.461],[u*.546,.003+.095*flick,.086+v*.534]],
    .124,colors[(i+7)%5],{parent:loose,drape:true,flat:.69})
  }
  return waves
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
  const parent=sideLock(s)
  if(style===1){
   // Longer face-framing pieces tuck in just below the shoulder seam.
   const along=path=>path.map(([x,y,z])=>[s*x,y,z])
   lock(along([[.34,.286,-.195],[.424,.084,-.24],[.412,-.095,-.244],[.464,-.282,-.249],
    [.46,-.421,-.248],[.385,-.544,-.226],[.302,-.567,-.221]]),.093,mulberry,{parent,drape:true,flat:.78})
   lock(along([[.373,.15,-.264],[.387,-.103,-.297],[.446,-.306,-.311],[.415,-.49,-.29],
    [.339,-.59,-.261]]),.033,orchid,{parent,flat:.67})
   continue
  }
  if(style===2){
   const fall=-.268
   lock([[.356*s,.232,-.221],[.425*s,.086,-.237],[.438*s,-.106,-.213],[.402*s,fall+.046,-.219],[.321*s,fall,-.248]],.094,mulberry,{parent})
   lock([[.394*s,.116,-.264],[.39*s,-.108,-.266],[.449*s,fall,-.225]],.032,orchid,{parent})
   continue
  }
  const path=[[.395,.205,-.217],[.419,.068,-.23],[.406,-.057,-.246],[.467,-.158,-.26],[.504,-.246,-.255],[.441,-.347,-.225],[.427,-.428,-.194],[.482,-.505,-.149],[.518,-.598,-.17],[.447,-.663,-.224],[.419,-.601,-.232]]
  lock(path.map(([x,y,z])=>[x*s,y+.016*s*sin(12*y),z]),.073,mulberry,{parent,steps:55,flat:.82})
  lock([[.421*s,.126,-.231],[.421*s,-.029,-.309],[.478*s,-.149,-.276],[.547*s,-.245,-.271],[.495*s,-.355,-.165],[.518*s,-.418,-.168],[.552*s,-.461,-.145]],.014,0x9a4683,{parent})
  lock([[.403*s,.172,-.264],[.38*s,-.053,-.307],[.445*s,-.158,-.309],[.5*s,-.263,-.302],[.411*s,-.388,-.243],[.463*s,-.512,-.196]],.028,orchid,{parent})
 }
 // Loose waves fan out from behind the temples, then curl back over
 // the shoulders. A separate nape pivot lets them trail head turns.
 if(style===1){
  // A gently graduated lob. Round each end toward the neck while
  // keeping the outside locks clear of the puff sleeves on head turns.
  for(let i=-8;i<=8;i++){
   const a=.236*i,d=sin(a),z=cos(a),u=Math.abs(i)/8
   const hem=-.542-.057*u**3+.013*cos(2.3*i)
   const curl=.024*cos(i*3.3),side=Math.sign(i)
   lock([[d*.12-.089,.451,.232],[d*.364,.36,.102+z*.363],[d*.479,.12,.083+z*.452],
    [d*.47+side*curl,-.126,.083+z*.452],[d*.51,-.36,.085+z*.469],
    [d*.493+side*curl,hem+.068,.085+z*.434],[d*.426,hem,.085+z*.358],
    [d*.361,hem+.037,.087+z*.335]],.12+.01*cos(i*1.7),colors[(i+8)%5],
    {parent:loose,drape:true,steps:52,flat:.78,glint:.31+.04*cos(i*2.6)})
  }
  return waves
 }
 if(style===2){
  for(let i=-6;i<=6;i++){
   const a=i*.275,d=sin(a),z=cos(a),length=.19-.102*d*d
   lock([[d*.107,.446,.232],[d*.372,.342,.103+z*.348],[d*.471,.118,.088+z*.434],
    [d*.469,-length*.49,.079+z*.43],[d*.458,-length,.063+z*.403]],
    .124,colors[(i+6)%5],{parent:loose,drape:true,flat:.77})
  }
  for(const s of [-1,1]){
   const bun=group(head,s*.409,.461,.087)
   bun.scale.setScalar(1.12)
   oval(bun,root,0,0,0,.178,.184,.181,true).material=hairFinish
   for(let j=0;j<9;j++){
    const path=[]
    for(let i=0;i<=14;i++){
     const a=(i/14-.5)*pi,b=j*2*pi/9+a*.86
     path.push([.169*cos(a)*sin(b),.183*sin(a),.169*cos(a)*cos(b)])
    }
    lock(path,.079,colors[j%5],{parent:bun,drape:true})
   }
   const band=mesh(bun,new TorusGeometry(.163,.019,10,48),gold,-s*.063,-.075,-.019)
   band.rotation.set(pi/2,0,-s*.57,'ZXY')
   badge(bun,-s*.04,-.085,-.155,.057)
  }
  return waves
 }else{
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
 }
 // Only the top section is tied up. Taper the short ponytail into a flick.
 ponytail.position.copy(knot)
 ponytail.scale.setScalar(1)
 const hair=group(ponytail,-knot.x,-knot.y,-knot.z)
 const tail=new CatmullRomCurve3([knot,new V(-.254,.641,.393),new V(-.361,.621,.506),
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
   const c=trim?new Color(0xe99726).lerp(new Color(0xffdf68),.4*v+.5*sin(v*3)):
    new Color(0x351630).lerp(new Color(0x823765),.22*v+.64*sin(v*3))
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
// Short jackets end at the waistband of the trousers. The two long coats
// open down the front so the knees and sword frog can move independently.
function jacket(cut,skin){
 // Fit the shirt, jacket and trim together without scaling the head or weapon.
 const coat=group(body)
 coat.scale.set(1.14,1,1.11)
 const sailor=cut===1,scout=cut===2,stars=cut===3,captain=cut===4
 const shirt=sailor||!cut?pearl:scout?0x61422e:ink
 const leather=0x6d3824
 loft(coat,[[1.388,.135,.12,skin],[1.76,.134,.127,skin]])
 loft(coat,[[.774,.284,.181,ink],[.835,.324,.206,ink],[.971,.321,.228,0x363344],
  [1.085,.27,.204,ink]],52)
 loft(coat,[[.91,.31,.228,shadow],[1.05,.31,.235,shirt],[1.18,.328,.24,shirt],
  [1.332,.362,.245,shirt],[1.435,.343,.239,shirt],[1.52,.245,.201,shirt],
  [1.555,.137,.132,silk]],64)
 // Sew both lapels and the coat tails from a continuous curved panel.
 const rows=22,cols=80,xyz=[],rgb=[],index=[]
 for(let i=0;i<=rows;i++){
  const t=i/rows
  const w=[.258,.388,.356,.319,.338],d=[.218,.259,.262,.247,.259]
  const p=Math.min(3,t*4|0),u=t*4-p
  const spread=stars?.109:captain?.082:scout?.034:.011
  const taper=p===0?1-(1-u)**2:u
  const width=MathUtils.lerp(w[p],w[p+1],taper)
  const depth=MathUtils.lerp(d[p],d[p+1],taper)
  for(let j=0;j<=cols;j++){
   const f=j/cols,edge=Math.min(j,cols-j)
   const back=sin(pi*f)
   const gap=(sailor?.81:captain?.04:scout?.069:.56)*(1-t)**2+.074+(stars?.94:captain?.73:.37)*t**6
   const angle=gap+(2*pi-2*gap)*f
   const fall=stars?.485:captain?.304:scout?.105:.037
   const y=1.521-.627*t-fall*t**5*(.39+.61*back)
   const fold=cos(angle*12)*t**4
   // Keep even the longest tails tucked in until they clear the belt.
   const flare=.012*fold+spread*t**5*MathUtils.smoothstep(.98-y,0,.15)
   xyz.push((width+flare)*sin(angle),y,-(depth+flare)*cos(angle))
   const trim=edge===0||i===rows||i===rows-2&&stars
   const color=trim?gold:edge===1&&sailor?pearl:stars||captain?ink:violet
   rgb.push(...new Color(color).multiplyScalar(.89+.1*cos(angle*4)+.12*fold))
   if(i&&j){
    const k=i*(cols+1)+j
    index.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)
   }
  }
 }
 painted(coat,xyz,index,rgb)
 loft(coat,[[.955,.347,.277,brass],[.966,.347,.278,shine],[.977,.347,.276,leather],
  [1.039,.335,.27,leather],[1.051,.335,.27,gold],[1.061,.319,.26,brass]],56)
 badge(coat,0,1.006,-.279,.065)
 if(scout){
  // Hood, cross-body satchel and clasp.
  oval(coat,violet,0,1.332,.268,.32,.261,.183,true)
  sweep(coat,[[-.229,1.482,-.167],[-.132,1.341,-.25],[.071,1.157,-.27],[.213,1.03,-.207]],.048,leather)
  const bag=group(coat,-.283,.923,-.176)
  bag.rotation.y=.831
  oval(bag,leather,0,0,0,.14,.131,.076)
  oval(bag,0xb36d38,0,.048,-.045,.147,.082,.06)
  oval(bag,shine,0,.014,-.106,.024)
  for(let j=0;j<3;j++){
   const fold=mesh(coat,new TorusGeometry(.257-j*.027,.067,14,48),j===0?ink:purple,0,1.4+j*.056,0)
   fold.rotation.set(pi/2,.21*cos(3*j),0)
  }
  badge(coat,-.137,1.388,-.282,.066)
 }else if(sailor){
  for(const s of [-1,1]){
   sweep(coat,[[.224*s,1.515,-.126],[.185*s,1.404,-.233],[.076*s,1.315,-.261],[0,1.27,-.27]],t=>.069-.033*t,violet)
   sweep(coat,[[.223*s,1.473,-.191],[.179*s,1.399,-.294],[.085*s,1.322,-.309],[0,1.272,-.307]],.009,pearl)
   oval(coat,0xb73829,.04*s,1.197,-.278,.034,.099,.017).rotation.z=.36*s
  }
  oval(coat,0xe45138,0,1.277,-.297,.059,.049,.048)
 }else{
  loft(coat,[[1.423,.24,.207,ink],[1.493,.236,.197,purple],[1.539,.184,.176,gold],[1.566,.176,.164,shine]],56)
  for(const s of [-1,1]){
   if(captain){
    for(let j=0;j<3;j++){
     const y=1.368-j*.104
     sweep(coat,[[s*.17,y,-.24],[.085*s,y-.027,-.269],[0,y-.028,-.27]],.012,gold)
     oval(coat,shine,.17*s,y,-.244,.024)
    }
   }else if(stars){
    for(let j=0;j<4;j++){
     const y=1.39-.086*j
     orb(coat,j%2?pearl:shine,s*(.152-.021*j),y,-.241,.021,.039,.013)
    }
   }else{
    sweep(coat,[[.201*s,1.501,-.156],[.141*s,1.435,-.233],[.073*s,1.319,-.265]],t=>.043-.036*t,cream)
    for(let j=0;j<3;j++)oval(coat,shine,.084*s,1.276-.072*j,-.255,.017)
   }
  }
  badge(coat,0,1.429,-.269,stars?.077:.053)
 }
}

// The embroidered skirts share the cloth motion of the Sunvale dress.
function costume(cut,skin){
 const floral=cut===1,ranger=cut===2,moon=cut===3,guard=cut===4
 const hem=moon?.202:floral?.47:guard?.374:.524
 const width=moon?.724:floral?.591:guard?.623:.555
 const base=guard?ink:floral?silk:violet
 loft(body,[[1.37,.126,.12,skin],[1.76,.136,.131,skin]])
 // Gold-lined tunic with a pinched waist and soft gathered folds.
 const folds=(v,a,j,c)=>{
  const k=Math.max(0,(1.09-v.y)/(1.09-hem))
  const f=cos((guard?20:16)*a+.4*v.y)
  v.x*=1+.032*k*f;v.z*=1+.032*k*f
  v.y+=k*(floral?.042*cos(8*a):moon?.038*cos(6*a):guard?.027*cos(2*a):.075*sin(a))
  c.multiplyScalar(.93+.14*f*k)
 }
 loft(body,[[hem,width-.032,width*.77,ink],[hem+.006,width,width*.82,gold],
  [hem+.031,width+.006,width*.826,shine],[hem+.037,width,width*.82,purple],
  [hem+.082,width-.012,width*.79,violet],[hem+.093,width-.016,width*.788,floral?pearl:gold],
  [hem+.107,width-.022,width*.778,violet],[(hem+1.12)/2,width*.59+.122,width*.47+.106,base],
  [1.057,.285,.252,ink],[1.18,.269,.232,base],[1.344,.296,.245,base],
  [1.435,.315,.249,base],[1.51,.272,.224,base],[1.553,.126,.13,ink]],128,folds)
 if(floral||moon){
  const count=floral?10:6
  // Scalloped overskirt with pearls at the tips.
  const edge=moon?.53:.7
  const r=moon?.632:.545
  loft(body,[[edge,r,r*.822,floral?pearl:gold],[edge+.029,r+.003,r*.824,floral?silk:shine],
   [edge+.035,r,r*.82,violet],[edge+.1,r-.023,r*.785,purple],[1.085,.307,.269,plum]],count*18,
   (v,a,j,c)=>{
    const t=(1.085-v.y)/(1.085-edge)
    v.y+=.054*t*(1-cos(a*count))
    c.multiplyScalar(.85+.17*cos(a*count))
   })
  for(let i=0;i<count;i++){
   const a=i*2*pi/count
   const p=group(body,(r-.004)*sin(a),edge+.05,(r-.004)*.823*cos(a))
   p.rotation.y=a
   orb(p,shine,0,0,.004,.027,.045,.014)
   oval(p,pearl,0,-.041,.006,.013)
  }
 }
 const belt=ranger?0x733826:plum
 loft(body,[[1.007,.308,.272,brass],[1.018,.313,.276,gold],[1.034,.31,.274,belt],
  [1.107,.296,.256,belt],[1.122,.298,.26,shine],[1.133,.29,.248,brass]],56)
 badge(body,0,1.073,moon?-.298:-.274,.072)
 for(const s of [-1,1]){
  if(ranger){
   const pouch=group(body,.25*s,.99,-.181)
   pouch.rotation.y=-s*.71
   oval(pouch,0x76341e,0,0,0,.104,.114,.065)
   oval(pouch,0xa3532c,0,.04,-.027,.111,.068,.053)
   oval(pouch,shine,0,.015,-.085,.018)
  }else{
   const trim=moon
    ?[[s*.16,1.449,-.174],[s*.118,1.395,-.221],[s*.085,1.32,-.238],[s*.046,1.118,-.242]]
    :[[s*.201,1.502,-.143],[s*.129,1.426,-.226],[s*.087,1.346,-.24],[s*.046,1.15,-.232]]
   sweep(body,trim,t=>.029-.024*t,guard?shine:cream)
   if(guard||cut===0)for(let i=0;i<3;i++)oval(body,gold,s*.119,1.352-.078*i,-.224,.021)
  }
 }
 if(guard||moon||ranger){
  // Flared cape tucked behind both shoulders.
  const drop=moon?.32:guard?.51:.856
  loft(body,[[drop,.541,.063,gold,0,.461],[drop+.035,.544,.065,shine,0,.46],
   [drop+.043,.542,.066,purple,0,.455],[1.061,.396,.11,ink,0,.346],
   [1.386,.398,.108,purple,0,.24],moon?[1.51,.202,.064,violet,0,.114]:[1.51,.254,.094,violet,0,.168]],80,
   (v,a,j,c)=>{
    v.z+=.021*cos(9*a)
    if(j<3)v.y+=.082*sin(a)**2
    c.multiplyScalar(.85+.21*cos(9*a))
   })
 }
 if(moon){
  // The two folds share a centerline. Dip toward the brooch at the
  // front and flare over the top of the cape at the back.
  loft(body,[[1.443,.288,.234,shadow],[1.449,.321,.274,shadow],
   [1.462,.332,.296,silk],[1.479,.333,.303,silk],[1.494,.323,.294,silk],
   [1.505,.3,.27,shadow],[1.508,.293,.267,0xddd9f1],[1.518,.294,.276,pearl],
   [1.535,.279,.268,pearl],[1.548,.244,.239,pearl],[1.563,.198,.19,silk],
   [1.569,.151,.148,pearl],[1.548,.123,.119,silk]],96,(v,a)=>{
    const front=Math.max(0,-cos(a)),back=Math.max(0,cos(a))
    const edge=1-MathUtils.smoothstep(v.y,1.51,1.556)
    v.y-=edge*.075*front**2
    v.z+=edge*.057*back**2
   })
 }else if(ranger){
  for(let i=0;i<3;i++){
   const wrap=mesh(body,new TorusGeometry(.237-i*.018,.069,14,54),0x8d4224,0,1.433+i*.046,0)
   wrap.rotation.set(pi/2,.16*cos(i*3),0)
  }
 }else{
  loft(body,[[1.436,.262,.227,brass],[1.45,.302,.256,gold],[1.467,.296,.252,purple],
   [1.552,.183,.164,base],[1.577,.191,.171,shine],[1.582,.125,.122,gold]],56)
 }
 if(floral)for(let j=0;j<6;j++){
  const a=j*pi/3
  oval(body,pearl,.079*sin(a),1.429+.079*cos(a),-.264,.039,.062,.029).rotation.z=-a
 }
 badge(body,0,1.426,ranger||moon?-.303:-.274,.061)
}
function gown(skin){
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
    const c=new Color(0x310c35).lerp(new Color(0x8c299d),.33+.26*rise-.25*gather+.13*v)
    return [x,y,z,c]
   })
   ribbon(16,16,(t,v)=>{
    const x=.03+.101*t+v*(.038+.034*t)
    const y=-.005-.249*t+.048*t**5*(1-Math.abs(v))
    const wave=cos(1.25*pi*v+.84*t)
    const z=-.04-.013*wave-(back?.107*t:-.016*sin(pi*t))
    const c=new Color(0x370f40).lerp(new Color(0x8a30a0),.51+.33*wave+.14*t)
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
const gloveTones=[0xfff1da,0x603626,0x393344]
function gauntlet(arm,from,to,style){
 const a=new V(...from),d=new V(...to).sub(a)
 const cuff=group(arm,...a)
 cuff.quaternion.setFromUnitVectors(new V(0,1,0),d.clone().normalize())
 const h=d.length()+.024
 const leather=0x663a25
 // In both views the cuff runs from just below the elbow to the wrist.
 function band(t,w,height,color,finish){
  const y=h*t
  const rim=loft(cuff,[[y-height/2,w-.009,w-.009,color],[y-height*.38,w,w,color],
   [y+height*.38,w,w,color],[y+height/2,w-.009,w-.009,color]],40)
  rim.material=finish
 }
 if(style===0){
  // Gathered ivory flounce, edged with gold and cinched with a dyed ribbon.
  loft(cuff,[[0,.094,.094,cream],[.01,.122,.122,gold],[.02,.123,.123,shine],
   [.03,.121,.121,pearl],[.08,.103,.103,silk],[.109,.092,.092,cream],
   [h*.82,.082,.082,pearl],[h,.074,.074,cream]],80,(v,a,j,c)=>{
    const wave=cos(a*10),k=Math.max(0,1-j/6)
    v.x*=1+.076*wave*k;v.z*=1+.076*wave*k
    v.y+=.014*wave*k
    c.multiplyScalar(.92+.13*wave*k)
   })
  band(.45,.103,.051,0xffffff,gearFinish)
  band(.55,.102,.012,gold,metal)
  for(let i=0;i<6;i++){
   const a=i*pi/3
   oval(cuff,shine,.104*sin(a),.108,.104*cos(a),.012)
  }
 }else if(style===1){
  loft(cuff,[[0,.091,.091,leather],[.028,.112,.112,0x8e5034],[h*.66,.093,.093,leather],
   [h,.074,.074,0x512819]],36)
  for(const [t,w] of [[.21,.115],[.73,.097]]){
   band(t,w,.043,0xfafafa,gearFinish)
   band(t+.094,w,.009,gold,metal)
   for(let i=0;i<4;i++)oval(cuff,gold,w*sin(i*pi/2),t*h,w*cos(i*pi/2),.013)
  }
 }else{
  // Three overlapping plates with a pointed gold rim on each lamella.
  loft(cuff,[[0,.094,.094,onyx],[h,.075,.075,0x393344]])
  for(let i=0;i<3;i++){
   const y=i*.069,w=.122-.011*i
   loft(cuff,[[y,w-.02,w-.02,0x969696],[y+.02,w,w,0xffffff],
    [y+.09,w-.009,w-.009,0xb6b6b6]],48,(v,a)=>{
    v.y+=.015*cos(4*a)
   }).material=gearFinish
   loft(cuff,[[y+.008,w-.008,w-.008,brass],[y+.02,w+.003,w+.003,shine],
    [y+.034,w+.002,w+.002,gold]],48,(v,a)=>{v.y+=.015*cos(4*a)}).material=metal
  }
 }
}
// First-person receiving pose, using the same gloves and cuffs as the rig.
export function receivingHands(parent,style){
 return [-1,1].map(side=>{
  const hand=group(parent)
  modelHand(hand,side,gloveTones[style])
  gauntlet(hand,[side*.11,-.29,.34],[0,0,.07],style)
  const sleeve=group(hand,side*.11,-.29,.34)
  sleeve.rotation.z=side*.32
  sleeve.rotation.x=-.52
  loft(sleeve,[[-1.8,.23,.19,0x999999],[-.34,.15,.145,0xcacaca],[0,.13,.128,0xffffff]],24).material=gearFinish
  loft(sleeve,[[-.024,.134,.132,gold],[0,.134,.132,shine]],24).material=metal
  return hand
 })
}
function makeArm(arm,s,skin,style,male){
 const shade=new Color(skin).multiply(new Color(0xe8b698))
 // Scale only the geometry. The elbow and wrist pivots also define the
 // reach used by the two-handed sword and journal poses.
 const length=male?1.08:1
 const elbow=group(arm,0,-.395*length,0)
 const upper=male?group(arm):arm,lower=male?group(elbow):elbow
 if(male){
  upper.scale.set(1.22,length,1.22)
  lower.scale.set(1.18,length,1.18)
 }
 loft(upper,[[-.396,.089,.089,skin],[-.342,.095,.095,skin],[-.292,.097,.097,shade],
  [-.236,.099,.099,shade]]).material=porcelain
 oval(lower,skin,0,0,0,.09).material=porcelain
 loft(lower,[[-.163,.078,.078,shade],[-.102,.09,.09,skin],[0,.089,.089,skin]]).material=porcelain
 gauntlet(lower,[0,-.112,0],[0,-.329,0],style)
 const hand=modelHand(elbow,s,gloveTones[style])
 hand.position.y=-.38*length
 if(male)hand.scale.setScalar(1.07)
 hand.name=s>0?'Right glove':'Left glove'
 return {elbow,hand}
}

function regalia(){
 const belt=group(body)
 // A gold-edged leather frog hangs from the front of the sash.
 for(const s of [-1,1]){
  const x=.157+.054*s
  const path=[[x,1.146,-.21+.032*s],[x+.046,1.072,-.295+.016*s],
   [.29+.064*s,.954,-.382],[.411+.046*s,.826,-.39]]
  sweep(belt,path,.042,0xa5a5a5).material=gearFinish
  sweep(belt,path.map(([a,b,c])=>[a+.027*s,b,c-.026]),.009,gold)
  oval(belt,shine,x+.006,1.135,-.25+.032*s,.024,.023,.013)
 }
 const {sheath,wand}=frostblade(body)
 const crystals=group(wand)
 crystals.visible=false
 for(let i=0;i<9;i++){
  const a=i*2*pi/9
  const star=group(crystals,.145*cos(a),.098*sin(4*a),.135*sin(a))
  star.rotation.z=.43*cos(3*a)
  orb(star,0xabf5ff,0,0,0,.014,.054,.014).material=sparkle
  orb(star,0xffffff,0,0,0,.036,.009,.009).material=sparkle
 }
 return {belt,sheath,wand,crystals}
}

// The cottage displays the same blade and dyed scabbard as the traveler wears.
export function frostblade(parent){
 const sheath=group(parent)
 sheath.name='Frostblade sheath'
 loft(sheath,[[.088,.134,.078,brass],[.095,.135,.079,shine],[.105,.133,.078,gold]],36).material=metal
 loft(sheath,[[.105,.133,.078,0xdadada],[.179,.13,.076,0xbcbcbc]],36).material=gearFinish
 loft(sheath,[[.179,.13,.076,brass],[.188,.131,.077,gold],[.196,.128,.074,brass]],36).material=metal
 // The lip folds back into a dark lining. Filigree on both faces stays
 // visible in the over-the-shoulder game camera and the portrait camera.
 loft(sheath,[[.047,.001,.001,onyx],[.042,.109,.054,onyx],[0,.11,.055,ink],
  [-.009,.117,.066,shine],[0,.138,.08,gold],[.026,.139,.081,shine],[.039,.131,.075,brass],
  [.082,.128,.071,gold],[.091,.127,.068,shine]],40).material=metal
 loft(sheath,[[.08,.124,.066,0x777777],[.143,.118,.063,0xbababa],[.26,.12,.063,0xf7f7f7],
  [.61,.12,.063,0xd4d4d4],[.704,.103,.059,0x888888],[.789,.054,.039,0x696969]],40).material=gearFinish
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
 const wand=group(parent)
 wand.name='Frostblade'
 loft(wand,[[-.336,.038,.038,brass],[-.315,.051,.051,shine],[-.286,.046,.046,gold]]).material=metal
 loft(wand,[[-.286,.046,.046,0xefefef],[.125,.041,.041,0x999999]],32).material=gearFinish
 loft(wand,[[.125,.041,.041,brass],[.145,.058,.058,gold]]).material=metal
 for(let i=0;i<6;i++){
  const y=-.247+i*.059
  loft(wand,[[y,.047,.047,0x959595],[y+.014,.047,.047,0xd5d5d5]],28,
   (v,a)=>{v.y+=.018*sin(a)}).material=gearFinish
 }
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
 return {sheath,wand}
}
function limbs(design,skin){
 const prop=regalia(),gloves=[],male=!!design.gender
 for(const [i,s] of [[0,-1],[1,1]]){
  const arm=arms[i],leg=male?group(legs[i]):legs[i]
  if(male)leg.scale.x=1.19
  if(male||design.cut===2){
   loft(leg,[[-.618,.098,.115,onyx],[-.519,.122,.13,ink],[-.455,.134,.147,0x403655],
    [-.277,.136,.154,ink],[-.127,.153,.166,0x3e3253],[.064,.16,.175,ink]],48)
  }else loft(leg,[[-.651,.089,.081,ink],[-.581,.096,.101,ink],[-.492,.094,.1,pearl],[-.281,.106,.12,silk],[-.16,.122,.131,shadow],[0,.134,.134,ink]])
  loft(leg,[[-.848,.103,.12,0x686868,0,-.027],[-.752,.117,.127,0xbbbbbb],
   [-.654,.111,.122,0x909090],[-.618,.124,.132,0xdddddd],[-.59,.123,.121,0x969696],
   [-.562,.137,.136,0xf1f1f1]],40).material=gearFinish
  loft(leg,[[-.562,.137,.136,brass],[-.548,.138,.136,gold],[-.532,.119,.122,shine]],40).material=metal
  oval(leg,0x291d21,0,-.818,-.069,.126,.043,.214)
  oval(leg,0xdedede,0,-.778,-.082,.129,.074,.21,true).material=gearFinish
  oval(leg,0xbebebe,0,-.752,-.035,.12,.087,.132).material=gearFinish
  sweep(leg,[[-.097,-.682,-.058],[0,-.713,-.155],[.097,-.682,-.058]],.011,gold)
  orb(leg,gold,0,-.695,-.155,.032,.041,.019)
  const sleeve=group(arm)
  if(!male)sleeve.rotation.z=-.303*s
  if(male){
   // Sweep the top of the sleeve inward under the sloped jacket shoulder.
   const dark=design.cut>=2,captain=design.cut===4
   loft(sleeve,[[-.338,.119,.122,brass],[-.328,.138,.14,gold],[-.31,.139,.142,shine],
    [-.304,.138,.142,dark?ink:silk],[-.178,.151,.161,dark?violet:pearl],
    [-.169,.156,.165,brass],[-.15,.16,.17,gold],[-.138,.16,.17,dark?ink:cream],
    [-.067,.163,.175,dark?violet:pearl,-.006*s],[-.012,.151,.163,dark?violet:pearl,-.016*s],
    [.033,.122,.132,captain?gold:dark?violet:pearl,-.043*s],
    [.077,.07,.086,captain?brass:dark?ink:silk,-.067*s],[.094,.001,.001,shadow,-.092*s]],56)
  }else if(design.cut===2||design.cut===4){
   const guard=design.cut===4
   loft(sleeve,[[-.316,.098,.101,brass,.093*s],[-.301,.111,.112,gold,.093*s],
    [-.28,.117,.123,guard?ink:cream,.091*s],[-.169,.147,.143,guard?violet:silk,.07*s],
    [-.147,.163,.167,gold,.061*s],[-.119,.177,.181,shine,.054*s],
    [-.102,.174,.181,guard?ink:pearl,.05*s],[.006,.178,.176,guard?ink:silk,.029*s],
    [.074,.143,.151,guard?gold:pearl],[.121,.065,.074,guard?brass:pearl],[.123,.001,.001,shadow]],64)
  }else loft(sleeve,[[-.301,.132,.147,shadow,.095*s],[-.287,.158,.148,silk,.092*s],[-.246,.11,.127,pearl,.083*s],[-.222,.127,.129,shadow,.083*s],[-.213,.123,.125,silk,.082*s],[-.178,.178,.173,pearl,.074*s],[-.126,.19,.189,silk,.068*s],[-.062,.206,.191,pearl,.054*s],[.024,.195,.178,pearl,.037*s],[.084,.162,.159,pearl,.021*s],[.124,.087,.103,silk],[.131,.0001,.0001,silk]],88,(v,a,j,c)=>{
   const f=.024*cos(10*a)*Math.max(0,1-j/7)
   if(j<=1)v.y+=f*.76
   v.x+=f*sin(a);v.z+=f*cos(a)
   c.multiplyScalar(.939+3.72*f)
  })
  gloves.push(makeArm(arm,s,skin,design.glove,male))
 }
 return {gloves,prop,male}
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
 coat.material=furFinish
 return coat
}

function companion(cat){
 const pad=cat?0xf59a98:0xb95b38,coffee=cat?0xac504b:0x53281b
 const smooth=MathUtils.smoothstep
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
   oval(paw,fur,i*.054,-.074,z,.052,.068,.062).material=furFinish
   oval(paw,pad,i*.048,-.14,z+.007,.018,.008,.022)
  }
 }
 plush(companionBody,[0,.375,.073],[.278,.276,.443],fur,32,.057,(v,c)=>{
  if(cat){
   c.lerp(marking,smooth(v.y+.51*v.z+.18*sin(v.x*5),.21,.38))
   return 0
  }
  c.multiplyScalar(1-.11*smooth(v.y,-.2,.91))
  return .15+.85*smooth(-v.y,.1,.87)
 })
 const hips=[]
 for(const s of [-1,1]){
  const hip=pivot(companionBody)
  hips.push(hip)
  plush(hip,[0,0,0],[.137,.172,.2],fur,18,.036)
 }
 if(cat){
  // A long soft hook with two bands and a contrasting tip.
  sweep(wag,[[0,0,0],[-.085,.036,.225],[-.26,.155,.336],[-.368,.426,.277],
   [-.278,.548,.216],[-.167,.492,.176]],t=>.092*Math.min(1,Math.sqrt(12*(1-t)))+.001,
   t=>marking.clone().lerp(fur,Math.max(smooth(t,.815,.838),smooth(cos(25*t-3.17),.18,.53)*(1-smooth(t,.55,.6)))),64,22).material=furFinish
 }else{
  // A short upturned puff, with a narrow root to bend from as he wags.
  sweep(wag,[[0,0,0],[0,.032,.118],[0,.123,.176],[0,.212,.162]],.078,fur).material=furFinish
  plush(wag,[0,.212,.16],[.122,.142,.132],fur,18,.156,(v,c)=>{c.lerp(marking,smooth(v.y,-.08,.36)).multiplyScalar(1+.24*smooth(v.y,-.5,.86))})
 }
 // A dyed collar, gold piping and a free-swinging eight-point star tag.
 // Anchor the front at the tag. Carry the band up and over the shoulders
 // so both gold edges clear the coat at the nape.
 const collar=pivot(companionBody,0,.315,-.49)
 // Fill the scruff between head and chest when the muzzle reaches forward.
 plush(collar,[0,.091,.354],[.276,.249,.341],fur,48,.091,(v,c)=>{
  if(!cat)c.multiplyScalar(1+.22*smooth(-v.z,0,.89))
  return smooth(-v.y,.23,.72)
 })
 loft(collar,[
  [-.066,.265,.26,plum],[-.059,.284,.278,gold],[-.05,.29,.284,shine],
  [-.042,.289,.282,purple],[.042,.289,.282,0x7b4aad],
  [.05,.29,.284,shine],[.059,.284,.278,gold],[.066,.265,.26,plum]
 ],80,(v,a)=>{
  const back=cos(a),turn=MathUtils.smoothstep(back,-.73,.8)
  const edge=v.y*.84
  const rise=.5*(back+Math.sqrt(back*back+.072))
  v.y=.061+.23*v.z+.245*rise+edge*(1-turn)
  v.z=.354+.35*back-edge*turn
 })
 oval(companionBody,gold,0,.357,-.488,.024,.021,.029)
 const tag=pivot(companionBody,0,.345,-.502)
 mesh(tag,new TorusGeometry(.021,.007,8,22),gold,0,0,0)
 badge(tag,0,-.064,-.011,.068)

 // Place the eyes and nose flush with the cheeks on either coat.
 const width=y=>.427*(1-.148*y)
 const depth=y=>.389*(1-.075*y)
 const faceZ=(x,y)=>{
  const h=(y-.067)/.374
  return -.046-depth(h)*Math.sqrt(1-h*h-(x/width(h))**2)
 }
 plush(muzzle,[0,.067,-.046],[1,.374,1],fur,cat?124:83,.076,(v,c)=>{
  const {x,y,z}=v
  v.x*=width(y)
  v.z*=depth(y)
  const blush=Math.exp(-(((Math.abs(x)-.537)/.157)**2+((y+.516)/.095)**2))
  if(cat){
   const blaze=y+.59*Math.sqrt(x*x+.018)-.456-.105*Math.cos(x*4)
   c.lerp(marking,smooth(blaze+.43*smooth(z,-.1,.65),-.074,.079))
   if(z<0)c.lerp(rosy,.61*Math.exp(-(((Math.abs(x)-.58)/.221)**2+((y+.394)/.136)**2)))
   return 0
  }
  // Follow the dome of the crown so the spot stays well above both eyes.
  const spot=smooth(.31*x+.82*y-.48*z,.875,.925)
  c.lerp(marking,spot)
  if(z<0){
   c.multiplyScalar(1+.31*Math.exp(-((x/.39)**2+((y+.51)/.31)**2)))
   c.lerp(rosy,.49*blush)
  }
  // Keep a scalloped outline at the crown, fading to short fur at the nape.
  return smooth(z+.34*Math.max(0,y),-.65,-.17)*(1-.94*smooth(z,-.26,.34))
 })
 const eyes=[],ears=[]
 for(const s of [-1,1]){
  const ear=pivot(muzzle,.315*s,.147,-.093)
  ears.push(ear)
  if(cat){
   // Rounded, tapered ears nest into the crown, with a recessed pink shell.
   loft(ear,[[-.057,.048,.047,marking,-.11*s],[.022,.118,.098,marking,-.089*s],[.107,.146,.115,marking,-.057*s],
    [.227,.131,.095,marking,-.031*s],[.307,.09,.069,marking,-.014*s],
    [.363,.039,.039,marking,.014*s],[.372,.001,.001,marking,.02*s]],42).material=furFinish
   loft(ear,[[.069,.072,.012,0xf5ad9e,-.062*s,-.061],[.129,.109,.034,0xffccbd,-.05*s,-.083],[.168,.098,.033,0xffb4af,-.031*s,-.086],
    [.246,.074,.027,0xffded5,-.012*s,-.077],[.309,.042,.019,0xffc6ba,.001*s,-.057],
    [.338,.002,.002,0xffdbc8,.014*s,-.043]],32).material=velvet
   for(let j=0;j<2;j++){
    const x=.307*s,y=-.079+.046*j
    sweep(muzzle,[[x,y,faceZ(x,y)],[.374*s,y+.013*j,faceZ(.374,y)-.036],
     [.479*s,y-.032+.061*j,-.178]],t=>.007*sin(t*pi)**.38+.001,0xb68272)
   }
  }else plush(ear,[.149*s,-.18,0],[.167,.198,.168],marking,24,.138,(v,c)=>{
   c.multiplyScalar(.92-.19*smooth(-v.y,-.14,.87))
   v.x=v.x*(1-.14*v.y)-s*.296*v.y
   v.z+=.17*v.y
  })
  const eye=pivot(muzzle)
  eyes.push(eye)
  if(cat){
   oval(eye,0xa41f42,0,0,0,.059,.067,.022,true).material=enamel
   oval(eye,0xfffaf1,.017,.028,-.019,.013).material=sparkle
   oval(eye,0xffbdad,-.018,-.032,-.019,.005).material=sparkle
  }else{
   oval(eye,coffee,0,0,0,.039,.046,.013,true).material=porcelain
   oval(eye,0xffebcd,.009,.016,-.012,.0055).material=sparkle
  }
 }
 const nose=faceZ(0,-.06)
 if(cat)oval(muzzle,0xe48277,0,-.067,nose,.023,.015,.014).material=porcelain
 else loft(muzzle,[[-.081,.002,.002,coffee,0,nose],[-.078,.012,.009,coffee,0,nose],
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
 for(const o of [companionBody,...paws])o.traverse(m=>{if(m.isMesh&&m.material===satin)m.material=velvet})

 function animate({t,resting,sit,pant,woof,blink,excited,pace,look,tracking,sweep,inhale,stride}){
  const joy=Number(excited)
  const happy=Math.max(joy,pace,.7*look)*(1-tracking)
  mouth.visible=!resting&&(cat?woof:happy+woof)>.04
  tongue.visible=!cat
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
   if(cat)ears[i].rotation.set(-.083*pace+.12*tracking,-.07*s,s*(.07*sin(3*t+s)+.25*perk))
   else ears[i].rotation.set(-.06-.46*pace-.12*pace*flutter+.04*sin(t*3+s)+.64*tracking,-.08*s-.22*sweep,
    s*(perk+.125*pace*(1+flutter)+.038*sin(3*t+s)+.049*inhale+.14*tracking))
   hips[i].position.set(s*(.152+.06*sit),.304-.074*sit,.257-.13*sit)
   hips[i].scale.set(1+.19*sit,1,1+.19*sit)
  }
 }
 return {parts,animate,collar}
}

export const headScale=1.285
export function dressHeroes(design){
 // Keep animation references stable and rebuild the visible parts under them.
 for(const joint of [body,head,ponytail,...legs,...arms,companionBody,muzzle,wag,...paws])joint.clear()
 // Restore the bind pose before rebuilding after an animated preview.
 for(const joint of [head,ponytail,body,...legs,...arms,companionBody,wag,muzzle,...paws]){
  joint.rotation.set(0,0,0)
  joint.scale.setScalar(1)
 }
 ponytail.position.set(0,0,0)
 body.add(head,...arms)
 head.add(ponytail)
 companionBody.add(muzzle,wag)
 head.position.set(0,2.046,0)
 const shoulder=design.gender?.405:.324,hip=design.gender?.196:.162
 for(let i=0;i<2;i++){
  const side=i?1:-1
  arms[i].position.set(side*shoulder,1.406,0)
  legs[i].position.set(side*hip,.86,0)
 }
 const ringlets=[],drops=[]
 const skin=design.skin?pigment(design,'skin'):0xffe1c8
 earrings(drops,design)
 const waves=curls(ringlets,design)
 if(design.gender)jacket(design.cut,skin)
 else if(design.cut)costume(design.cut,skin)
 else gown(skin)
 const gesture=limbs(design,skin)
 const dog=companion(!!design.pet)
 // Preserve unit scale on the root joints for local animation and batching.
 for(const child of head.children){
  child.scale.multiplyScalar(headScale)
  child.position.multiplyScalar(headScale)
 }
 return {ringlets,waves,drops,dog,gesture}
}
