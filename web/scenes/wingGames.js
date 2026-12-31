import {MathUtils} from 'three'
import {group,box,cyl,limb,orb} from '../../world.js'
import {shrine,fruitWeight,iceX,iceZ,iceGoal,iceBlocks,gusts,gustPhase,blowing} from '../gameplay/temples.js'
import {bake,lamp,moon,star} from './materials.js'

const {PI,sin,cos}=Math
const gold=0xf1b853,brass=0x9c5b2b,navy=0x30204c,teal=0x196161
const ice=0x9de8ff,sapphire=0x364983,pink=lamp(0xff7ebb),white=lamp(0xfffbe2)
const colors=[star,moon,pink,white]

function arrow(root,x,z,k,c){
 const a=group(root,x,.27,z)
 a.rotation.y=-k*PI/2
 box(a,c,0,0,0,.15,.065,1.25)
 for(const side of [-1,1])limb(a,c,[0,0,-.65],[side*.48,0,-.16],.091)
}

export function pairs(parent,data){
 const stands=group(parent)
 const cards=data.pads.map(({x,z},j)=>{
  const u=x-shrine
  const setting=group(stands,u,0,z)
  setting.scale.z=2.83/2.43
  cyl(setting,brass,0,.09,0,1.215,1.215,.18,36)
  cyl(setting,navy,0,.186,0,1.105,1.105,.036,36)
  for(let k=0;k<4;k++){
   const a=k*PI/2
   orb(setting,gold,.95*sin(a),.223,.95*cos(a),.082,.048,.143,true).rotation.y=a
  }
  const hidden=group(parent,u,.235,z)
  cyl(hidden,0x9275bd,0,0,0,.579,.64,.079,32)
  orb(hidden,star,-.071,.057,0,.392,.042,.392)
  orb(hidden,0x9275bd,.092,.083,-.055,.358,.044,.358)
  bake(hidden)
  const icon=group(parent,u,1.07,z),id=data.symbols[j],c=colors[id]
  if(id===0){
   for(let k=0;k<4;k++)orb(icon,c,0,0,0,.19,.89,.2,true).rotation.z=k*PI/4
  }else if(id===1){
   orb(icon,c,0,0,0,.64,.92,.48,true)
   orb(icon,white,-.11,.11,.39,.17,.28,.07,true)
  }else if(id===2){
   for(let k=0;k<6;k++){
    const a=k*PI/3
    orb(icon,c,.46*sin(a),.46*cos(a),0,.23,.42,.14).rotation.z=-a
   }
   orb(icon,star,0,0,.08,.27)
  }else{
   cyl(icon,white,0,-.24,0,.22,.28,.7)
   orb(icon,0xcd477e,0,.24,0,.76,.49,.58)
   for(const a of [-1,0,1])orb(icon,star,a*.4,.5-.18*a*a,.45,.1)
  }
  bake(icon)
  return {hidden,icon}
 })
 bake(stands)
 return (state,t)=>cards.forEach(({hidden,icon},j)=>{
  const shown=state.solved||state.turns[j]===1||state.first===j||state.second===j
  hidden.visible=!shown
  icon.visible=shown
  icon.position.y=1.14+.08*sin(3*t+j)
  icon.rotation.y=.38*sin(t+j)
 })
}

export function scales(parent,data){
 const root=group(parent,0,0,-3.45),fixed=group(root)
 cyl(fixed,teal,0,.18,0,1.1,1.44,.36,12)
 cyl(fixed,gold,0,.42,0,1.06,1.11,.13,12)
 cyl(fixed,teal,0,2.15,0,.24,.52,3.64,10)
 for(const y of [.67,3.3,3.66])cyl(fixed,gold,0,y,0,.49,.49,.14,12)
 const beam=group(root,0,3.79,0)
 box(beam,brass,0,0,0,6.56,.29,.38)
 box(beam,gold,0,.12,0,6.67,.1,.43)
 orb(beam,star,0,0,.24,.43,.43,.23,true)
 bake(beam)
 const pans=[-1,1].map(s=>{
  const pan=group(root,3.04*s,0,0)
  cyl(pan,brass,0,.05,0,1.31,1.01,.39,16)
  cyl(pan,gold,0,.29,0,1.39,1.36,.14,16)
  for(let k=0;k<3;k++){
   const a=k*2*PI/3
   limb(pan,gold,[sin(a)*1.33,.33,cos(a)*1.33],[0,2.07,0],.035)
  }
  return bake(pan)
 })
 const loads=data.pads.map(({x,z},j)=>{
  const u=x-shrine,c=[0xff504f,0x91dd3b,0xff982b,0xa765f3,0xff619c][j]
  cyl(fixed,brass,u,.079,z+3.45,1.12,1.22,.15,16)
  cyl(fixed,teal,u,.181,z+3.45,1.05,1.11,.08,16)
  const fruit=group(root)
  for(let n=0;n<data.weights[j];n++){
   const a=n*PI/3
   orb(fruit,c,.22*sin(a),.19+.22*Math.floor(n/3),.22*cos(a),.211)
   orb(fruit,0x49ba40,.22*sin(a)+.11,.4+.22*Math.floor(n/3),.22*cos(a),.13,.037,.07)
   orb(fixed,star,u+(n%3-1)*.4,.244,z+3.45+Math.floor(n/3)*.37,.14,.062,.14)
  }
  const sign=group(root,u,.21,z+2.81)
  arrow(sign,0,0,1,lamp(c))
  return {fruit:bake(fruit),sign:bake(sign)}
 })
 bake(fixed)
 return state=>{
  const diff=8-fruitWeight(state)
  beam.rotation.z=diff*.033
  pans.forEach((pan,i)=>{
   pan.position.y=1.72+(2*i-1)*3.04*sin(beam.rotation.z)
   pan.position.x=(2*i-1)*3.04*cos(beam.rotation.z)
  })
  loads.forEach(({fruit,sign},j)=>{
   const side=state.turns[j]
   fruit.position.copy(pans[side].position)
   fruit.position.x+=.73*sin(j*2*PI/5)
   fruit.position.z+=.73*cos(j*2*PI/5)
   fruit.position.y+=.36
   sign.rotation.y=side?PI:0
  })
 }
}

export function glacier(parent,data){
 const board=group(parent)
 box(board,sapphire,0,.045,-1.51,10.11,.14,10.11)
 // A single sheet of ice. Frost marks the available landing spots
 // and the paired edge marks make each row and column easy to follow.
 box(board,0x89ccf5,0,.15,-1.51,9.84,.16,9.84)
 for(let j=0;j<5;j++)for(const s of [-1,1]){
  orb(board,ice,iceX(j),.232,-1.51+s*4.72,.08,.013,.19,true)
  orb(board,ice,s*4.72,.232,iceZ(5*j),.19,.013,.08,true)
 }
 for(let i=0;i<25;i++){
  const x=iceX(i),z=iceZ(i)
  if(iceBlocks.includes(i)){
   cyl(board,sapphire,x,.32,z,.82,.91,.22,8)
   for(const a of [-1,0,1]){
    const h=a===0?1.02:.6
    orb(board,a?0x477ddd:0x779cff,x+.43*a,.35+h*.57,z+.26*a,h*.58,h,h*.55,true).rotation.z=-a*.31
   }
  }else if(i===iceGoal){
   cyl(board,brass,x,.25,z,.93,.95,.051,16)
   for(let k=0;k<4;k++)orb(board,star,x,.29,z,.19,.031,.83,true).rotation.y=k*PI/4
  }else orb(board,0xc5f0ff,x,.231,z,.141,.012,.141,true)
 }
 data.pads.forEach(({x,z},j)=>{
  cyl(board,brass,x-shrine,.11,z,1.06,1.15,.19,12)
  cyl(board,navy,x-shrine,.214,z,.955,1.03,.053,12)
  arrow(board,x-shrine,z,j,white)
 })
 bake(board)
 const jewel=group(parent)
 orb(jewel,pink,0,0,0,.64,.81,.64,true)
 for(const y of [-.23,.23])cyl(jewel,gold,0,y,0,.51,.51,.067,8)
 bake(jewel)
 return (state,t)=>{
  const move=state.sliding,end=state.solved?iceGoal:move?.to??state.turns[0],from=move?.from??end
  const u=move?MathUtils.smoothstep(t-move.time,0,.58):1
  jewel.position.set(MathUtils.lerp(iceX(from),iceX(end),u),1.21+.09*sin(3*t),MathUtils.lerp(iceZ(from),iceZ(end),u))
  jewel.rotation.y=t+u*PI
 }
}

export function tunnel(parent){
 const fixed=group(parent)
 for(const side of [-1,1]){
  const x=side*3.72
  box(fixed,sapphire,x,.18,0,.54,.36,8.8)
  box(fixed,gold,x,.39,0,.5,.07,8.8)
  const z=side*5.5
  cyl(fixed,gold,x,1.59,z,.053,.1,3.18)
  orb(fixed,star,x,3.24,z,.17,.25,.17,true)
  box(fixed,side===1?0x48dfba:0xffb535,x-side*.63,2.55,z,1.2,.82,.083)
  box(fixed,white,x-side*.63,2.55,z+.058,.38,.38,.05).rotation.z=PI/4
  box(fixed,gold,0,.03,z,6.8,.034,.1)
  arrow(fixed,0,z,0,side===1?moon:star)
 }
 const rows=gusts.map((z,j)=>{
  const dir=j===1?-1:1
  const fan=group(parent,-3.72*dir,1.22,z)
  cyl(fixed,sapphire,fan.position.x,.82,z,.34,.42,1.62)
  orb(fan,star,0,0,0,.28)
  for(let k=0;k<6;k++){
   const a=PI*k/3
   orb(fan,ice,0,.58*cos(a),.58*sin(a),.143,.53,.207,true).rotation.x=a
  }
  bake(fan)
  const stripe=box(parent,moon,0,.071,z,6.87,.03,1.28)
  const wind=group(parent,0,0,z)
  for(let k=0;k<13;k++)orb(wind,white,0,0,0,.64,.028,.037,true)
  return {stripe,fan,wind,dir}
 })
 bake(fixed)
 return (state,t)=>rows.forEach(({stripe,fan,wind,dir},j)=>{
  const phase=gustPhase(t,j),active=!state.solved&&blowing(t,j)
  stripe.material=active?sapphireFinish:!state.solved&&phase>3.24?star:moon
  wind.visible=active
  fan.rotation.x=dir*(Math.floor((t+j*1.23)/3.72)*2*PI*5+Math.min(1,phase/2.07)*2*PI*5)
  if(active)wind.children.forEach((m,k)=>{
   const u=(t*1.6+k*.618)%1
   m.position.set(dir*(u-.5)*6.27,.38+.34*sin(k*2.14)+.14,(k%3-1)*.47)
   m.scale.x=.77*sin(u*PI)
  })
 })
}
const sapphireFinish=lamp(0x4563cb)
