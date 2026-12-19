import {
 Color,DataTexture,DoubleSide,Float32BufferAttribute,LatheGeometry,LinearFilter,MeshBasicMaterial,
 MeshStandardMaterial,PlaneGeometry,SphereGeometry,Sprite,SpriteMaterial,TorusGeometry,Vector2
} from 'three'
import {group,mesh,cyl,limb,orb} from '../../../world.js'
import {batch} from '../../rendering/batch.js'

const {PI,sin,cos}=Math
const tau=2*PI
const iron=0x343145,brass=0xe09b48,copper=0x974427
const torus=(r,w)=>new TorusGeometry(r,w,12,64)

export function cauldron(shop){
 const pot=group(shop,2.44,0,.16),shell=group(pot)
 const profile=[[0,.4],[.32,.41],[.47,.45],[.59,.52],[.69,.63],[.753,.78],
  [.766,.89],[.744,1.01],[.68,1.14],[.658,1.2],[.69,1.25],[.68,1.29],
  [.627,1.29],[.613,1.22],[.636,1.07],[0,1.06]]
 mesh(shell,new LatheGeometry(profile.map(p=>new Vector2(...p)),72),iron)
 for(const [r,y,w,c] of [[.666,1.28,.054,brass],[.677,1.227,.021,copper],
  [.75,1,.021,brass],[.758,.954,.012,copper],[.598,.527,.024,copper]]){
  mesh(shell,torus(r,w),c,0,y,0).rotation.x=PI/2
 }
 for(let j=0;j<24;j++){
  const a=tau*j/24
  orb(shell,brass,.766*sin(a),.885,.766*cos(a),.024)
 }
 for(const s of [-1,1]){
  const ear=group(shell,s*.743,1.02,0)
  mesh(ear,torus(.16,.036),brass,s*.074,-.067,0).rotation.y=PI/2
  for(const z of [-.154,.154]){
   orb(ear,copper,0,0,z,.11,.095,.07)
   orb(ear,brass,s*.087,0,z,.04)
  }
 }
 const badge=group(shell,0,.803,.764)
 mesh(badge,torus(.109,.023),brass)
 orb(badge,0x15bfa4,0,0,.014,.093,.093,.047)
 for(let j=0;j<3;j++){
  const leg=group(shell)
  leg.rotation.y=tau*j/3+PI
  limb(leg,iron,[0,.625,.54],[0,.072,.713],.107,.06,14)
  orb(leg,brass,0,.083,.709,.103,.06,.12)
 }
 cyl(shell,0x302535,0,.059,0,.63,.66,.116,48)
 for(let j=0;j<16;j++){
  const a=tau*j/16
  orb(shell,j%2?0x54373b:0x452e32,.537*sin(a),.14,.537*cos(a),.119,.091,.125)
 }
 limb(shell,0x653727,[-.06,1.09,.04],[.48,1.94,-.25],.049,.062,18)
 orb(shell,brass,.48,1.94,-.25,.068)
 batch(shell,()=>metal)
 const coals=group(pot)
 for(let j=0;j<28;j++){
  const r=.17+.29*(j%5)/4
  orb(coals,j%2?0xea4211:0xffb125,r*sin(j*2.4),.169,r*cos(j*2.4),.087,.069,.093)
 }
 batch(coals,()=>embers)
 const flames=Array.from({length:11},(_,j)=>{
  const a=tau*j/11
  return mesh(pot,sphere,j%2?amber:orange,.45*sin(a),.317,.45*cos(a))
 })
 // Give the surface a curved meniscus and travelling rings of reflected light.
 const water=new PlaneGeometry(1,1,64,18),p=water.attributes.position,colors=[]
 for(let j=0;j<p.count;j++){
  const r=Math.floor(j/65)/18,a=j%65*tau/64
  p.setXYZ(j,.62*r*sin(a),0,.62*r*cos(a))
  colors.push(...new Color(0x49ffe0).lerp(new Color(0x007271),r*r))
 }
 water.setAttribute('color',new Float32BufferAttribute(colors,3))
 const surface=mesh(pot,water,new MeshStandardMaterial({vertexColors:true,roughness:.21,
  emissive:0x046758,side:DoubleSide}),0,1.196,0)
 surface.name='Wildmint simmer'
 const bubbles=Array.from({length:14},(_,j)=>{
  const a=j*2.4,r=.12+.37*((j*7)%13)/13
  const spot=group(pot,r*sin(a),1.199,r*cos(a))
  const dome=mesh(spot,sphere,film)
  mesh(dome,sphere,glint,-.31,.74,.52).scale.set(.18,.1,.15)
  const ring=mesh(spot,torus(1,.045),film)
  ring.rotation.x=PI/2
  return {dome,ring}
 })
 const wisps=Array.from({length:9},()=>{
  const puff=new Sprite(new SpriteMaterial({map:mist,color:0xc3fff4,transparent:true,depthWrite:false}))
  pot.add(puff)
  return puff
 })
 pot.traverse(m=>{m.castShadow=false})
 return g=>{
  pot.visible=g.room===1&&!g.upstairs
  if(!pot.visible)return
  const t=g.t
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),z=p.getZ(j),r=Math.floor(j/65)/18
   p.setY(j,.028*r**12+.009*sin(13*x+5*t)*cos(16*z-3*t)+.007*cos(23*r-4*t))
  }
  p.needsUpdate=true
  water.computeVertexNormals()
  bubbles.forEach(({dome,ring},j)=>{
   const u=(t*(.62+.083*(j%6))+j*.38197)%1,size=.039+.017*(j%4)
   const radius=size*Math.sqrt(Math.min(1,u/.56))
   dome.visible=u<.62
   dome.scale.set(radius,radius*(.38+u),radius)
   ring.visible=u>=.62&&u<.92
   if(ring.visible){
    const v=(u-.62)/.3
    ring.scale.setScalar(size*(1+.63*v))
    ring.position.y=.016*(1-v)
   }
  })
  flames.forEach((m,j)=>{
   const h=.17+.071*sin(10*t+4*j)+.032*cos(17*t+j)
   m.scale.set(.083,h,.074)
   m.rotation.z=.2*sin(8*t+j)
  })
  wisps.forEach((m,j)=>{
   const u=(t*.51+j/9)%1,a=j*2.4+u
   m.position.set(.32*sin(a)+.11*u*sin(t+j),1.22+u*.93,.29*cos(a))
   m.scale.set(.23+.36*u,.36+.72*u,1)
   m.material.opacity=.21*sin(PI*u)
  })
 }
}

const metal=new MeshStandardMaterial({vertexColors:true,metalness:.36,roughness:.38})
const embers=new MeshBasicMaterial({vertexColors:true})
const amber=new MeshBasicMaterial({color:0xffb132})
const orange=new MeshBasicMaterial({color:0xff6017})
const sphere=new SphereGeometry(1,16,12)
const film=new MeshStandardMaterial({color:0x71ffda,roughness:.12,transparent:true,opacity:.64,depthWrite:false})
const glint=new MeshBasicMaterial({color:0xe6fff9})
const pixels=new Uint8Array(32*32*4)
for(let i=0;i<1024;i++){
 const r=((i%32-15.5)**2+(Math.floor(i/32)-15.5)**2)/256
 pixels.set([255,255,255,255*Math.max(0,1-r)**3],i*4)
}
const mist=new DataTexture(pixels,32,32)
mist.magFilter=LinearFilter
mist.needsUpdate=true
