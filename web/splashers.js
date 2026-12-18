import {
 AdditiveBlending,CatmullRomCurve3,CircleGeometry,Color,Float32BufferAttribute,MathUtils,
 MeshBasicMaterial,MeshStandardMaterial,OctahedronGeometry,PlaneGeometry,RingGeometry,
 SphereGeometry,TorusGeometry,TubeGeometry,Vector3
} from 'three'
import {group,mesh} from '../world.js'
import {inhale,spout,mouth,releaseTime,dropDelay,dropRadius} from './reaches.js'

const globe=new SphereGeometry(1,28,18)
const mint=0x98d8e1,cream=0xffeee4,ink=0x313254
const shine=new MeshBasicMaterial({color:0xfffbea})
function oval(p,c,x,y,z,w,h,d){
 const m=mesh(p,globe,c,x,y,z)
 m.scale.set(w,h,d)
 return m
}
// Tapered curves keep the crest and tail rounded even at close range.
export function sweep(p,color,points,radii){
 const path=new CatmullRomCurve3(points.map(v=>new Vector3(...v)))
 const n=(points.length-1)*6,sections=16
 const geo=new TubeGeometry(path,n,1,sections)
 const a=geo.attributes.position
 for(let j=0;j<=n;j++){
  const o=path.getPointAt(j/n),k=Math.min(radii.length-2,Math.floor(j/6))
  const r=MathUtils.lerp(radii[k],radii[k+1],j/6-k)
  for(let l=0;l<=sections;l++){
   const i=j*(sections+1)+l
   a.setXYZ(i,o.x+(a.getX(i)-o.x)*r,o.y+(a.getY(i)-o.y)*r,o.z+(a.getZ(i)-o.z)*r)
  }
 }
 geo.computeVertexNormals()
 return mesh(p,geo,color)
}
const water=new MeshStandardMaterial({color:0x29cfff,emissive:0x086faf,roughness:.18})
const foam=new MeshBasicMaterial({color:0xc6ffff})
const bead=new SphereGeometry(1,10,7)
// A broad lower curve tapers into a raised outer corner. The dark edge
// is heavier along the upper lid, even while the head is tilted.
function emberEye(eye,s,bake,fire){
 for(const outline of [true,false]){
  const geo=globe.clone(),v=geo.attributes.position,colors=[]
  const red=new Color(fire?0x740e39:0xc33118),gold=new Color(fire?0xff4562:0xffb649)
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i)
   const u=x*(.94-.28*y)+s*.08*y
   const h=y*.91+s*.11*u
   v.setXYZ(i,u*(outline?.193:.169),h*(outline?.214:.185)-(outline?0:.009),v.getZ(i)*.056+(outline?0:.024))
   if(!outline)colors.push(...red.clone().lerp(gold,(1-y)*.5))
  }
  geo.computeVertexNormals()
  if(!outline)geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  mesh(eye,geo,outline?0x452036:shine)
 }
 oval(eye,shine,s*.048,.063,.078,.035,.051,.011).rotation.z=-s*.14
 oval(eye,shine,-s*.055,-.074,.078,.015,.015,.007)
 bake(eye)
}
const peach=0xffe1cf,rose=0xf899a9,ice=0x819ecb
// Paint along the curve so the colours wrap around each horn and tail.
export function plume(p,points,radii,base,tip,start){
 const m=sweep(p,base,points,radii),geo=m.geometry
 const colors=[],a=new Color(base),b=new Color(tip)
 for(let j=0;j<geo.attributes.position.count;j++){
  const t=geo.attributes.uv.getX(j)
  colors.push(...a.clone().lerp(b,MathUtils.smoothstep(t,start,1)))
 }
 geo.setAttribute('color',new Float32BufferAttribute(colors,3))
}
// A single outline from the feet through the cheeks to the crown.
// Each control point gives the half-width, height and depth of a ring.
function roundedBody(fire,flying=false){
 const crown=fire?[[.61,1.62,.54],[.29,1.89,.28],[0,2.12,0]]:
  [[.63,1.63,.55],[.34,1.79,.31],[0,1.84,0]]
 // Round the haunches, tuck in behind the paws, then flare out at
 // cheek height. Keep the muzzle depth fixed for the mouth and eyes.
 const profile=new CatmullRomCurve3([
  [0,.081,0],[.34,.116,.34],[.525,.254,.49],[.588,.435,.56],
  [.56,.655,.54],[.6,.77,.564],[.765,.94,.646],
  [.83,1.15,.696],[.779,1.42,.657],...crown
 ].map(p=>new Vector3(...p)))
 const sides=64,rows=48,geo=new SphereGeometry(1,sides,rows)
 const vertices=geo.attributes.position,colors=[]
 const base=new Color(flying?0xa6a0d7:fire?peach:mint),low=new Color(flying?0x666da4:fire?0xffb8b9:0x78bbd0)
 const bib=new Color(fire?0xe6e6f6:cream)
 for(let j=0;j<=rows;j++){
  const {x:w,y,z:d}=profile.getPointAt(1-j/rows)
  const back=.063*(1-MathUtils.smoothstep(y,.38,.95))
  const coat=low.clone().lerp(base,MathUtils.smoothstep(y,.16,1.1))
  for(let k=0;k<=sides;k++){
   const a=k*Math.PI*2/sides,x=-w*Math.cos(a),z=d*Math.sin(a)-back
   const patch=Math.hypot(x/(fire?.33:.391),(y-.445)/.36)
   const amount=z>0?1-MathUtils.smoothstep(patch,.92,1.06):0
   const rib=fire?.5+.5*Math.cos((y-.28)*34):0
   const color=coat.clone().lerp(bib,amount).multiplyScalar(1-.13*amount*rib**4)
   vertices.setXYZ(j*(sides+1)+k,x,y,z+amount*(.024-.021*rib**3))
   colors.push(...color)
  }
 }
 geo.setAttribute('color',new Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}
const coats=[roundedBody(false),roundedBody(true)]
function horns(skin){
 for(const s of [-1,1]){
  plume(skin,[[s*.48,1.49,0],[s*.84,1.72,-.05],[s*.95,2.03,-.08],[s*.88,2.36,-.04],[s*.72,2.59,.06]],
   [.225,.207,.151,.079,.004],peach,0xf05a38,.66)
 }
}
// One centre plume and four mirrored pairs. Stagger the depth as well as
// the height so the tips separate when the creature turns sideways.
function snowTails(tail,bake){
 tail.position.set(0,.46,-.31)
 const tips=[[0,1.88,1.73],[.64,1.72,1.52],[1.22,1.36,1.23],[1.62,.91,.93],[1.78,.37,.49]]
 for(let i=-4;i<=4;i++){
  const k=Math.abs(i),s=Math.sign(i),[w,y,z]=tips[k],x=s*w
  const pivot=group(tail)
  plume(pivot,[[0,0,0],[x*.34,.19*y-.07,-z*.51],
   [x*.71,.48*y-.06,-z*.85],[x*.95,.76*y,-z],[x,y,-z*.93]],
   [.105,.184,.225,.167,.004],k%2?0xffbdb8:0xffd3c6,0x6996dc,.49)
  bake(pivot)
 }
}
const coal=new MeshBasicMaterial({color:0xff5a16}),hot=new MeshBasicMaterial({color:0xffed84})
const halo=new MeshBasicMaterial({color:0xff4208,transparent:true,opacity:.45,depthWrite:false,blending:AdditiveBlending})
function fireball(root){
 const ball=group(root)
 const core=mesh(ball,globe,hot),glow=mesh(ball,globe,halo)
 const sparks=Array.from({length:22},(_,j)=>mesh(ball,bead,j%3?coal:hot))
 for(const m of ball.children)m.castShadow=m.receiveShadow=false
 return (f,t,age,wind)=>{
  const jet=f.jet
  ball.visible=!!jet&&age>-.53
  if(!ball.visible)return
  const burst=jet.spent?(t-jet.splashAt)/.32:0
  const charge=age<0?wind**3:1
  ball.position.set(0,age<0?.96:jet.height-f.pos.y,jet.front)
  core.scale.setScalar(.225*charge*(1-burst))
  glow.scale.setScalar((.39+.035*Math.sin(t*39))*charge*(1-burst))
  sparks.forEach((m,j)=>{
   const a=j*2.4+t*5,q=(j*.618+t*2.8)%1
   const r=burst?burst*(.47+q*.53):charge*(.22-.12*q)
   const z=burst?burst*Math.sin(j*7):age<0?.08*q:-q*Math.min(.85,jet.front-mouth)
   m.position.set(r*Math.sin(a),r*Math.cos(a)+.11*q,z)
   const size=charge*(1-burst)*(.11-.08*q)
   m.scale.set(size,size,size*(age>0&&!burst?2.2:1))
  })
 }
}
// One continuous curve keeps the middle of the smile closed at every angle.
export function smile(skin,y,z,width){
 sweep(skin,ink,[[-width,y+.008,z-.015],[-width*.5,y-.022,z-.008],
  [0,y,z],[width*.5,y-.022,z-.008],[width,y+.008,z-.015]],[.006,.014,.012,.014,.006])
}

// The lids and brows are ink on the face. Keep the face's depth for the
// contact shading pass so it can't trace a second arc around each eye.
const lidInk=new MeshBasicMaterial({color:0x29233e,depthWrite:false})
export function storyEyes(eyes){
 const lids=eyes.map((eye,j)=>{
  const lid=group(eye.parent,...eye.position)
  lid.rotation.y=eye.rotation.y
  const s=j?1:-1
  const brow=sweep(lid,lidInk,[[-s*.148,.235,.068],[s*.016,.298,.026],[s*.158,.337,-.019]],[.024,.032,.009])
  const grin=sweep(lid,lidInk,[[-.15,0,.006],[0,.079,.012],[.15,0,.006]],[.009,.031,.009])
  for(const stroke of [brow,grin]){
   stroke.castShadow=stroke.receiveShadow=false
   stroke.renderOrder=1
  }
  return {lid,brow,grin,eye}
 })
 return mood=>{
  for(const {lid,brow,grin,eye} of lids){
   lid.visible=!!mood
   grin.visible=mood==='happy'
   brow.visible=!grin.visible
   eye.visible=!grin.visible
  }
 }
}
export function splasher(parent,bake,fire){
 const root=group(parent),body=group(root),skin=group(body),tail=group(body)
 mesh(skin,coats[fire?1:0],0xffffff)
 if(fire){
  horns(skin)
  snowTails(tail,bake)
 }else{
  sweep(tail,mint,[[0,.41,-.23],[.43,.29,-.66],[.94,.34,-.84],[1.21,.55,-.8],[1.26,.83,-.75]],[.32,.25,.145,.071,.004])
  oval(tail,ink,1.036,.445,-.756,.097,.085,.038)
  oval(tail,ink,.851,.338,-.674,.067,.058,.038)
 }
 const eyes=[],cheeks=[],paws=[],feet=[]
 for(const s of [-1,1]){
  const foot=group(root,(fire?.238:.294)*s,.135,.094)
  oval(foot,fire?ice:ink,0,0,0,.216,.132,.27)
  oval(foot,fire?0xb1cbea:0x505177,.016*s,.053,.141,.17,.073,.125)
  bake(foot)
  feet.push(foot)
  const paw=group(body,.436*s,.756,.292)
  oval(paw,fire?ice:mint,.02*s,-.092,.113,.157,.188,.158)
  if(fire)oval(paw,rose,.02*s,-.074,.231,.115,.111,.071)
  else for(let j=-1;j<=1;j++)oval(paw,ink,.02*s+j*.06,-.237,.157,.028,.05,.033)
  bake(paw)
  paws.push(paw)
  const eye=group(body,s*.4,1.164,.605)
  eye.rotation.y=.44*s
  emberEye(eye,s,bake,fire)
  eyes.push(eye)
  cheeks.push(oval(body,fire?peach:mint,s*.31,.957,.453,.21,.153,.17))
 }
 smile(skin,1.038,.697,.158)
 if(!fire)for(const s of [-1,0,1]){
  const fin=group(skin,s*.56,s?1.5:1.74,s?-.065:.078)
  fin.rotation.z=-s*.53
  const h=s?.82:1
  sweep(fin,0xf26036,[[0,-.15,0],[0,.103,0],[0,.297*h,-.03],[0,.478*h,-.115]],[.209,.223,.152,.009])
  oval(fin,0xff9950,0,.264*h,.112,.093,.035,.023)
 }
 bake(skin)
 if(!fire)bake(tail)
 const lips=group(body,0,1.024,.685)
 oval(lips,fire?rose:0x609bad,0,0,0,.164,.146,.066)
 oval(lips,ink,0,0,.033,.118,.102,.053)
 const flame=fire?fireball(root):null
 const spray=group(root)
 const stream=fire?null:mesh(spray,bead,water)
 const drops=fire?[]:Array.from({length:48},(_,j)=>mesh(spray,bead,j%3?water:foam))
 for(const m of spray.children)m.castShadow=m.receiveShadow=false
 const expression=storyEyes(eyes)
 root.userData.pose=(f,g)=>{
  expression(f.mood)
  const t=g.t,jet=f.jet,phase=t*3+f.index*2
  const age=jet?t-jet.at:-10,wind=MathUtils.clamp(1+age/inhale,0,1)
  const blowing=age>=0&&age<(fire?.22:spout)
  const puff=age<0?wind:blowing?.42:0
  root.rotation.y=f.yaw
  const sway=Math.sin(f.stride)*f.pace
  // Keep the nine-tailed silhouette level while the feet stride underneath.
  const rock=fire?.23*sway:sway
  body.position.set(-.045*rock,fire?.028*sway*sway:.068*Math.abs(sway),0)
  body.rotation.z=.088*rock
  body.scale.set(1+.067*puff,1+.025*Math.sin(phase)-.083*puff,1)
  if(fire){
   tail.rotation.y=.08*Math.sin(phase)-.09*rock
   tail.children.forEach((pivot,j)=>{
    const wave=phase*.72-j*.48
    pivot.rotation.x=.06*Math.sin(wave)+.08*puff
    pivot.rotation.z=.038*Math.cos(wave)+(4-j)*.016*puff
   })
  }else tail.rotation.y=.23*Math.sin(phase)-.22*sway
  lips.visible=blowing||age<0&&wind>.54
  lips.scale.setScalar(blowing?1:.65+.35*wind)
  for(let j=0;j<2;j++){
   eyes[j].scale.y=jet?(blowing?.77:1-.2*puff):1-.94*Math.max(0,Math.cos(phase*.63))**120
   cheeks[j].visible=f.mood!=='happy'
   cheeks[j].scale.set(.21+.092*puff,.153+.084*puff,.17+.12*puff)
   const side=j?1:-1,lift=Math.max(0,side*sway)
   feet[j].position.y=.135+(fire?.082:.136)*lift
   feet[j].position.z=.094-.236*side*Math.cos(f.stride)*f.pace
   feet[j].rotation.x=(fire?-.21:-.32)*lift
   paws[j].rotation.x=-.15-.72*puff+.1*Math.sin(phase+j)-(fire?.19:.4)*side*sway
  }
  if(fire)return flame(f,t,age,wind)
  spray.visible=!!jet&&(jet.front>jet.back||t<jet.splashAt+.36)
  if(!spray.visible)return
  const len=Math.max(0,jet.front-jet.back)
  stream.visible=len>0
  stream.position.set(0,.98,jet.back+len*.5)
  stream.scale.set(.09,.09,len*.5)
  drops.forEach((m,j)=>{
   if(j<22&&jet.spent){
    const f=(t-jet.splashAt)/.36,a=j*2.4
    m.visible=f<1
    m.position.set(.68*f*Math.sin(a),.98+f*(1.33+.85*Math.cos(a)-2.12*f),jet.limit-.49*f*(j%5)/5)
    m.scale.setScalar(.075*(1-f))
    return
   }
   m.visible=len>0
   const q=(j*.618+age*1.69)%1,z=jet.back+q*len
   const a=j*2.4+age*6,r=(.057+.029*(z-mouth))*(.42+(j%5)*.22)
   m.position.set(r*Math.cos(a),.98+r*Math.sin(a),z)
   const size=.025+.013*(j%4)
   m.scale.set(size,size,size*(j%3?2.7:1.35))
  })
 }
 return root
}

const violetCoat=roundedBody(false,true)
const moonstone=new MeshBasicMaterial({color:0xb3ffe2})
const flash=new MeshBasicMaterial({color:0xffb151})
// Small folded fans open behind the shoulders. Curved ribs separate each lobe.
function fan(parent,bake,s){
 const pivot=group(parent,s*.49,.77,-.32),wing=group(pivot)
 for(let j=0;j<3;j++){
  const lobe=group(wing)
  lobe.rotation.z=s*(.93-.39*j)
  plume(lobe,[[0,0,0],[s*.36,.06,-.11],[s*.77,.13,-.19],[s*(1.14-.11*j),.29,-.29]],
   [.09,.181,.15,.006],0x424577,0x6ce0c0,.12)
  sweep(lobe,0x454672,[[0,-.065,.05],[s*.41,-.094,.012],[s*.77,.008,-.14]],[.041,.031,.008])
 }
 bake(wing)
 return pivot
}
// A rounded, tapered arm follows the paw along a bent elbow. Both end
// rings sit inside the adjoining meshes, even during the overhead windup.
function wingArm(body,side){
 const shoulder=new Vector3(side*.395,.794,.296)
 const elbow=new Vector3(),center=new Vector3(),axis=new Vector3()
 const across=new Vector3(),up=new Vector3()
 const rows=10,sides=12
 const geometry=new PlaneGeometry(1,1,sides,rows)
 const p=geometry.attributes.position,n=geometry.attributes.normal
 const arm=mesh(body,geometry,0x928bc6)
 arm.name=side<0?'Left flight arm':'Right flight arm'
 return wrist=>{
  elbow.lerpVectors(shoulder,wrist,.5)
  elbow.x+=side*.22
  elbow.y-=.16
  for(let j=0;j<=rows;j++){
   const t=j/rows,u=1-t
   center.copy(shoulder).multiplyScalar(u*u).addScaledVector(elbow,2*t*u).addScaledVector(wrist,t*t)
   axis.copy(elbow).sub(shoulder).multiplyScalar(u).addScaledVector(wrist,t).addScaledVector(elbow,-t).normalize()
   across.set(1,0,0).cross(axis).normalize()
   up.crossVectors(across,axis)
   const radius=.152-.026*t-.013*Math.sin(Math.PI*t)
   for(let k=0;k<=sides;k++){
    const a=k*2*Math.PI/sides,i=j*(sides+1)+k
    const x=across.x*Math.cos(a)+up.x*Math.sin(a)
    const y=across.y*Math.cos(a)+up.y*Math.sin(a)
    const z=across.z*Math.cos(a)+up.z*Math.sin(a)
    p.setXYZ(i,center.x+x*radius,center.y+y*radius,center.z+z*radius)
    n.setXYZ(i,x,y,z)
   }
  }
  p.needsUpdate=n.needsUpdate=true
  geometry.computeBoundingSphere()
 }
}
export function mistwing(parent,bake){
 const root=group(parent),body=group(root),skin=group(body)
 const wings=[],eyes=[],paws=[],arms=[]
 mesh(skin,violetCoat,0xffffff)
 const tail=group(body,0,.34,-.34)
 plume(tail,[[0,0,0],[.34,-.073,-.38],[.93,-.023,-.57],[1.24,.17,-.41],[1.51,.13,-.32]],
  [.27,.19,.11,.072,.007],0x675e9c,0x413c74,.26)
 bake(tail)
 for(const s of [-1,1]){
  wings.push(fan(body,bake,s))
  plume(skin,[[.52*s,1.53,0],[.75*s,1.71,0],[.78*s,1.97,-.035],[.6*s,2.31,-.08],[.52*s,2.58,.013]],
   [.17,.211,.179,.08,.002],0x453765,0x68dfcd,.13)
  oval(skin,0x463655,.62*s,1.602,.011,.21,.092,.233).rotation.z=-s*.68
  plume(skin,[[.63*s,1.28,0],[.922*s,1.28,-.028],[1.21*s,1.46,-.03]],[.133,.09,.004],0x746aa4,0xbdb1de,.1)
  const eye=group(body,s*.397,1.17,.606)
  eye.rotation.y=s*.48
  eye.rotation.z=-s*.25
  oval(eye,0x262141,0,0,0,.168,.19,.061)
  oval(eye,0x544e82,0,-.089,.048,.107,.06,.017)
  oval(eye,shine,.041*s,.064,.06,.029,.04,.013)
  bake(eye)
  eyes.push(eye)
  oval(skin,0x7776b0,.31*s,.148,.165,.195,.13,.213)
  arms.push(wingArm(body,s))
  const paw=group(body)
  paw.name=s<0?'Left flight paw':'Right flight paw'
  oval(paw,0x9891cb,0,0,0,.168,.176,.165)
  for(let j=-1;j<=1;j++)oval(paw,0xd7caef,j*.057,-.081,.128,.024,.042,.032)
  bake(paw)
  paws.push(paw)
  for(let j=0;j<2;j++)oval(skin,0xd8c7ec,s*(.233+j*.141),1.57-j*.063,.47,.029,.064,.026).rotation.z=s*.41
 }
 smile(skin,1.024,.694,.144)
 oval(skin,0x8983be,0,1.758,.164,.285,.16,.256)
 mesh(skin,new OctahedronGeometry(.101),moonstone,0,1.426,.661).scale.y=1.37
 bake(skin)
 const drop=group(root),seed=group(drop)
 oval(seed,0x31264e,0,0,0,.245,.245,.245)
 mesh(seed,new TorusGeometry(.24,.022,8,24),0xe48644).rotation.x=Math.PI/2
 mesh(seed,new OctahedronGeometry(.081),flash,0,.27,0)
 bake(seed)
 const held=seed.clone()
 body.add(held)
 held.name='Held night bomb'
 seed.name='Falling night bomb'
 const rim=mesh(drop,new RingGeometry(dropRadius-.08,dropRadius,64),new MeshBasicMaterial({color:0xff7448}))
 const pool=mesh(drop,new CircleGeometry(dropRadius,64),new MeshBasicMaterial({color:0xff433c,transparent:true,depthWrite:false}))
 const burst=oval(drop,new MeshBasicMaterial({color:0xffd77a,transparent:true,depthWrite:false}),0,.08,0,1,1,1)
 for(const m of [rim,pool])m.rotation.x=-Math.PI/2
 drop.traverse(m=>m.castShadow=m.receiveShadow=false)
 const expression=storyEyes(eyes)
 root.userData.pose=(f,g)=>{
  expression(f.mood)
  const t=g.t,phase=5*t+f.index*2.1,beat=Math.sin(phase*2.5)
  const age=f.drop?t-f.drop.at:-1
  const ease=(a,b)=>MathUtils.smoothstep(age,a,b)
  const grasp=ease(0,.19)-ease(releaseTime,releaseTime+.36)
  const lift=ease(.12,.58),thrust=ease(.64,releaseTime)
  const recoil=ease(releaseTime,releaseTime+.17)-ease(releaseTime+.17,releaseTime+.52)
  body.position.y=.54+.105*Math.sin(phase)*(1-grasp)+.11*grasp+.19*recoil
  body.rotation.set(.125*f.pace*(1-grasp)-.14*(lift-thrust)+.14*recoil,
   f.yaw,.035*Math.sin(phase*.7)*(1-grasp),'YXZ')
  held.visible=age>=0&&age<releaseTime
  held.scale.setScalar(ease(0,.17))
  held.position.set(0,.62+.43*lift-.52*thrust,.81+.18*lift-.11*thrust)
  tail.rotation.y=.24*Math.sin(phase*.73)
  for(let j=0;j<2;j++){
   const s=j?1:-1
   wings[j].rotation.z=s*(.55*beat-.18+.27*(lift-thrust)-.28*recoil)
   paws[j].position.set(s*(.42-.143*grasp+.16*recoil),
    .693+grasp*(held.position.y-.693)-.17*recoil,
    .456+grasp*(held.position.z-.456))
   arms[j](paws[j].position)
   paws[j].rotation.x=-.31*grasp+.53*recoil
   eyes[j].scale.y=1-.94*Math.max(0,Math.cos(phase*.4))**88
  }
  drop.visible=!!f.drop
  if(!f.drop)return
  const {pos,yaw,distance}=f.drop
  drop.position.set(pos.x-f.pos.x,.065,pos.z-f.pos.z)
  pool.visible=rim.visible=age<dropDelay
  seed.visible=age>=releaseTime&&age<dropDelay
  // Start at the paws, then travel independently to the marked ground.
  const flight=.31+.066*distance
  const v=MathUtils.clamp((age-releaseTime)/flight,0,1)
  const back=(.88-distance)*(1-v)
  const height=.246+.869*(1-v)+4.9*flight*flight*v*(1-v)
  seed.position.set(back*Math.sin(yaw),height,back*Math.cos(yaw))
  pool.material.opacity=.19+.12*Math.sin(18*age)
  burst.visible=age>=dropDelay
  const u=MathUtils.clamp((age-dropDelay)/.38,0,1)
  burst.scale.setScalar(dropRadius*(1-(1-u)**3))
  burst.scale.y*=.5
  burst.material.opacity=.86*(1-u)
 }
 return root
}
