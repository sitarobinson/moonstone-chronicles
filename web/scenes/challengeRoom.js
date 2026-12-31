import {MathUtils,TorusGeometry,Shape,ShapeGeometry} from 'three'
import {group,mesh,orb,box,cyl,limb} from '../../world.js'
import {challenges,sunX,aligned,sunWindow,catches,livingRoot,lightMix} from '../gameplay/wingChallenges.js'
import {bake,lamp,star,moon} from './materials.js'

const {PI,sin,cos}=Math
const gold=0xf8c260,brass=0xb26935,ink=0x29203a,jade=0x347758
const ice=0x9fdaff,rose=0xff75a6,cream=lamp(0xfff8db),pink=lamp(0xff91b5)
const hues=[0x33334b,0xff4538,0x4bed74,0xffea43,0x398aff,0xff58dd,0x70efff,0xffffff].map(lamp)
function ring(p,x,y,z,r,w,c){
 return mesh(p,new TorusGeometry(r,w,8,40),c,x,y,z)
}
function stand(p,x,z,r,h){
 const base=group(p,x,0,z)
 cyl(base,brass,0,.11,0,r,r+.07,.21,16)
 cyl(base,ink,0,h/2,0,.79*r,.93*r,h-.03,16)
 cyl(base,gold,0,h-.1,0,r,.86*r,.13,16)
 cyl(base,ink,0,h,0,.98*r,r,.09,16)
 for(let j=0;j<8;j++)orb(base,gold,.9*r*cos(j*PI/4),h*.5,.9*r*sin(j*PI/4),.076,h*.23,.076,true)
}
function flower(parent,x,y,z){
 const bud=group(parent,x,y,z)
 for(let i=0;i<10;i++){
  const petal=group(bud)
  petal.rotation.y=i*PI/5
  orb(petal,i%2?rose:0xffb2c5,0,.08,.52,.27,.17,.61).rotation.x=i%2?-.32:-.62
 }
 orb(bud,star,0,.24,0,.39,.25,.39)
 bake(bud)
 return bud
}

function sun(parent,sites){
 const [[x,z]]=sites
 const frame=group(parent)
 stand(frame,x,z,.48,.79)
 for(const s of [-1,1]){
  cyl(frame,brass,s*4.09,1,-1.41,.115,.175,2)
  orb(frame,star,s*4.09,2.09,-1.41,.2,.34,.2,true)
  limb(frame,gold,[s*4.09,1.86,-1.41],[s*1.47,1.86,-1.41],.054)
 }
 const hoop=group(frame,0,1.86,-1.41)
 hoop.rotation.x=-.92
 ring(hoop,0,0,0,1.47,.121,gold)
 for(let j=0;j<12;j++)orb(hoop,star,1.47*cos(j*PI/6),1.47*sin(j*PI/6),.12,.086)
 bake(frame)
 const lever=group(parent,x,.77,z)
 cyl(lever,gold,0,.34,0,.064,.092,.69)
 orb(lever,0xd44423,0,.7,0,.21)
 const rim=ring(parent,0,1.86,-1.29,1.29,.055,star)
 rim.rotation.x=-.92
 const carriage=group(parent,0,1.86,-1.41)
 carriage.rotation.x=-.92
 const disc=group(carriage,0,0,.13)
 orb(disc,star,0,0,0,.51)
 for(let j=0;j<10;j++){
  const ray=group(disc)
  ray.rotation.z=j*PI/5
  orb(ray,0xff9822,0,.63,0,.16,.29,.14,true)
 }
 bake(disc)
 // One lamp above the hoop for each catch.
 const tally=Array.from({length:catches},(_,j)=>orb(parent,ink,(j-1)*.62,3.72,-1.41,.17))
 const unlit=tally[0].material
 return (p,t)=>{
  disc.position.x=p.solved?0:sunX(t)
  disc.rotation.z=t*.49
  // The lit ring marks the catch zone, so it shrinks as the window narrows.
  const width=sunWindow(p)
  rim.scale.setScalar(p.solved?1:width/1.22)
  rim.visible=p.solved||aligned(t,width)
  lever.rotation.x=rim.visible?-.59:.47
  lever.children[1].material=rim.visible?moon:pink
  tally.forEach((m,j)=>m.material=p.solved||j<p.values[0]?star:unlit)
 }
}

function brassKey(parent){
 const key=group(parent)
 ring(key,0,.48,0,.34,.107,gold)
 box(key,gold,0,-.25,0,.17,1.11,.17)
 for(const y of [-.71,-.39])box(key,star,.13,y,0,.39,.16,.17)
 return bake(key)
}

// The keeper and shackle travel with the actual moving grille. Turn the
// same brass key the player found, then release the shackle before lifting.
export function doorLock(bars){
 const lock=group(bars,0,2.68,.43)
 lock.name='Buried Key lock'
 const body=group(lock)
 box(body,brass,0,0,0,1.61,1.43,.41)
 box(body,gold,0,0,.19,1.45,1.27,.17)
 for(const x of [-.59,.59])for(const y of [-.48,.48])orb(body,star,x,y,.3,.064)
 orb(body,ink,0,.1,.29,.217,.217,.052)
 box(body,ink,0,-.135,.298,.202,.403,.071)
 bake(body)
 const bail=group(lock)
 ring(bail,0,.93,0,.493,.129,gold)
 for(const x of [-.493,.493])cyl(bail,brass,x,.74,0,.138,.138,.6)
 bake(bail)
 const pivot=group(lock,0,.1,.31),key=brassKey(pivot)
 key.rotation.x=PI/2
 return u=>{
  pivot.visible=u>0&&u<.96
  pivot.position.z=1.92-.94*MathUtils.smoothstep(u,0,.36)
  pivot.rotation.z=-PI/2*MathUtils.smoothstep(u,.32,.67)
  pivot.rotation.y=.58*(1-MathUtils.smoothstep(u,.08,.39))
  bail.position.y=.32*MathUtils.smoothstep(u,.63,.84)
  bail.position.x=.57*MathUtils.smoothstep(u,.74,1)
  bail.rotation.y=1.03*MathUtils.smoothstep(u,.74,1)
 }
}

function key(parent,sites){
 const [[x,z]]=sites
 const stone=group(parent,x,0,z)
 stone.name='Cracked rock'
 orb(stone,0x6c5260,0,.78,0,1.36,1.42,1.22)
 const crack=[[-.27,2.05,.39],[.17,1.68,.91],[-.31,1.15,1.17],[.12,.83,1.23],[-.45,.43,1.1]]
 for(let j=1;j<crack.length;j++)limb(stone,star,crack[j-1],crack[j],.059)
 for(let i=0;i<4;i++)crackle(stone,i)
 bake(stone)
 const key=brassKey(parent)
 key.name='Loose brass key'
 key.position.set(x,1,z)
 return (p,t)=>{
  stone.visible=!p.values[0]&&!p.solved
  key.visible=p.values[0]===1&&!p.solved
  key.rotation.x=-1
  key.rotation.z=.42*sin(t)
 }
}
function crackle(stone,j){
 const side=group(stone,0,.82,0)
 side.rotation.y=(j+1)*PI*.4
 limb(side,star,[.13,.74,1.02],[-.19,.15,1.18],.045)
 limb(side,star,[-.19,.15,1.18],[.08,-.31,1.16],.045)
}

function moth(parent,sites){
 const [[x,z],[a,b]]=sites
 const lampstand=group(parent)
 stand(lampstand,x,z,.55,1.18)
 cyl(lampstand,star,x,1.6,z,.36,.36,.74,8)
 for(let j=0;j<6;j++)cyl(lampstand,brass,x+.36*sin(j*PI/3),1.61,z+.36*cos(j*PI/3),.036,.036,.79)
 cyl(lampstand,ink,x,2.09,z,.08,.57,.39,8)
 cyl(lampstand,jade,a,.47,b,.14,.21,.96)
 for(const s of [-1,1])orb(lampstand,jade,a+s*.44,.37,b,.69,.17,.36).rotation.z=.42*s
 bake(lampstand)
 const bud=flower(parent,a,1,b)
 const bug=group(parent)
 orb(bug,cream,0,0,0,.14,.32,.13)
 const wings=[-1,1].map(s=>{
  const w=group(bug)
  orb(w,moon,s*.34,.17,0,.38,.27,.09).rotation.z=s*.51
  orb(w,pink,s*.26,-.19,0,.24,.22,.073)
  orb(w,cream,s*.46,.23,.07,.11)
  limb(w,gold,[0,.23,0],[s*.16,.51,0],.023)
  return bake(w)
 })
 return (p,t)=>{
  bud.rotation.y=sin(t)*.21
  bug.position.set(p.solved?a:p.moth?.x??x,(p.solved?1.62:p.moth?2.54:2.98)+.14*sin(t*3),p.solved?b:p.moth?.z??z)
  wings[0].rotation.y=sin(t*11)*.86
  wings[1].rotation.y=-wings[0].rotation.y
 }
}

function moons(parent,sites){
 const frame=group(parent)
 const icons=sites.map(([x,z],j)=>{
  stand(frame,x,z,.86,.58)
  const disk=group(parent,x,1.64,z)
  orb(disk,ink,0,0,0,.963,.963,.119)
  ring(disk,0,0,0,.964,.063,gold)
  // The terminator grows from a thin crescent to the entire lunar disc.
  const shape=new Shape()
  shape.absarc(0,0,.84,-PI/2,PI/2,false)
  for(let k=0;k<=32;k++){
   const angle=PI*k/32
   shape.lineTo([.55,0,-.53,-.84][j]*sin(angle),.84*cos(angle))
  }
  const face=mesh(disk,new ShapeGeometry(shape),cream,0,0,.134)
  const reverse=mesh(disk,face.geometry,cream,0,0,-.134)
  reverse.rotation.y=PI
  disk.rotation.x=-1.03
  return bake(disk)
 })
 for(const s of [-1,1])limb(frame,gold,[4.9,.08,3.14],[4.1,.08,3.14+.41*s],.064)
 limb(frame,gold,[-4.9,.08,3.14],[4.9,.08,3.14],.054)
 bake(frame)
 return (p,t)=>icons.forEach((m,j)=>{
  const i=p.solved?j:p.values.indexOf(j)
  m.position.x=sites[i][0]
  m.position.y=p.selected===i?2.47+.11*sin(4*t):1.64
 })
}

function roots(parent,sites){
 const bed=group(parent)
 for(let j=0;j<6;j++)orb(bed,j%2?jade:0x71be6d,.62*sin(j*PI/3),.14,-2+.62*cos(j*PI/3),.39,.17,.83).rotation.y=j*PI/3
 bake(bed)
 const bud=flower(parent,0,.51,-2)
 const paths=[
  [[-4.2,3],[-5.2,1],[-3.7,-.46],[-2.8,-2.1]],
  [[0,3],[-1.6,2.1],[0,1],[1.26,1.84],[.64,2.75]],
  [[4.2,3],[3,2.13],[3.58,.47],[2.3,-.58],[1,-.55],[0,-2]]
 ]
 const vines=paths.map((path,j)=>{
  const vine=group(parent)
  const [x,z]=sites[j]
  orb(vine,0x863759,x,.36,z,.67,.55,.6)
  for(let k=0;k<5;k++)orb(vine,0xfeac82,x+.42*sin(k*1.25),.76,z+.42*cos(k*1.25),.092,.34,.12,true)
  for(let k=1;k<path.length;k++){
   const [a,b]=path[k-1],[c,d]=path[k]
   limb(vine,0x3f8445,[a,.2,b],[c,.2,d],.183)
   orb(vine,0x3f8445,c,.2,d,.18)
   orb(vine,0x9edd65,(a+c)/2+.17,.33,(b+d)/2,.41,.088,.224).rotation.y=k
   orb(vine,rose,(a+c)/2,.49,(b+d)/2,.093,.27,.11,true)
  }
  if(j===livingRoot)for(let k=0;k<3;k++)ring(vine,0,.51+.27*k,-2,.64-.08*k,.078,jade).rotation.x=PI/2
  return bake(vine)
 })
 return p=>{
  bud.scale.setScalar(p.solved?1.33:.52)
  vines.forEach((v,i)=>v.visible=!p.solved&&!p.values[i])
 }
}

function frogs(parent,sites){
 const pond=group(parent)
 orb(pond,0x227477,0,.025,.6,8.5,.089,2.13)
 const frogs=sites.map(([x,z])=>{
  cyl(pond,0x75bf50,x,.158,z,1.12,1.15,.116,22)
  for(let k=0;k<8;k++)limb(pond,jade,[x,.219,z],[x+.97*cos(k*PI/4),.219,z+.97*sin(k*PI/4)],.023)
  const f=group(parent,x,.23,z)
  orb(f,0x86d955,0,.51,0,.59,.53,.53)
  orb(f,0xffefac,0,.45,.17,.45,.39,.42)
  orb(f,0x86d955,0,.89,0,.71,.47,.56)
  for(const s of [-1,1]){
   orb(f,0x418e47,s*.53,.23,0,.34,.21,.392)
   orb(f,cream,.34*s,1.24,.18,.248)
   orb(f,ink,.34*s,1.27,.33,.163)
   orb(f,cream,.34*s-.04,1.34,.466,.056)
   orb(f,rose,.42*s,.86,.44,.112,.06,.038)
   limb(f,ink,[0,.79,.555],[.186*s,.849,.534],.026)
  }
  return bake(f)
 })
 bake(pond)
 return (p,t)=>frogs.forEach((f,i)=>{
  f.visible=p.solved?i===(p.leap?.to??p.values.indexOf(1)):!!p.values[i]
  const u=p.leap?.to===i?MathUtils.smoothstep(t-p.leap.at,0,.5):1
  f.position.y=.25+.047*sin(t*3+i)+1.77*sin(u*PI)
  f.position.x=MathUtils.lerp(sites[p.leap?.from??i][0],sites[i][0],u)
 })
}

function spire(parent,sites){
 const posts=group(parent)
 sites.forEach(([x,z],j)=>{
  stand(posts,x,z,1.16,.35)
  cyl(posts,ice,x,1.29,z,.124,.191,2.22)
  if(j===2)for(let k=0;k<3;k++)orb(posts,star,x,2.64,z,.137,.6,.18,true).rotation.z=k*PI/3
  else orb(posts,ice,x,2.48,z,.22,.36,.22,true)
 })
 bake(posts)
 // Four rings, smallest first. Keep the widest inside the post's base.
 const hoops=[cream,moon,0x6283da,0x3b4fa8].map((c,j)=>{
  const hoop=group(parent)
  ring(hoop,0,0,0,.36+.23*j,.18,c).rotation.x=PI/2
  ring(hoop,0,.12,0,.47+.23*j,.03,gold).rotation.x=PI/2
  return bake(hoop)
 })
 return p=>hoops.forEach((h,i)=>{
  const j=p.solved?2:p.values[i]
  let below=0
  for(let k=i+1;k<hoops.length;k++)if(p.solved||p.values[k]===j)below++
  const raised=p.selected===j&&p.values.indexOf(j)===i
  h.position.set(sites[j][0],raised?3.26:.6+.41*below,sites[j][1])
 })
}

function prism(parent,sites){
 const mount=group(parent)
 stand(mount,0,-1.85,.85,.72)
 const crystal=orb(parent,moon,0,1.97,-1.85,1.11,1.44,1.11,true)
 const sources=sites.map(([x,z],i)=>{
  stand(mount,x,z,.654,.93)
  const badge=group(mount,x,.97,z)
  const c=hues[1<<i]
  if(i===0)cyl(badge,c,0,.43,0,0,.52,.92,3)
  else box(badge,c,0,.51,0,.7,.7,.43).rotation.z=(i-1)*PI/4
  badge.rotation.x=-.82
  return limb(parent,c,[x,1.47,z],[0,1.96,-1.85],.062)
 })
 bake(mount)
 return (p,t)=>{
  const mix=p.solved?5:lightMix(p)
  sources.forEach((m,j)=>m.visible=!!(mix&(1<<j)))
  crystal.material=hues[mix]
  crystal.rotation.y=t*.7
  crystal.position.y=2+.14*sin(t*2)
 }
}

const builders={sun,key,moth,moons,roots,frogs,spire,prism}
export function challengeRoom(parent,area,side){
 const {kind,sites}=challenges[area][side]
 const draw=builders[kind](parent,sites)
 return (trial,t)=>draw(trial.challenges[side],t)
}
