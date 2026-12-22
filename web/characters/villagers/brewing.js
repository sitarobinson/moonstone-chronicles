import {dropMaterial} from '../../rendering/water.js'
import {
 Color,LatheGeometry,MathUtils,MeshPhysicalMaterial,MeshStandardMaterial,SphereGeometry,
 TorusGeometry,Vector2,Vector3
} from 'three'
import {group,mesh,orb,box,cyl,limb,pi,sin,cos} from '../../../world.js'
import {world} from '../../gameplay/sites.js'
import {ground} from '../../../game.js'
import {bringCanInside,canStoredAt,gardenCycle,shelfSize,potionSlot,shelfTime,cabinet,shelfHeight} from '../../gameplay/neighbors.js'
import {receivingHands} from '../heroes.js'
import {batch} from '../../rendering/batch.js'
import {worktable} from './display.js'

const mint=0x54ba46,jade=0x176a63,gold=0xffc047,cream=0xffebc9
const finish=new MeshStandardMaterial({vertexColors:true,roughness:.46})
const bake=g=>batch(g,()=>finish)
const globe=new SphereGeometry(1,24,16)
const glass=new MeshPhysicalMaterial({color:0xcbffff,transparent:true,opacity:.29,roughness:.17,depthWrite:false})
function potionBottle(parent,color=0xe61e36){
 const bottle=group(parent)
 mesh(bottle,globe,glass,0,.174,0).scale.set(.18,.185,.18)
 cyl(bottle,glass,0,.372,0,.086,.074,.16,20)
 cyl(bottle,gold,0,.447,0,.102,.102,.041,20)
 const potion=mesh(bottle,globe,color,0,.173,0)
 potion.scale.set(.162,.169,.162)
 const cork=cyl(bottle,0x955534,0,.51,0,.074,.066,.113,18)
 return {bottle,potion,cork}
}
// Both sets of shelves, their rails and all the bottles turn on one spindle.
function bookcase(scene){
 const {x,z,halfDepth,halfWidth}=cabinet
 const pivot=group(scene,x,ground(x,z),z)
 pivot.name='Wildmint bookcase'
 const frame=group(pivot),width=2*halfWidth,depth=2*halfDepth
 const wood=0x784531,edge=0xb16e3b
 cyl(frame,wood,0,.114,0,.85,.9,.226,48)
 cyl(frame,gold,0,.167,0,.87,.87,.035,48)
 box(frame,0x22534c,0,1.58,0,width,2.74,.048)
 for(const side of [-1,1]){
  box(frame,wood,side*(halfWidth-.044),1.59,0,.088,2.78,depth)
  for(const face of [-1,1]){
   box(frame,edge,side*(halfWidth-.044),1.56,face*halfDepth,.1,2.73,.053)
   for(const y of [.38,2.87])orb(frame,gold,side*(halfWidth-.044),y,face*halfDepth,.045)
  }
 }
 for(let row=0;row<=4;row++){
  const y=shelfHeight(row)
  box(frame,wood,0,y-.04,0,width,.08,depth)
  for(const side of [-1,1])box(frame,edge,0,y-.038,side*halfDepth,width,.055,.02)
 }
 for(const y of [.29,2.96]){
  box(frame,wood,0,y,0,width+.074,.146,depth+.06)
  box(frame,gold,0,y,0,width+.085,.023,depth+.072)
 }
 bake(frame)
 const faces=[0,1].map(side=>{
  const face=group(pivot)
  face.rotation.y=pi*side
  // The top row holds decorative infusions, above Fern's reach.
  for(const [i,color] of (side?[0x886cee,0x13bfbb]:[0xefa428,0x42c3a2,0x934acf]).entries()){
   const tonic=potionBottle(face,color).bottle
   tonic.position.set((side?.61:-.65)+(side?-.53:.54)*i,shelfHeight(3),i%2?.59:.23)
   tonic.scale.setScalar(.86)
  }
  return Array.from({length:shelfSize},(_,i)=>{
   const spot=potionSlot(i),stocked=potionBottle(face).bottle
   stocked.position.set(spot.z-z,spot.y,x-spot.x)
   stocked.scale.setScalar(.91)
   stocked.name=(side?'Reverse potion ':'Shelf potion ')+i
   return stocked
  })
 })
 return (fern,t)=>{
  const turn=fern.stock===shelfSize?MathUtils.smoothstep(t,56.6,58):0
  const angle=turn*pi
  pivot.rotation.y=-pi/2+fern.side*pi+angle
  // Slide out from the wall while the corners sweep past it.
  const a=Math.abs(cos(angle)),b=sin(angle)
  pivot.position.x=Math.min(x,13.86-(halfDepth*a+halfWidth*b))
  pivot.position.z=Math.min(z,7.46-(halfWidth*a+halfDepth*b))
  faces.forEach((slots,side)=>{
   const count=side===fern.side?fern.stock:3
   slots.forEach((bottle,i)=>bottle.visible=i<count)
  })
 }
}
function herbs(p){
 const bunch=group(p)
 for(let j=-2;j<=2;j++){
  const x=.083*j,h=.32+.075*cos(j*3),z=.109*sin(j*2)
  limb(bunch,0x27773b,[0,0,0],[x,h,z],.014)
  for(const s of [-1,1]){
   const leaf=orb(bunch,s===1?mint:0x278854,x*.69+.053*s,h*.71,z,.052,.118,.037)
   leaf.rotation.z=-s*.78
  }
  for(let i=0;i<4;i++)orb(bunch,0xbb86ff,x+.042*sin(i*pi/2),h,z+.042*cos(i*pi/2),.045)
  orb(bunch,gold,x,h+.021,z,.035)
 }
 bake(bunch)
 return bunch
}
// Stay low between setting the can down and gathering the wildmint.
// The return reach starts before the can leaves the ground.
export function gardenPose(time,sale,slot=3,packing){
 if(!sale&&packing!==undefined){
  const put=MathUtils.smoothstep(packing,11.1,canStoredAt)
  const grip=1-MathUtils.smoothstep(packing,canStoredAt,12.8)
  const bend=put*(1-MathUtils.smoothstep(packing,canStoredAt,13))
  return {put,grip,bend,lean:.105*bend,gather:0,gardening:true}
 }
 const t=time%gardenCycle,ease=(a,b)=>MathUtils.smoothstep(t,a,b)
 if(sale||t>=51&&t<58){
  const trip=sale?sale.trip:t-51
  const atShelf=1-MathUtils.smoothstep(Math.abs(trip-3.5),0,.46)
  const low=potionSlot(sale?.slot??slot).y<.6
  return {put:1,gather:1,grip:0,bend:low?.56*atShelf:0,gardening:true}
 }
 const put=ease(24,25)-ease(72,73)
 const gather=ease(25.91,27.44)
 const grip=ease(71,71.9)+1-ease(25.12,25.8)
 const bend=ease(23.93,24.95)-gather+ease(70.92,71.91)-ease(72.04,73)
 return {put,gather,grip,bend,gardening:t<40||t>=50.7,lean:bend*(.105*grip-.055*(1-grip))}
}
export function brewing(scene,character,root,left,right,studio=false){
 const can=group(root)
 cyl(can,0x419eb3,0,0,0,.165,.194,.31,20)
 for(const h of [-.14,.141])cyl(can,gold,0,h,0,.196,.196,.029,20)
 mesh(can,new TorusGeometry(.141,.026,8,24),gold,.198,0,0)
 limb(can,0x419eb3,[-.12,-.096,0],[-.434,.182,0],.067,.033)
 orb(can,gold,-.434,.182,0,.078,.052,.069)
 bake(can)
 const bead=new SphereGeometry(1,8,6)
 const drops=Array.from({length:9},()=>{
  const drop=mesh(root,bead,dropMaterial)
  drop.castShadow=drop.receiveShadow=false
  return drop
 })
 const garden=group(scene,4.5,ground(4.5,1.85),1.85)
 garden.scale.setScalar(.91)
 garden.rotation.y=pi
 can.name='Carried watering can'
 const parked=can.clone()
 parked.name='Garden watering can'
 garden.add(parked)
 parked.position.set(.52,.185,-.49)
 const sprigs=herbs(garden)
 sprigs.name='Wildmint patch'
 sprigs.position.set(-.39,.046,-.526)
 const bundle=herbs(root)
 bundle.name='Gathered wildmint'
 // Everything on the counter stays in the shop when Fern leaves.
 const desk=group(scene,10.88,ground(10.88,2.09),2.09)
 desk.scale.setScalar(.91)
 const stored=can.clone()
 stored.name='Indoor watering can'
 const end=bringCanInside(canStoredAt)
 stored.position.copy(parked.position)
 stored.position.z+=(end.z-desk.position.z)/.91
 desk.add(stored)
 if(studio)worktable(desk,1.044,-.78,1.9,.89)
 const mortar=group(desk)
 mortar.name='Mortar'
 const profile=[[0,0],[.182,0],[.268,.123],[.294,.322],[.245,.322],[.207,.163],[0,.09]]
 mesh(mortar,new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),32),jade)
 cyl(mortar,gold,0,.061,0,.234,.234,.026,32)
 mesh(mortar,new TorusGeometry(.273,.027,10,36),gold,0,.32,0).rotation.x=pi/2
 bake(mortar)
 const pulp=orb(mortar,mint,0,.212,0,.225,.05,.225)
 const pestle=group(desk)
 pestle.name='Pestle'
 limb(pestle,cream,[0,0,0],[0,.49,0],.093,.049,18)
 orb(pestle,cream,0,0,0,.097)
 cyl(pestle,gold,0,.412,0,.063,.063,.055)
 bake(pestle)
 const {bottle,potion,cork}=potionBottle(desk)
 bottle.position.set(.414,1.044,-.718)
 potion.name='Wildmint potion'
 // Keep the transparent glass out of the opaque cottage mesh batch.
 if(!studio)for(const [j,color] of [0xa346eb,0x39d4ad,0xffab22].entries()){
  const [x,z]=world(1,2.47+(j-1)*.52,1.33+j*.236)
  const tonic=potionBottle(desk,color).bottle
  tonic.position.set((x-desk.position.x)/.91,(.615+j*.48)/.91,(z-desk.position.z)/.91)
  tonic.scale.setScalar(.82)
 }
 const showStock=studio?null:bookcase(scene)
 // The first-person handoff uses the same gloves as the walking rig.
 const pairs=new Map()
 let hands=[]
 const carried=bottle.clone()
 carried.name='Carried potion'
 carried.children.forEach(part=>part.name='')
 root.add(carried)
 const stream=cyl(desk,0xff58a4,.414,1.626,-.718,.026,.032,.29)
 stream.name='Potion stream'
 const tip=new Vector3()
 // The parked tools outlive Fern's rig when the village goes to bed.
 function update(_,resident,pose){
  const packing=resident.packing!==undefined
  const t=packing?0:resident.time%gardenCycle,ease=(a,b)=>MathUtils.smoothstep(t,a,b)
  if(studio){
   garden.visible=t<40
   desk.visible=t>=40
  }
  const pouring=resident.pour
  const {put,gather,grip,bend}=pose
  can.visible=!resident.sale&&put<1
  parked.visible=!packing&&!can.visible
  can.position.set(.036+.093*sin(t*2),.95+.18*pouring,-.59).lerp(parked.position,put)
  can.rotation.z=(.14+.94*pouring)*(1-put)
  tip.set(-.434,.182,0).applyQuaternion(can.quaternion).add(can.position)
  drops.forEach((drop,j)=>{
   const u=(t*1.8+j/9)%1
   drop.visible=!resident.sale&&pouring>.62
   drop.scale.set(.022,.025+.039*u,.022)
   drop.position.set(tip.x-.17*u+.041*sin(j*9),tip.y-(tip.y-.28)*u*u,tip.z-.11*u+.085*u*sin(j*2))
  })
  const add=ease(40,41.32)
  sprigs.visible=t<25.91||t>=46
  sprigs.scale.setScalar(t<25.91?1:ease(46,61))
  bundle.visible=t>=25.91&&t<41.45
  bundle.position.copy(sprigs.position).lerp(tip.set(-.265,1.09,-.624),gather)
  bundle.position.lerp(tip.set(-.121,1.27,-.717),add)
  bundle.position.y+=.285*sin(add*pi)
  bundle.scale.setScalar(1-ease(41,41.45))
  const grind=ease(41.4,42.26)-ease(45.95,46.73)
  pestle.position.set(-.58+.44*grind,1.142+(.26+.105*sin(t*12))*grind,-.717+.077*cos(t*8)*grind)
  pestle.position.y+=.31*sin(pi*grind)
  pestle.rotation.z=-.289-.15*grind*sin(t*8)
  const lift=ease(46.88,47.85)-ease(49.17,50)
  mortar.position.set(-.124+.317*lift,1.044+.874*lift,-.718)
  mortar.rotation.z=-1.83*lift
  pulp.visible=t>=41&&t<49
  pulp.material.color.setHex(mint).lerp(potionColor,ease(42,46))
  pulp.position.y=.234+.055*grind
  pulp.scale.y=.05*(1-ease(48,49))
  stream.visible=t>=47.83&&t<49.15
  const sale=resident.sale,sold=resident.soldBatch===Math.floor(resident.time/gardenCycle)
  const fill=ease(47.83,49.15)
  const fetch=sale?.fetch
  const trip=fetch?sale.trip:t-51
  const carrying=sale?(!fetch||trip>=3.5):!sold&&t>=50.6&&t<shelfTime
  showStock?.(resident,t)
  bottle.visible=t<50.6&&!sold
  carried.visible=carrying
  for(const hand of hands)hand.visible=false
  potion.visible=fill>0
  potion.scale.y=.169*fill
  potion.position.y=.174-.126*(1-fill)
  cork.visible=fill===1
  if(sale||t>=50&&t<58){
   // Leave the mortar upright during a sale, then resume the paused recipe.
   if(sale){
    mortar.position.set(-.124,1.044,-.718)
    mortar.rotation.z=0
    pestle.position.set(-.58,1.142,-.717)
    stream.visible=bundle.visible=false
   }
   const remaining=sale?sale.duration-sale.elapsed:Infinity
   const reach=sale&&!fetch?0:1-MathUtils.smoothstep(Math.abs(trip-3.5),0,.45)
   const slot=potionSlot(fetch?sale.slot:resident.slot)
   const offer=1-MathUtils.smoothstep(remaining,1.16,1.83)
   const accept=1-MathUtils.smoothstep(remaining,.68,1.04)
   const lower=1-MathUtils.smoothstep(remaining,0,.48)
   const pos=carried.position.set(.34,.96,-.56)
   if(!sale||sale.fresh&&!sale.carrying){
    const lift=sale?MathUtils.smoothstep(sale.elapsed,0,.45):ease(50.6,51)
    pos.lerp(tip.set(.414,1.044,-.718),1-lift)
    pos.y+=.13*sin(pi*lift)
   }else if(!fetch&&!sale.fresh)pos.y-=.38*(1-MathUtils.smoothstep(sale.elapsed,0,.54))
   pos.lerp(tip.set(.32/.91,slot.y/.91,-.68/.91),reach)
   pos.y+=.046*sin(reach*pi)
   pos.lerp(tip.set(.04,1.07,-.81),offer)
   left()
   const grip=carrying?1:Math.max(reach,!sale&&!sold?ease(50,50.6)*(1-ease(50.6,51)):0)
   const hold=grip*(1-accept)
   // Support the high row from underneath, keeping the elbow bent.
   const high=slot.y>1.5?reach:0
   right(.09+pos.x,.25+pos.y-.32*high,pos.z+.15*high,{relax:1-hold})
   if(sale&&offer>0){
    // Keep the bottle full size as it passes from Fern into both gloves.
    pos.z-=accept*.69
    pos.y+=.13*sin(pi*accept)-1.74*lower
    const style=character?.glove??0
    if(!pairs.has(style)){
     const pair=receivingHands(root,style)
     pair.forEach(hand=>{batch(hand);hand.rotation.y=pi})
     pairs.set(style,pair)
    }
    hands=pairs.get(style)
    hands.forEach((hand,i)=>{
     const side=i?1:-1
     hand.visible=true
     hand.position.set(pos.x-side*(.168+.28*(1-offer)),pos.y+.136-1.42*(1-offer),pos.z-.068)
    })
   }
   return -.13
  }
  if(t<41.45||t>=58){
   const reach=t<41.45?ease(25.12,25.91):0
   // Release the supporting hand as the can swings out to Fern's right.
   const support=1-ease(24,24.55)+ease(72.45,73)
   if(reach)left(bundle.position.x,bundle.position.y+.215,bundle.position.z,{relax:1-reach})
   else left(can.position.x-.18,can.position.y-.13,can.position.z,{relax:1-support})
   tip.set(.26,.108,0).applyQuaternion(can.quaternion).add(can.position)
   right(tip.x,tip.y,tip.z,{relax:1-grip})
   return -.074-.096*grip-.17*pouring-.33*bend
  }
  left(mortar.position.x-.248,mortar.position.y+.201,-.68)
  if(t<46.74)right(pestle.position.x-.35*sin(pestle.rotation.z),pestle.position.y+.35,pestle.position.z)
  else right(mortar.position.x+.235,mortar.position.y+.215,-.68)
  return -.287+.16*lift
 }
 update.tools=(resident,closed)=>{
  stored.visible=closed||resident.packing>=canStoredAt
  if(closed||resident.packing!==undefined)parked.visible=false
  if(closed)stream.visible=false
 }
 return update
}
const potionColor=new Color(0xef2032)
