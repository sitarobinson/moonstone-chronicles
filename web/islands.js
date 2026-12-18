import {
 AdditiveBlending,BackSide,BufferGeometry,CircleGeometry,Color,DataTexture,DoubleSide,
 Float32BufferAttribute,Fog,LineSegments,MathUtils,MeshBasicMaterial,MeshStandardMaterial,Points,
 PointsMaterial,RingGeometry,ShaderMaterial,SphereGeometry,TorusGeometry,Vector2,Vector3
} from 'three'
import {sceneCache,releaseScene} from './streaming.ts'
import {group,box,orb,cyl,mesh,limb,sharedPrimitives} from '../world.js'
import {crossings,bankRadius,deckWidth,seedBeds,growingBridge} from './crossings.js'
import {basin,forest,shores,lagoon,lilyPad,bromeliad,passRidges,undergrowth,ridge,mushroom,flower,crystal} from './wilderness.js'
import {height} from './sites.js'
import {borders} from './trailCamera.js'
import {hiddenStar} from './treasures.js'
import {stairs,chamber as buildChamber,grille} from './dungeon.js'
import {doorway} from './doorway.js'
import {batch} from './batch.js'
import {moonstone} from './moonstone.js'
import {templeBeast,orchidWisp} from './templeBeasts.js'
import {bramblecap} from './bramblecap.js'
import {splasher,mistwing} from './splashers.js'
import {origin,joinDistance,gate,trailOffsets,trailheads,boundary,blooms,altar,shrine,flashTime,islands,summit,beacons,keeps,entrance,innerGate,stations,landing,guardianScale,guardianHeight} from './reaches.js'

const {PI,cos,sin}=Math
const gold=0xffc45a,night=0x242043,stone=0x485884,ivory=0xffefc3
const aqua=0x47ffed,pink=0xff68bb,ember=0xff622f
const paint=new MeshStandardMaterial({vertexColors:true})
const glow=new MeshBasicMaterial({vertexColors:true})
const bake=g=>batch(g,m=>m.material.isMeshBasicMaterial?glow:paint)
const lamp=c=>new MeshBasicMaterial({color:c})
const moon=lamp(aqua),fire=lamp(ember),star=lamp(0xffed8b)
function ring(p,c,x,y,z,r,w){
 return mesh(p,new TorusGeometry(r,w,8,48),c,x,y,z)
}
function villageWall(scene){
 const wall=group(scene)
 const {side,north,south,depth}=boundary
 const shades=[0x516485,0x617599,0x66799b,0x495c80]
 // Short courses step up the hillside. Overlap the footings on steep ground.
 function run(x,z,endX,endZ){
  const n=Math.ceil(Math.hypot(endX-x,endZ-z)/1.45)
  const dx=(endX-x)/n,dz=(endZ-z)/n
  for(let i=0;i<n;i++){
   const a=x+dx*(i+.5),b=z+dz*(i+.5),y=height(a,b)
   function block(c,h,w,d){
    box(wall,c,a,y+h,b,dx?Math.abs(dx)+.035:d,w,dz?Math.abs(dz)+.035:d)
   }
   block(night,.6,3.12,depth*1.8)
   for(let j=-1;j<4;j++)block(shades[(i*3+j+5)%4],.21+j*.56,.542,depth*2)
   block(0xa7b4cb,2.24,.18,1.02)
   box(wall,stone,a,y+2.56,b,dx?.76:.81,.5,dz?.76:.81)
   if(i%5===2){
    box(wall,night,a,y+1.06,b,1.1,3.33,1.1)
    box(wall,stone,a,y+2.8,b,1.29,.26,1.29)
    box(wall,gold,a,y+2.96,b,.95,.07,.95)
    orb(wall,star,a,y+3.29,b,.21,.35,.21,true)
   }
  }
 }
 for(const s of [-1,1]){
  run((s<0?trailheads[0]:gate).x+2*s,north,side*s,north)
  run(side*s,north,side*s,south)
  for(const z of [north,south]){
   const x=side*s,y=height(x,z)
   cyl(wall,stone,x,y+1.1,z,1.12,1.27,4.8,12)
   cyl(wall,gold,x,y+3.49,z,1.25,1.25,.14,12)
   cyl(wall,night,x,y+4.43,z,.04,1.55,1.8,12)
   orb(wall,star,x,y+5.4,z,.16)
  }
 }
 run(trailheads[0].x+2,north,gate.x-2,north)
 run(-side,south,side,south)
 bake(wall)
}

// The doorway sits on the movement boundary. The nave extends north behind it.
function sanctuary(parent,i,x,y,z){
 const building=group(parent,x,y,z),shell=group(building)
 const [base,trim]=palettes[i],shine=lights[i]
 const roof=[0xb44832,0x302453,0x195356,0x36598b][i]
 const masonry=[0xffd99c,0x675694,0x569681,0xb6dafa][i]
 box(shell,base,0,2,-7.67,14,8,5.66)
 building.userData.threshold=stairs(shell,i,-.06)
 box(shell,base,0,5,-.7,14,2,1.75)
 for(const s of [-1,1]){
  box(shell,masonry,4.3*s,2,-.82,5.4,8,1.82)
  for(const h of [.26,4.93,5.83]){
   box(shell,base,4.3*s,h,-5.1,5.5,.36,10.8)
   box(shell,gold,4.3*s,h+.18,-5.1,5.6,.08,10.9)
  }
  for(const a of [2,6.55]){
   cyl(shell,base,a*s,2.5,0,.4,.46,5.1,10)
   for(const h of [.35,.72,4.43,4.82])cyl(shell,gold,a*s,h,0,.52,.52,.14,10)
  }
  for(const a of [3.13,4.26,5.39]){
   const h=a===4.26?3.3:2.52
   box(shell,base,s*a,2.58,.14,.92,h,.19)
   box(shell,shine,s*a,2.58,.25,.58,h-.33,.06)
   box(shell,gold,s*a,2.58,.31,.08,h,.09)
   for(const b of [-1,1])box(shell,gold,s*a,2.58+b*h*.24,.31,.72,.08,.09)
  }
  box(shell,base,s*1.79,2,-.68,.42,4,1.68)
 }
 box(shell,gold,0,4.1,.24,4.95,.21,.48)
 // Each region has a different skyline even in silhouette.
 if(i===0){
  box(shell,roof,0,6.24,-5,15,.57,11.9)
  for(let k=0;k<9;k++){
   const radius=5.35*Math.cos(k*PI/18)
   cyl(shell,k%3===0?gold:roof,0,6.65+k*.42,-5,5.35*cos((k+1)*PI/18),radius,.47,32)
  }
  cyl(shell,gold,0,10.8,-5,.07,.58,1.72)
  ring(shell,gold,0,12,-5,.94,.12)
  orb(shell,shine,0,12,-5,.61)
 }else if(i===2){
  for(let k=0;k<6;k++){
   const w=16-k*2
   box(shell,roof,0,6.38+k*.8,-5,w,.88,w*.76)
   box(shell,k%2?gold:trim,0,6.76+k*.8,-5,w+.25,.18,w*.76+.25)
   for(const s of [-1,1])for(let j=0;j<5;j++){
    orb(shell,0x299360,s*(w*.5-.39*j),6.71+k*.8,w*.38-5,.37,.37+.21*sin(j+k),.52)
   }
  }
  for(let j=0;j<9;j++){
   const a=j*PI*2/9
   orb(shell,pink,1.1*sin(a),11,1.1*cos(a)-5,.55,.61,1.4,true).rotation.set(-.52,a,0,'YXZ')
  }
  orb(shell,shine,0,11.5,-5,.78,1.35,.78,true)
 }else{
  for(const s of [-1,0,1]){
   const h=s?6.5:8.4,r=s?2.2:4.2,b=s*5.33,d=s?-1.97:-5
   cyl(shell,masonry,b,(h+5)*.5,d,r*.84,r*.91,h-5,8)
   for(let j=0;j<3;j++){
    const w=r*(1-j*.3)
    cyl(shell,gold,b,h+j*1.35,d,w*1.07,w*1.07,.15)
    if(i===3){
     const tier=group(shell,b,h+j*1.35,d)
     tier.rotation.y=PI/4
     cyl(tier,roof,0,.28,0,w*.92,w*1.37,.5,4)
     cyl(tier,0xebf9ff,0,.91,0,w-r*.32,w*1.36,1.04,4)
    }else cyl(shell,roof,b,h+.74+j*1.35,d,w-r*.36,w*1.07,1.41)
   }
   orb(shell,shine,b,h+4.42,d,.27,.73,.27,true)
   if(s&&i===1){
    limb(shell,gold,[b,h,0],[b,4,.48],.052)
    orb(shell,shine,b,3.56,.48,.4,.77,.4,true)
   }
   if(i===3)for(let j=-3;j<=3;j++)orb(shell,moon,b+j*.44,6,d+r*.92,.22,.66+.39*cos(j*3),.23,true)
  }
 }
 const crest=group(shell,0,5.09,1.13)
 orb(crest,base,0,0,0,1.23,1.23,.28)
 ring(crest,gold,0,0,.19,1.12,.1)
 for(let j=0;j<8;j++){
  const a=j*PI/4
  orb(crest,shine,.74*sin(a),.74*cos(a),.3,.12,.28,.09,true).rotation.z=-a
 }
 orb(crest,shine,0,0,.31,.39,.49,.15,i!==0)
 bake(shell)
 const doors=group(building)
 for(const s of [-1,1]){
  box(doors,roof,s*.8,2,0,1.59,4,.22)
  for(const a of [.09,1.47])box(doors,gold,s*a,2,.13,.1,4,.1)
  for(const h of [.27,1,3,3.76]){
   box(doors,base,s*.79,h,.14,1.37,.17,.12)
   for(let j=1;j<=4;j++)orb(doors,gold,s*j*.31,h,.21,.06)
  }
  ring(doors,gold,s*.52,1.95,.23,.21,.052)
  orb(doors,shine,s*.52,2.18,.21,.095)
 }
 bake(doors)
 return {building,doors}
}

function arch(parent,x,y,z){
 const g=group(parent,x,y,z)
 for(const s of [-1,1]){
  for(let j=0;j<7;j++)box(g,j%2?stone:night,s*2,.32+j*.62,0,.86,.61,.96)
  for(const h of [.22,3.96])box(g,gold,s*2,h,0,1.05,.18,1.15)
  orb(g,moon,s*2,4.72,0,.38,.75,.38,true)
 }
 bake(g)
 const bars=group(g)
 for(let i=-3;i<=3;i++)box(bars,gold,i*.44,2,0,.09,4,.12)
 for(const h of [.5,3.4])box(bars,night,0,h,0,3.4,.18,.19)
 bake(bars)
 return bars
}

// A short lantern-lined deck shows where the path continues beyond the wall.
function trailGate(parent,i){
 const v=trailheads[i]
 if(!v)return
 const x=v.x-(i?origin:0),deck=group(parent,x,v.y,v.z)
 for(let j=0;j<16;j++){
  const z=-.45*j
  box(deck,j%2?0x975746:0x78483e,0,-.07,z,3.26,.21,.44)
  for(const s of [-1,1]){
   box(deck,gold,s*1.34,.042,z,.075,.016,.075)
   if(j%5===2){
    cyl(deck,night,s*1.58,.48,z,.112,.15,1.25,8)
    cyl(deck,gold,s*1.58,1.08,z,.16,.16,.13,8)
    orb(deck,i===2?moon:star,s*1.58,1.36,z,.15,.26,.15,true)
   }
  }
 }
 for(const s of [-1,1]){
  box(deck,night,s*1.58,.76,-3.45,.14,.15,6.9)
  for(let j=0;j<4;j++){
   const z=-1.7-j*1.48
   orb(deck,crossings[i].turf,s*(3.9+.3*sin(j)),.2,z,2.01,1.45+.63*cos(j),1.55)
  }
 }
 bake(deck)
 return arch(parent,x,v.y,v.z)
}

const palettes=[
 [0x753c34,0xe8a052,0xffd14c,0x583055],
 [0x211c46,0x524384,0x83fffb,0x201741],
 [0x216449,0x87b753,0xffbb4b,0x337c7e],
 [0x516d97,0xdaeeff,0x72f6ff,0x94c8ec]
]
const lights=palettes.map(p=>lamp(p[2]))
function randomStream(){
 let seed=27
 return ()=>((seed=seed*16807%2147483647)/2147483647)
}
// Both banks meet their neighbouring terrain at walking height.
function* crossingScene(p,i,time){
 const road=crossings[i],random=randomStream()
 const g=group(p),snow=i===2,wood=snow?0x685269:0x814632
 yield* lagoon(p,road,time)
 yield* shores(p,road,i,bankRadius)
 if(i===1)for(let k=0;k<75;k++){
  const x=random()*52-26,z=random()*48-24
  if(road.banks.some(([a,b])=>Math.hypot(a-x,b-z)<6))continue
  cyl(g,0x539450,x,-1.39,z,.91,.74,.11,20)
  flower(g,x,-1.32,z,.73,false)
 }
 undergrowth(g,i+1,random,moon,road.banks)
 yield
 const newPads=group(p)
 for(const [x,z,east] of road.bridges){
  const bridge=group(i===1&&growingBridge(x,z)?newPads:g,x,0,z)
  bridge.rotation.y=east?PI/2:0
  if(i===1){
   for(let j=-1;j<=1;j++)for(const s of [-1,1]){
    const y=.025*(j+1)+s*.006
    lilyPad(bridge,s*1.08,y,j*1.48,s)
   }
  }else if(snow){
   for(let j=-2;j<=2;j++){
    box(bridge,j%2?stone:0x7181ac,0,-.25,j,deckWidth,.46,.97)
    box(bridge,0xd7f3fc,0,-.03,j,deckWidth-.18,.08,.94)
   }
  }else for(let j=-4;j<=4;j++)box(bridge,j%2?wood:0xb57845,0,-.109,j*.55,deckWidth,.21,.514)
  for(const s of [-1,1]){
   const edge=s*deckWidth/2
   if(i===1)continue
   box(bridge,snow?stone:wood,edge,-.17,0,.25,.45,5.2)
   for(const side of [-1,1]){
    cyl(bridge,snow?stone:wood,edge,-.34,side*2.1,.17,.24,2.84)
    cyl(bridge,gold,edge,1,side*2.1,.21,.21,.12)
    const lamp=group(bridge,edge,1.07,side*2.1)
    cyl(lamp,snow?moon:star,0,.19,0,.137,.145,.38,8)
    for(let k=0;k<4;k++)cyl(lamp,night,.144*sin(k*PI/2),.19,.144*cos(k*PI/2),.019,.019,.39)
    cyl(lamp,gold,0,.39,0,.22,.22,.05)
    cyl(lamp,night,0,.51,0,.035,.23,.2)
    orb(lamp,gold,0,.63,0,.056)
    const rope=t=>[edge,.54+.32*t*t,side*2.1*t]
    for(let k=0;k<5;k++)limb(bridge,snow?moon:0xeec389,rope(k/5),rope((k+1)/5),.046)
   }
  }
 }
 for(const [x,z] of road.banks){
  yield
  for(let j=0;j<4;j++){
   const a=PI*(.25+j*.5)+(random()-.5)*.18
   const X=x+4.63*sin(a),Z=z+4.63*cos(a)
   const size=.73+.52*random()
   if(i===0){
    mushroom(g,X,-.05,Z,size*1.41,j%2?0x9566dc:0xd74693,moon)
    for(const s of [-1,1])mushroom(g,X+s*.57,-.05,Z-s*.28,size*(.62+s*.15),0x4f81cd,moon)
   }else if(i===1){
    bromeliad(g,X,-.05,Z,size*1.31,a)
    flower(g,X-.31,.42,Z+.27,size*.74,false)
   }else{
    crystal(g,X,-.08,Z,size*1.55)
    for(const s of [-1,1])orb(g,0xe6f4ff,X+s*.35,-.12,Z-s*.25,.52,.42,.61)
   }
  }
 }
 if(snow)passRidges(g)
 else for(let k=0;k<46;k++){
  const a=k*PI/23,x=(26+random()*4)*sin(a),z=(33+random()*5)*cos(a),h=3+random()*6
  if(z< -15&&Math.abs(x)<27||z>22)continue
  cyl(g,stone,x,-1,z,2.3,3.6,2.7)
  limb(g,wood,[x,0,z],[x+.7,h,z],.62,.28)
  for(let j=-1;j<=1;j++)orb(g,i===0?0x42355d:0x20735e,x+j*1.6,h-j*j,z+j*.67,2.39,2.65,2.4)
 }
 const [a,b]=road.rest
 cyl(g,stone,a,.26,b,1.54,1.69,.52,16)
 cyl(g,moon,a,.54,b,1.37,1.37,.06,16)
 for(let k=0;k<9;k++){
  const t=k*2*PI/9
  orb(g,ivory,a+1.5*sin(t),.55,b+1.5*cos(t),.24,.2,.24)
 }
 bake(g)
 const blossoms=[]
 if(i===1){
  bake(newPads)
  for(const [x,z] of seedBeds){
   const lotus=group(p,x,.65,z)
   ring(lotus,pink,0,0,0,2.15,.12).rotation.x=PI/2
   for(let j=0;j<10;j++){
    const angle=j*PI/5
    flower(lotus,1.92*sin(angle),.04,1.92*cos(angle),.72,false)
   }
   bake(lotus)
   blossoms.push(lotus)
  }
 }
 return {newPads,blossoms,drop:orb(p,star,a,1.5,b,.46,.69,.46,true)}
}

function* garden(p,i,time,puppy,patrolCenters){
 const random=randomStream(),mountain=i===3
 yield* basin(p,i,random,time,puppy,patrolCenters)
 const g=group(p)
 for(const bounds of borders[i]){
  ridge(g,i,bounds,random,moon,bake,bounds[4])
  yield
 }
 if(i===1)for(const [j,b] of blooms.entries()){
  const x=b.x-origin
  cyl(g,night,x,.2,b.z,.75,.97,.4,10)
  cyl(g,gold,x,.4,b.z,.76,.76,.09,10)
  for(let k=0;k<8;k++){
   const a=k*PI/4
   orb(g,pink,x+.47*sin(a),.7,b.z+.47*cos(a),.26,.23,.57).rotation.y=a
  }
  for(let k=0;k<=j;k++)orb(g,star,x+(k-j/2)*.43,2.34,b.z,.14,.26,.14,true)
 }
 const shortcut=group(p)
 for(const [j,bounds] of islands[i].entries()){
  ridge(j===islands[i].length-1?shortcut:g,i,bounds,random,moon,bake)
  yield
 }
 bake(shortcut)
 if(i===2)for(const side of [-1,1]){
  const x=side*17,z=-side*9
  ring(g,gold,x,.04,z,3.1,.09).rotation.x=PI/2
  // A broken colonnade behind each wisp, outside the fighting circle.
  for(let k=-1;k<=1;k++){
   const X=side*22.6,Z=z+k*3.4,h=k===1?2.45:4.5
   cyl(g,0x33675d,X,h/2,Z,.67,.83,h,8)
   for(const y of [.25,h-.36,h])box(g,0x6f9983,X,y,Z,1.68,.24,1.68)
   box(g,gold,X,h-.18,Z,1.52,.076,1.52)
   for(let b=0;b<14;b++){
    const a=b*.65
    orb(g,0x55ab50,X+.78*sin(a),.34+b*h/15,Z+.78*cos(a),.27,.17,.26)
   }
  }
  box(g,0x437765,side*22.6,4.97,z-1.7,1.6,.75,5.28)
  box(g,0x79aa46,side*22.6,5.38,z-1.7,1.77,.16,5.4)
  for(let j=0;j<8;j++){
   const a=j*PI/4
   cyl(g,0x41726a,x+3.1*sin(a),.2,z+3.1*cos(a),.48,.52,.42)
   flower(g,x+3.1*sin(a),.48,z+3.1*cos(a),.56,false)
  }
 }
 if(mountain)for(const v of beacons){
  const x=v.x-origin,y=summit(v.z)
  cyl(g,night,x,y+.5,v.z,.62,1,1.7)
  cyl(g,gold,x,y+1.47,v.z,1.03,.62,.45)
  ring(g,moon,x,y+2.7,v.z,1.15,.07)
 }
 bake(g)
 yield
 yield* forest([g,shortcut],i,moon,bake)
 const trees=[...g.userData.trees,...shortcut.userData.trees]
 return {...sanctuary(p,i,0,mountain?14:0,entrance.z),shortcut,trees,bars:trailGate(p,i)}
}

function temple(p,i,chamber){
 const [base,trim]=palettes[i]
 const walls=buildChamber(p,i,chamber)
 if(i===3&&chamber===2){
  cyl(p,night,0,.41,altar.z,.78,1.02,.82,12)
  cyl(p,gold,0,.85,altar.z,.88,.88,.13,12)
 }
 if(chamber===0)for(const [j,v] of stations[i].entries()){
  const x=v.x-shrine
  cyl(p,night,x,.069,v.z,1.36,1.5,.14,12)
  ring(p,gold,x,.154,v.z,1.28,.069).rotation.x=PI/2
  if(i===0)for(let k=0;k<8;k++)box(p,trim,x,.158,v.z,.27,.03,2.23).rotation.y=k*PI/8
  if(i===1){
   cyl(p,trim,x,.62,v.z,.32,.61,.94)
   for(const h of [1.1,2.42])cyl(p,gold,x,h,v.z,.82,.82,.13)
   for(const s of [-1,1])box(p,gold,x+s*.64,1.75,v.z,.08,1.42,.08)
   cyl(p,base,x,2.75,v.z,.08,1,.62)
   if(j!==1)limb(p,gold,[x,.06,v.z],[0,.06,v.z],.065)
  }
  if(i===2){
   if(j===1){
    cyl(p,stone,x,.56,v.z,1.17,.53,.82,12)
    cyl(p,moon,x,1,v.z,1,1,.07,12)
    for(let k=-1;k<=1;k++)orb(p,moon,x+.32*k,1.4,v.z,.12,.85-.3*k*k,.16)
   }else for(let k=0;k<8;k++){
    const a=k*PI/4
    orb(p,0x319856,x+.69*sin(a),.36,v.z+.69*cos(a),.32,.22,.69).rotation.y=a
   }
  }
  if(i===3){
   for(const s of [-1,1])cyl(p,gold,x+s*1.33,1.55,v.z-.7,.067,.12,3,8)
   box(p,stone,x,3.07,v.z-.7,3.2,.23,.37)
   for(let k=-1;k<=1;k++){
    const y=2.33-.21*k
    cyl(p,gold,x+k*.54,y,v.z-.7,.12,.16,2*(3-y))
    orb(p,moon,x+k*.54,2*y-3,v.z-.7,.16,.27,.16,true)
   }
  }
  if(i===3)for(let k=0;k<6;k++){
   const a=k*PI/3
   box(p,moon,x,.16,v.z,.07,.04,2.5).rotation.y=a
   orb(p,ivory,x+1.25*sin(a),.24,v.z+1.25*cos(a),.12,.26,.12,true)
  }
 }
 bake(p)
 walls.forEach(bake)
 p.add(...walls)
 p.userData.walls=walls
 if(chamber<2)p.userData.bars=bake(grille(walls[0],i,innerGate.z))
}

// A single draw call for the shower. Both ends of a drop wrap together
// so a streak never spans the scene when it reaches the ground.
function orchidRain(time){
 const points=[]
 for(let i=0;i<4200;i++){
  const x=56*((i*.754877666)%1-.5),z=56*((i*.569840296)%1-.5),y=12*((i*.438579)%1)
  points.push(x,y,z,x,y,z)
 }
 const geometry=new BufferGeometry()
 geometry.setAttribute('position',new Float32BufferAttribute(points,3))
 const material=new ShaderMaterial({
  uniforms:{time},transparent:true,depthWrite:false,
  vertexShader:`
   uniform float time;
   varying float alpha;
   void main(){
    float tip=mod(float(gl_VertexID),2.);
    float speed=fract(position.y*4.17);
    float h=mod(position.y-time*(6.+speed*2.),12.);
    float y=h+tip*(.13+.15*speed);
    vec3 drop=vec3(position.x-.15*y,y,position.z+.04*y);
    vec4 view=modelViewMatrix*vec4(drop,1.);
    float d=length(view.xyz);
    alpha=(.4-.33*tip)*smoothstep(1.,3.,d)*(1.-smoothstep(9.,19.,d));
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:`
   varying float alpha;
   void main(){gl_FragColor=vec4(.76,.92,1.,alpha);}`
 })
 return new LineSegments(geometry,material)
}

export function createIslands(scene,village=group(scene),renderer){
 const throughDoor=doorway(renderer,createMonsters)
 villageWall(village)
 const dawn=sanctuary(village,0,...gate)
 dawn.bars=trailGate(village,0)
 const root=group(scene)
 root.visible=false
 const vegetation=new MeshStandardMaterial({vertexColors:true,side:DoubleSide})
 // Clear only foreground foliage crossing the party, never an entire
 // rainforest tree. Use view space so neighbouring sheets work as well.
 const jungle=vegetation.clone(),focus={value:new Vector3()}
 jungle.transparent=true
 jungle.forceSinglePass=true
 jungle.onBeforeCompile=shader=>{
  shader.uniforms.partyView=focus
  shader.fragmentShader='uniform vec3 partyView;\n'+shader.fragmentShader.replace(
   '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(partyView.z < 0.){
     float along=vViewPosition.z/(-partyView.z);
     if(along<1.){
      float radius=mix(.62,1.32,along);
      float gap=length(vViewPosition.xy+partyView.xy*along);
      float cover=smoothstep(radius*.78,radius+.32,gap);
      cover=max(cover,smoothstep(.91,1.,along));
      cover*=smoothstep(.75,2.5,vViewPosition.z);
      if(cover<.01)discard;
      diffuseColor.a*=cover;
     }
    }`)
 }
 const time={value:0},puppy={value:new Vector3()}
 const patrolCenters={value:[]}
 const flowers=blooms.map(v=>orb(root,moon,v.x-origin,1.1,v.z,.42,.66,.42,true))
 const treasures=keeps.map((v,i)=>{
  const y=i===3?summit(v.z):i===0?height(v.x,v.z):0
  const item=group(scene,v.x,y+1.12,v.z)
  item.add(hiddenStar())
  return item
 })
 const fires=beacons.map(v=>orb(root,fire,v.x-origin,summit(v.z)+2.61,v.z,.61,.94,.61,true))
 const seals=stations[0].map(({x,z})=>{
  const disc=ring(root,moon,x-shrine,.21,z,.91,.09)
  disc.rotation.x=PI/2
  const sparks=[-1,0,1].map(()=>orb(root,star,x-shrine,1,z,.18,.34,.18,true))
  return {disc,sparks}
 })
 const dim=new MeshStandardMaterial({color:0x5b467a})
 const relic=moonstone(root)
 const monsters=createMonsters(root)
 const motes=[]
 for(let i=0;i<900;i++)motes.push(11*sin(i*11),i%23*.43,26*cos(i*1.72))
 const spot=new Uint8Array(32*32*4)
 for(let j=0;j<1024;j++){
  const r=Math.hypot(j%32-15.5,Math.floor(j/32)-15.5)/16
  spot.set([255,255,255,255*Math.max(0,1-r)**3],j*4)
 }
 const halo=new DataTexture(spot,32,32)
 halo.needsUpdate=true
 const dust=new Points(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(motes,3)),new PointsMaterial({color:0xffeb8c,size:.32,map:halo,transparent:true,depthWrite:false,blending:AdditiveBlending}))
 const rain=orchidRain(time)
 root.add(dust,rain)
 const sky=mesh(root,new SphereGeometry(96,32,16),new MeshBasicMaterial({side:BackSide,fog:false}))
 sky.castShadow=sky.receiveShadow=false
 const normalFog=scene.fog,normal=normalFog.color.clone(),density=normalFog.density
 const mist=new Fog(0,8,17)
 function* build(place,land){
  const {area,kind}=place
  if(kind==='temple')return temple(land,area,place.room)
  if(kind==='trail')land.userData=yield* crossingScene(land,area,time)
  else land.userData=yield* garden(land,area,time,puppy,area===2?patrolCenters:null)
  land.traverse(m=>{if(m.material===paint)m.material=vegetation})
  if(area===2&&kind==='region'){
   land.userData.jungle=true
   for(const {model} of land.userData.trees){
    for(const part of model.children)if(part.material===vegetation)part.material=jungle
   }
  }
 }
 const sheets=sceneCache(build,land=>releaseScene(land,sharedPrimitives))
 function sheet(area,inside,chamber,road){
  const place=road?{kind:'trail',area}:inside?{kind:'temple',area,room:chamber}:{kind:'region',area}
  const land=sheets.visit(place)
  if(!land.parent)root.add(land)
  return land
 }
 function upcoming(g){
  const r=g.reaches,area=r.area
  if(r.road){
   // Build the far bank while crossing. Returning from the next town
   // warms the previous bank in the opposite direction.
   if(g.pos.z>=-1)return {kind:'region',area:area+1}
   if(area)return {kind:'region',area}
  }else if(r.temple){
   if(r.onward)return {kind:'temple',area,room:r.chamber+1}
  }else if(g.pos.z<4){
   if(g.passage&&Math.abs(g.pos.x-(area?entrance.x:gate.x))<8)
    return {kind:'temple',area,room:r.trial.room}
   if(r.trailOpen)return {kind:'trail',area}
  }else if(area)return {kind:'trail',area:area-1}
 }
 // Both surfaces are in view at a town's southern entrance.
 update.prepareTravel=area=>!area||sheets.prepare([{kind:'region',area},{kind:'trail',area:area-1}])
 update.clear=sheets.clear
 update.resources=sheets.resources
 return update
 function update(g,camera,story){
  sheets.begin()
  const r=g.reaches,t=g.t,i=r.area,route=g.passage
  time.value=t
  puppy.value.copy(g.pet);puppy.value.x-=origin
  // Ferns react to each live patrol in the same local space as the terrain.
  if(!patrolCenters.value.length)patrolCenters.value=r.splashers.map(()=>new Vector2())
  r.splashers.forEach((f,j)=>{
   if(i===2&&!r.road&&!r.temple&&f.hp>0)patrolCenters.value[j].set(f.pos.x-origin,f.pos.z)
   else patrolCenters.value[j].set(1000,1000)
  })
  root.visible=r.active
  treasures.forEach((m,j)=>{
   m.visible=!r.road&&!r.temple&&i===j&&!r.found[j]
   if(!m.visible)return
   // Keep the silhouette readable from the walking camera and local map.
   m.quaternion.copy(camera.quaternion)
   const star=m.children[0]
   star.position.y=.095*sin(t*2.4)
   star.rotation.set(0,.32*sin(t*1.9),.095*sin(t*2.4))
  })
  scene.fog=normalFog
  normalFog.density=r.temple?.017:density
  const sunvale=!r.active&&r.trailOpen&&g.pos.distanceTo(r.trailhead)<15
  if((r.trail||sunvale)&&!camera.isOrthographicCamera){
   // Keep the visible radius centred on the party as the camera pulls back.
   const depth=camera.position.distanceTo(g.pos)
   mist.near=depth+1
   mist.far=depth+15
   if(sunvale){
    mist.color.copy(normal)
    mist.far+=95*MathUtils.smoothstep(g.pos.distanceTo(r.trailhead),2,15)
   }
   scene.fog=mist
  }
  const current=r.active?sheet(i,r.temple,r.chamber,r.road):null
  const walking=!story&&!camera.isOrthographicCamera&&!r.temple
  const marshView=walking&&r.road&&i===0&&g.pos.z>4
  village.visible=!r.active||marshView
  village.position.set(0,0,0)
  if(marshView)village.position.sub(trailOffsets[0])
  function show(land,x,y,z){
   const parent=r.active?root:scene
   if(land.parent!==parent)parent.add(land)
   land.visible=true
   land.position.set(x,y,z)
  }
  if(current)show(current,0,0,0)
  // Use the exact inverse of the walking transform for the neighbouring
  // scene, so both surfaces stay still when the local origin changes.
  if(walking&&r.road){
   if(g.pos.z< -1)show(sheet(i+1,false,-1,null),0,0,-joinDistance)
   if(g.pos.z>4){
    const shift=trailOffsets[i]
    const previous=i?sheet(i,false,-1,null):null
    if(previous)show(previous,-shift.x,-shift.y,-shift.z)
    const exterior=previous?previous.userData:dawn
    exterior.bars.visible=false
    exterior.doors.visible=false
    if(previous){
     exterior.shortcut.visible=false
     exterior.building.visible=true
    }
   }
  }else if(walking){
   if(i&&g.pos.z>5){
    const behind=sheet(i-1,false,-1,true)
    show(behind,0,0,joinDistance)
    behind.userData.newPads.visible=i!==2||r.sprouted.every(Boolean)
   }
   if(r.trailhead&&g.pos.z< -2&&(i||r.trailOpen)){
    const shift=trailOffsets[i],ahead=sheet(i,false,-1,true)
    show(ahead,shift.x+(i?0:origin),shift.y,shift.z)
    ahead.userData.newPads.visible=i!==1||r.sprouted.every(Boolean)
   }
  }
  focus.value.set(0,0,0)
  if(!camera.isOrthographicCamera){
   camera.updateMatrixWorld()
   focus.value.copy(g.pos)
   focus.value.y+=1.55
   focus.value.applyMatrix4(camera.matrixWorldInverse)
  }
  const dx=camera.position.x-g.pos.x,dz=camera.position.z-g.pos.z
  for(const land of sheets.values()){
   if(!land.visible||!land.userData.trees||land.userData.jungle)continue
   for(const {model,x,y,z,h,radius} of land.userData.trees){
    const a=origin+land.position.x+x-g.pos.x,b=z+land.position.z-g.pos.z
    const u=MathUtils.clamp((a*dx+b*dz)/(dx*dx+dz*dz||1),0,1)
    const eye=MathUtils.lerp(g.pos.y+1.5,camera.position.y,u)
    model.visible=camera.isOrthographicCamera||eye<y-.7||eye>y+h+.7||
     Math.hypot(a-dx*u,b-dz*u)>radius+.65
   }
  }
  const offset=r.temple?shrine:origin
  root.position.x=offset
  if(r.road){
   const {drop,newPads,blossoms}=current.userData
   newPads.visible=!r.growing
   blossoms.forEach((lotus,j)=>{
    lotus.position.y=r.sprouted[j]?.06:.64+.11*sin(3*t)
    lotus.rotation.y=r.sprouted[j]?0:t*.35
    lotus.scale.setScalar(r.sprouted[j]?.55:1)
   })
   drop.visible=!r.rested[i]
   drop.position.y=1.51+.24*sin(3*t)
   drop.rotation.y=t
  }else if(!r.temple){
   const exterior=r.active?current.userData:dawn
   exterior.doors.visible=!route
   if(exterior.bars)exterior.bars.visible=!r.trailOpen
   if(r.active){
    exterior.shortcut.visible=!r.ready
    exterior.building.visible=camera.position.z>entrance.z
   }
  }else{
   const {x,z}=camera.position
   const sides=[-z,shrine-x,z,x-shrine]
   current.userData.walls.forEach((wall,j)=>wall.visible=camera.isOrthographicCamera||sides[j]<9.6)
  }
  throughDoor(g,camera,current,dawn,village,sheet)
  if(story)sheets.finish(story.next,4)
  else sheets.finish(upcoming(g),r.active?3:0)
  if(!r.active){scene.fog.color.copy(normal);return}
  sky.material.color.setHex(r.temple?0x100e20:r.road?r.road.sky:palettes[i][3])
  if(r.road)sky.material.color.lerp(i?new Color(palettes[i][3]):normal,MathUtils.smoothstep(g.pos.z,12,landing.z))
  if(r.road)sky.material.color.lerp(new Color(palettes[i+1][3]),MathUtils.smoothstep(-g.pos.z,11,20.8))
  scene.fog.color.copy(sky.material.color)
  const climate=r.road?i+1:i
  rain.visible=i===2&&!r.road&&!r.temple&&!camera.isOrthographicCamera
  dust.visible=i!==2||!!r.road
  dust.position.set(.46*sin(t*.57),climate===3?g.pos.y-(t%3):.45*sin(t),.44*cos(.52*t))
  dust.material.color.setHex([0xffeb8c,0xffeb82,0xffb63f,0xffffff][climate])
  flowers.forEach((m,j)=>{
   m.visible=i===1&&!r.temple&&!r.road
   m.material=j<r.lit?moon:j===r.lit?star:dim
   m.rotation.y=t
   m.position.y=1.14+.14*sin(t*3+j)
  })
  if(r.chamber===0||r.chamber===1)current.userData.bars.visible=!r.onward
  fires.forEach((m,j)=>{
   m.visible=i===3&&!r.temple&&r.fires[j]
   m.scale.y=1+.19*sin(8*t+j)
  })
  seals.forEach(({disc,sparks},j)=>{
   const lit=r.trial.lights[j],v=r.plates[j]
   disc.position.set(v.x-shrine,.21,v.z)
   disc.visible=r.chamber===0
   disc.material=lit?moon:dim
   sparks.forEach((m,k)=>{
    m.visible=disc.visible&&(i===0?k<=j:i===1?k===0:i===2?j!==1:k===0)
    m.material=i===0?(lit?moon:star):lit?(i===2?fire:moon):dim
    m.position.z=v.z
    m.position.x=v.x-shrine+(i===0?(k-j/2)*.55:i===2?(k-1)*.41:0)
    m.position.y=i===1?1.76:i===2?.86-.16*Math.abs(k-1):1.1+.15*sin(3*t+j)
    const size=i===0?1:i===2?1.85:2.1
    m.scale.set(.18*size,.34*size,.18*size)
   })
  })
  relic.visible=r.chamber===2&&!r.boss.hp&&!r.won&&(i===3||!!g.storyStone)
  relic.rotation.set(0,.38*sin(t*1.4),.31+.12*sin(t*2))
  relic.position.set(g.storyStone?.x??0,g.storyStone?.y??2+.23*sin(t*3),altar.z+(g.storyStone?.z??0))
  relic.scale.setScalar(g.storyStone?.size??1)
  monsters(g)
 }
}

// Both the game and the studio use these rigs and their attack effects.
export function createMonsters(root){
 const splashers=[],embers=[],flyers=[],rollers=[]
 // Build a temple sculpt only on its first encounter or studio preview.
 const templeCast=new Map(),wisps=[]
 function encounter(area,boss,j){
  const id=(boss?'guardian':'rival')+area+'-'+j
  if(!templeCast.has(id))templeCast.set(id,templeBeast(root,area,boss,j))
  return templeCast.get(id)
 }
 const warning=new MeshBasicMaterial({color:0xff281b,opacity:.32,transparent:true,depthWrite:false})
 const danger=mesh(root,new RingGeometry(.9,1,64),lamp(0xff3828))
 const pool=mesh(root,new CircleGeometry(1,64),warning)
 const wave=mesh(root,new RingGeometry(2.6/7,1,80),warning)
 const safe=mesh(root,new RingGeometry(2.5,2.6,80),moon)
 const cross=[box(root,warning,0,.06,0,20,.02,2.5),box(root,warning,0,.06,0,2.5,.02,20)]
 for(const m of [danger,pool,wave,safe,...cross]){
  m.castShadow=m.receiveShadow=false
  if(!cross.includes(m))m.rotation.x=-PI/2
 }
 return g=>{
  const r=g.reaches,t=g.t,i=r.area,offset=r.temple?shrine:origin
  for(const m of rollers)m.visible=false
  for(const m of flyers)m.visible=false
  for(const m of splashers)m.visible=false
  for(const m of embers)m.visible=false
  for(const m of wisps)m.visible=false
  for(const m of templeCast.values())m.visible=false
  r.foes.forEach((f,j)=>{
   if(f.route){
    const models=f.roller?rollers:f.flying?flyers:f.fire?embers:splashers
    const m=models[f.index]??=f.roller?bramblecap(root,bake,moon):f.flying?mistwing(root,bake):splasher(root,bake,f.fire)
    m.visible=f.hp>0
    if(m.visible){
     m.position.set(f.pos.x-offset,f.pos.y,f.pos.z)
     m.userData.pose(f,g)
    }
    return
   }
   const elite=r.chamber===1&&i!==0
   const m=r.temple?encounter(i,f.boss,j):(wisps[j]??=orchidWisp(root,j))
   m.visible=f.hp>0
   const lift=f.boss?guardianHeight:elite?1.87:1.26
   m.position.set(f.pos.x-offset,lift+(r.temple?.17:.21)*sin(t*3+j),f.pos.z)
   m.rotation.y=Math.atan2(g.pos.x-f.pos.x,g.pos.z-f.pos.z)
   m.rotation.z=.085*sin(t*4+j)
   m.userData.pose?.(t,r.strike?1-(r.strike.at-t)/flashTime:0,t-f.hit)
   m.scale.setScalar((f.boss?guardianScale:elite?1.23:.79)*(1-.27*Math.max(0,1-(t-f.hit)*4)))
  })
  const s=r.strike
  danger.visible=!!s&&s.kind!=='cross'
  pool.visible=s?.kind==='circle'
  wave.visible=safe.visible=s?.kind==='ring'
  for(const m of cross)m.visible=s?.kind==='cross'
  if(!s)return
  const x=s.center.x-offset,z=s.center.z,progress=1-(s.at-t)/flashTime
  warning.opacity=.25+.39*progress
  cross[0].position.z=z
  cross[1].position.x=x
  for(const m of [danger,pool,wave,safe]){
   m.position.set(x,.055,z)
   m.scale.setScalar(m===safe?1:m===pool?s.radius*progress:s.radius)
  }
 }
}
