import {MathUtils,MeshStandardMaterial,Vector3} from 'three'
import {group,orb,box,limb,pi,cos,sin} from '../../../world.js'
import {fruitTrees,fruitBushes,harvestCycle,produceCounter,treeSide} from '../../gameplay/neighbors.js'
import {turntable} from './display.js'
import {batch} from '../../rendering/batch.js'
import {ground} from '../../../game.js'

const finish=new MeshStandardMaterial({vertexColors:true,roughness:.58})
const bake=g=>batch(g,()=>finish)
const bark=0x844630,wood=0xc1793c,leaf=0x559a35
// Stagger the fruit on two low boughs within reach of Bram's right hand.
const spots=[
 [.244,1.69,-.749],[.492,1.919,-.753],[.736,1.722,-.727],
 [.235,1.49,-.956],[.493,1.737,-.953],[.699,1.518,-.915]
].map(p=>new Vector3(...p))
const pickTime=1.86
export function pickingPose(time){
 const t=time%harvestCycle,i=Math.floor(t/pickTime),age=t-i*pickTime
 if(i>=spots.length)return 0
 const lift=MathUtils.smoothstep(age,.08,.63)*(1-MathUtils.smoothstep(age,.76,1.36))
 return lift*(i>=3?1:.32+.68*MathUtils.smoothstep(spots[i].y,1.68,1.92))
}
function produce(p,x,y,z,kind){
 const fruit=group(p,x,y,z)
 const tint=[0xe13328,0xff8923,0xbacf40][kind]
 orb(fruit,tint,0,0,0,.119,.115,.114)
 if(kind===2)orb(fruit,tint,0,.083,0,.079,.102,.078)
 const top=kind===2?.21:.15
 limb(fruit,bark,[0,.094,0],[.02,top,0],.012)
 orb(fruit,leaf,.062,top-.016,0,.075,.025,.046).rotation.z=.33
 return fruit
}
function tree(p,x,z,kind){
 const crown=group(p,x,ground(x,z),z)
 // The picking bough stays within Bram's reach. Lift the rest above passing heads.
 limb(crown,bark,[0,-.25,0],[.12,3.66,0],.326,.128,14)
 for(let j=0;j<10;j++){
  const a=j*2.4,u=sin(a),v=cos(a),h=3.8+j*.1
  limb(crown,bark,[.07,2.41+j*.086,0],[u,h,v],.129,.048)
  orb(crown,j%2?0x438634:0x629e31,u*.88,h,v*.88,1.046,.712,.927)
  for(let k=0;k<12;k++){
   const angle=a+1.62*sin(k*6.85)
   const b=group(crown,.88*u+.898*sin(angle),h+.29*cos(k*2),.88*v+.829*cos(angle))
   b.rotation.y=angle
   for(const s of [-1,1])orb(b,k%2?0x83b933:0x559b43,.108*s,0,0,.128,.246,.061).rotation.z=-s*.61
   if(k%5===0)produce(b,0,-.318,.018,kind)
  }
 }
 orb(crown,0x88af35,0,4.9,0,1.44,.935,1.39)
}
function crate(g){
 box(g,bark,0,0,0,.89,.051,.617)
 for(const s of [-1,1]){
  for(const v of [-1,1])box(g,bark,.401*s,.164,.269*v,.073,.354,.072)
  for(const y of [.076,.215]){
   box(g,wood,0,y,.298*s,.91,.109,.044)
   box(g,wood,.429*s,y,0,.042,.109,.605)
   for(const v of [-1,1])orb(g,0xf2c370,.4*v,y,.323*s,.015)
  }
 }
}
export function orchard(scene,studio=false){
 const trees=group(scene)
 // Each crown has its own bounds. Looking up the street should not
 // draw all three trees just because one low branch is in view.
 if(!studio)fruitTrees.forEach(([x,z],kind)=>{
  const crown=group(scene)
  tree(crown,x,z,kind)
  batch(crown,()=>finish,false,10)
 })
 const crops=fruitTrees.map(([x,z],row)=>{
  const side=treeSide(z),a=x+side*.27,b=z-side*1.57
  const branch=group(scene,a,ground(a,b),b)
  branch.rotation.y=side===1?pi:0
  // Keep only the low apple bough beside Bram in the studio.
  if(studio&&row>0)return []
  const stem=studio?[a-1.09,branch.position.y+2.32,b+.83]:[x,ground(x,z)+2.33,z]
  if(studio){
   limb(trees,bark,[stem[0],branch.position.y,stem[2]],stem,.12,.065)
   for(let j=0;j<5;j++)orb(trees,leaf,stem[0]+.23*sin(j*2),stem[1]+.23+.11*cos(j),stem[2]+.15*cos(j*2),.3,.27,.27)
  }
  return spots.map((p,i)=>{
   const tip=[a-side*p.x,branch.position.y+p.y+(row===2?.21:.15),b-side*p.z]
   limb(trees,bark,stem,tip,.067,.024)
   orb(trees,leaf,tip[0]+.105,tip[1],tip[2],.159,.05,.074).rotation.z=.45
   const fruit=produce(branch,...p,row)
   fruit.name='Branch '+row+' fruit '+i
   bake(fruit)
   return fruit
  })
 })
 if(!studio)for(const [x,z] of fruitBushes){
  const bush=group(trees,x,ground(x,z),z)
  for(let j=0;j<8;j++){
   const a=j*2.4
   orb(bush,j%2?0x387840:0x659c36,.39*sin(a),.34+.13*cos(j),.38*cos(a),.434,.431,.36)
   for(let k=-1;k<=1;k++)orb(bush,0xbb244d,.65*sin(a)+k*.069,.606+.096*cos(k*3),.65*cos(a),.065)
  }
 }
 batch(trees,()=>finish,false,10)
 const [cx,cz]=produceCounter
 const counter=group(scene,cx,ground(cx,cz)+.861,cz)
 counter.visible=!studio
 counter.rotation.y=pi/2
 const delivery=group(counter)
 delivery.name='Delivered fruit'
 crate(delivery)
 bake(delivery)
 delivery.visible=false
 const display=turntable(counter,'Produce stand',.916,0,0,0,.91,.396,.36)
 const tray=group(display.tray)
 box(tray,wood,0,0,0,.877,.044,.65)
 for(const s of [-1,1]){
  box(tray,bark,.423*s,.064,0,.035,.143,.64)
  box(tray,bark,0,.064,.31*s,.864,.143,.035)
 }
 bake(tray)
 const empty=tray.clone()
 display.tray.parent.add(empty)
 empty.position.z=-.36
 const slots=spots.map((_,i)=>new Vector3(.257*(i%3-1),.203,-.13+.26*Math.floor(i/3)))
 // The counter and the carry animation reuse the same meshes as the trees.
 function movable(parent,p){
  const item=group(parent,...p)
  for(let kind=0;kind<fruitTrees.length;kind++)bake(produce(item,0,0,0,kind))
  return item
 }
 const sorted=slots.map((p,i)=>{
  const item=movable(counter,p)
  item.name='Market fruit '+i
  item.visible=false
  return item
 })
 return (tools,left,right)=>{
  const boxPivot=group(tools)
  boxPivot.name='Fruit crate'
  crate(boxPivot)
  bake(boxPivot)
  const fruit=spots.map((p,i)=>{
   const item=movable(tools,p)
   item.name='Picked fruit '+i
   return item
  })
  const cloth=group(tools)
  box(cloth,0xfbe9ba,0,0,0,.22,.037,.186)
  box(cloth,0x477142,0,.021,.054,.218,.007,.026)
  bake(cloth)
  const grip=new Vector3(),target=new Vector3(),release=new Vector3(),polish=new Vector3(.32,.534,-.043)
  const aboveRim=new Vector3(.5,1.39,-.445)
  return (time,resident)=>{
   const t=resident.time%harvestCycle,row=Math.floor(resident.time/harvestCycle)%fruitTrees.length
   if(studio)trees.visible=t<12
   const ease=(a,b)=>MathUtils.smoothstep(t,a,b)
   display.turn(ease(50,52.3))
   const ready=ease(11.4,12.2)-ease(57.17,58)
   const place=ease(21.76,22.63)-ease(45.66,46.65)
   boxPivot.position.set(-.146*(1-ready),.927+.134*ready-.20*place,-.623-.068*ready+.041*place)
   delivery.visible=t>=22.63&&t<45.66
   boxPivot.visible=!delivery.visible
   left(boxPivot.position.x-.449,boxPivot.position.y+.16,boxPivot.position.z)
   let free=1
   cloth.visible=false
   fruit.forEach((item,i)=>{
    const pick=i*pickTime,reach=ease(pick,pick+.63),lower=ease(pick+.72,pick+1.31)
    crops.forEach((crop,kind)=>{
     if(crop[i])crop[i].visible=kind>row||kind===row&&t<pick+.72||row===crops.length-1&&t>=45
     item.children[kind].visible=sorted[i].children[kind].visible=kind===row
    })
    item.visible=t>=pick+.72&&t<22.63
    target.copy(slots[i]).add(boxPivot.position)
    // Release above the rim, then let the fruit fall into the crate.
    // Reaching all the way to the far slots would pull his elbow straight.
    release.set(Math.max(-.152,target.x),target.y+.362,Math.max(-.648,target.z))
    item.position.copy(spots[i]).lerp(release,lower)
    item.position.y+=.057*sin(lower*pi)
    if(t>=pick&&t<pick+pickTime){
     // Pass over the near corner on the way to the next fruit.
     free=1-ease(0,.36)+ease(spots.length*pickTime-.29,spots.length*pickTime)
     grip.copy(item.position)
     grip.z+=.108
     grip.y-=.052
     grip.lerp(aboveRim,1-reach+ease(pick+1.31,pick+1.57))
    }
    const fall=MathUtils.clamp((t-pick-1.31)/.27,0,1)
    item.position.x+=(target.x-item.position.x)*fall
    item.position.z+=(target.z-item.position.z)*fall
    item.position.y+=(target.y-item.position.y)*fall*fall
    // Transfer one fruit at a time from the crate to the shallow display.
    const start=24+i*3.3,lift=ease(start+.36,start+1.1),set=ease(start+2,start+2.91)
    const stock=sorted[i]
    stock.visible=t>=22.63
    stock.position.copy(slots[i]).lerp(polish,lift)
    target.copy(slots[i]);target.x+=.916
    target.y=.14
    stock.position.lerp(target,set)
    if(t>=50){
     const a=ease(50,52.3)*pi,u=slots[i].x,v=slots[i].z+.36
     stock.position.x=.916+u*cos(a)+v*sin(a)
     stock.position.z=-.36-u*sin(a)+v*cos(a)
     stock.visible=t<52.3
    }
    stock.position.y+=.133*sin(pi*set)
    const rub=lift*(1-set)
    stock.rotation.z=.53*sin(13*t)*rub
    if(t>=start&&t<start+3.3){
     free=0
     grip.copy(stock.position)
     grip.x+=.103+(resident.z-cz)
     grip.y+=.861
     grip.z-=.614
     grip.lerp(target.set(.421,1.24,-.382),1-ease(start,start+.36)+ease(start+2.91,start+3.3))
     cloth.visible=rub>0
     cloth.position.set(-.287+.27*rub,1.28+.219*rub,-.677+.075*sin(t*13))
     left(cloth.position.x-.086,cloth.position.y+.04,cloth.position.z)
    }
   })
   if(t>=43.8&&t<45.32){
    free=0
    const wipe=sin((t+(resident.idle??0))*4)
    cloth.visible=true
    cloth.position.set(.051+.19*wipe,1.217,-.66)
    grip.copy(cloth.position)
    grip.y+=.075
   }
   const carry=ready*(1-ease(22.63,23.15)+ease(45.32,45.66))
   if(carry)grip.set(.454,boxPivot.position.y+.16,boxPivot.position.z)
   right(...grip,{relax:free*(1-carry)})
   return t<11.4?.135*sin(t*2*pi/pickTime):-.12
  }
 }
}
