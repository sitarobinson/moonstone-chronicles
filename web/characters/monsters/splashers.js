import {dropMaterial as water} from '../../rendering/water.js'
import {
 AdditiveBlending,Color,Float32BufferAttribute,MathUtils,MeshBasicMaterial,
 SphereGeometry
} from 'three'
import {group,mesh} from '../../../world.js'
import {paint} from '../../scenes/materials.js'
import {createSplasherRig} from '../../rigs/splasher.js'
import {inhale,spout,mouth} from '../../gameplay/reaches.js'
import {globe,oval,shine,mint,ink,peach,roundedBody,sweep,plume,roamingFace} from './monsterParts.js'

const foam=new MeshBasicMaterial({color:0xc6ffff})
const bead=new SphereGeometry(1,10,7)
// A broad lower curve tapers into a raised outer corner. The dark edge
// is heavier along the upper lid, even while the head is tilted.
function emberEye(eye,s,bake,fire){
 eye.name=s<0?'Left eye':'Right eye'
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
const rose=0xf899a9,ice=0x819ecb
// Sculpt both cheeks on the original face. The displacement and slope
// fade to zero at the rim, keeping the muzzle and eyes in place.
function breathingCoat(fire){
 const coat=roundedBody(fire),full=coat.clone()
 const v=full.attributes.position
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
  const r2=((Math.abs(x)-.37)/.34)**2+((y-.91)/.21)**2
  if(z<=0||r2>=1)continue
  const swell=(1-r2)**2
  v.setXYZ(i,x+Math.sign(x)*.067*swell,y-.018*swell,z+.15*swell)
 }
 full.computeVertexNormals()
 coat.morphAttributes.position=[v]
 coat.morphAttributes.normal=[full.attributes.normal]
 return coat
}
const coats=[breathingCoat(false),breathingCoat(true)]
function horns(skin){
 for(const s of [-1,1]){
  plume(skin,[[s*.48,1.49,0],[s*.84,1.72,-.05],[s*.95,2.03,-.08],[s*.88,2.36,-.04],[s*.72,2.59,.06]],
   [.225,.207,.151,.079,.004],peach,0xf05a38,.66)
 }
}
// One centre plume and four mirrored pairs. Stagger the depth as well as
// the height so the tips separate when the creature turns sideways.
function snowTails(tails,bake){
 const tips=[[0,1.88,1.73],[.64,1.72,1.52],[1.22,1.36,1.23],[1.62,.91,.93],[1.78,.37,.49]]
 for(let i=-4;i<=4;i++){
  const k=Math.abs(i),s=Math.sign(i),[w,y,z]=tips[k],x=s*w
  const pivot=tails[i+4]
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

export function splasher(parent,bake,fire){
 const {root,body,skin,tail,tails,eyes,paws,feet,lips}=createSplasherRig(fire)
 parent.add(root)
 const coat=mesh(body,coats[fire?1:0],paint)
 coat.name='Breathing coat'
 if(fire){
  horns(skin)
  snowTails(tails,bake)
 }else{
  sweep(tail,mint,[[0,.41,-.23],[.43,.29,-.66],[.94,.34,-.84],[1.21,.55,-.8],[1.26,.83,-.75]],[.32,.25,.145,.071,.004])
  oval(tail,ink,1.036,.445,-.756,.097,.085,.038)
  oval(tail,ink,.851,.338,-.674,.067,.058,.038)
 }
 for(const [i,s] of [-1,1].entries()){
  const foot=feet[i]
  oval(foot,fire?ice:ink,0,0,0,.216,.132,.27)
  oval(foot,fire?0xb1cbea:0x505177,.016*s,.053,.141,.17,.073,.125)
  bake(foot)
  const paw=paws[i]
  oval(paw,fire?ice:mint,.02*s,-.092,.113,.157,.188,.158)
  if(fire)oval(paw,rose,.02*s,-.074,.231,.115,.111,.071)
  else for(let j=-1;j<=1;j++)oval(paw,ink,.02*s+j*.06,-.237,.157,.028,.05,.033)
  bake(paw)
  emberEye(eyes[i],s,bake,fire)
 }
 if(!fire)for(const s of [-1,0,1]){
  const fin=group(skin,s*.56,s?1.5:1.74,s?-.065:.078)
  fin.rotation.z=-s*.53
  const h=s?.82:1
  sweep(fin,0xf26036,[[0,-.15,0],[0,.103,0],[0,.297*h,-.03],[0,.478*h,-.115]],[.209,.223,.152,.009])
  oval(fin,0xff9950,0,.264*h,.112,.093,.035,.023)
 }
 bake(skin)
 if(!fire)bake(tail)
 oval(lips,fire?rose:0x609bad,0,0,0,.164,.146,.066)
 oval(lips,ink,0,0,.033,.118,.102,.053)
 const flame=fire?fireball(root):null
 const spray=group(root)
 const stream=fire?null:mesh(spray,bead,water)
 const drops=fire?[]:Array.from({length:48},(_,j)=>mesh(spray,bead,j%3?water:foam))
 for(const m of spray.children)m.castShadow=m.receiveShadow=false
 const expression=roamingFace(eyes,1.038,.697,.158)
 root.userData.pose=(f,g)=>{
  const t=g.t,jet=f.jet,phase=t*3+f.index*2
  const age=jet?t-jet.at:-10,wind=MathUtils.clamp(1+age/inhale,0,1)
  const duration=fire?.22:spout,blowing=age>=0&&age<duration
  coat.morphTargetInfluences[0]=age<0?MathUtils.smoothstep(wind,0,1):1-MathUtils.smoothstep(age,0,duration)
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
   tails.forEach((pivot,j)=>{
    const wave=phase*.72-j*.48
    pivot.rotation.x=.06*Math.sin(wave)+.08*puff
    pivot.rotation.z=.038*Math.cos(wave)+(4-j)*.016*puff
   })
  }else tail.rotation.y=.23*Math.sin(phase)-.22*sway
  lips.visible=blowing||age<0&&wind>.54
  const mood=expression(f,lips.visible)
  lips.scale.setScalar(blowing?1:.65+.35*wind)
  const blink=mood==='angry'?0:.94*Math.max(0,Math.cos(phase*.63))**120
  for(let j=0;j<2;j++){
   eyes[j].scale.y=jet?(blowing?.77:1-.2*puff):1-blink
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
