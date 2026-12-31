import {challengeRoom,doorLock} from './challengeRoom.js'
import {puzzleRoom,sealCrest} from './puzzleRoom.js'
import {pool,droplets,dropMaterial} from '../rendering/water.js'
import {
 AdditiveBlending,BufferGeometry,DataTexture,DoubleSide,
 Float32BufferAttribute,LineSegments,MathUtils,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,Points,
 PointsMaterial,ShaderMaterial,TorusGeometry,QuadraticBezierCurve3,TubeGeometry,Vector2,Vector3
} from 'three'
import {sceneCache,releaseScene} from '../rendering/streaming.ts'
import {group,box,orb,cyl,mesh,limb,sharedPrimitives} from '../../world.js'
import {crossings,bankRadius,deckWidth,seedBeds,growingBridge} from '../gameplay/crossings.js'
import {basin,forest,shores,woodedBanks,lagoon,lilyPad,bromeliad,passRidges,undergrowth,ridge,mushroom,flower,crystal} from './wilderness.js'
import {height} from '../gameplay/sites.js'
import {mountainMaterial} from '../rendering/dome.js'
import {mountainRange} from './sunvale/valley.js'
import {borders} from '../rendering/trailCamera.js'
import {hiddenStar,createCoins} from './treasures.js'
import {stairs,buildChamber,grille} from './dungeon.js'
import {dawnFront} from './dawnFront.js'
import {dawnRoom,galleryWindows} from '../rendering/dawn.js'
import {stoneSurface} from './sunvale/village.js'
import {doorway} from './doorway.js'
import {paint,bake,lamp,moon,fire,star} from './materials.js'
import {moonstone} from './moonstone.js'
import {createMonsters} from './encounters.js'
import {trailGate} from './trailGate.js'
import {origin,joinDistance,gate,trailOffsets,trailheads,boundary,sanctuarySize,blooms,altar,shrine,islands,summit,beacons,keeps,entrance,innerGate,door,stations} from '../gameplay/reaches.js'

const {PI,cos,sin}=Math
const gold=0xffc45a,night=0x242043,stone=0x485884,ivory=0xffefc3
const pink=0xff68bb
function ring(p,c,x,y,z,r,w){
 return mesh(p,new TorusGeometry(r,w,8,48),c,x,y,z)
}
function villageWall(scene){
 const wall=group(scene),west=group(scene),east=group(scene)
 west.name='West temple wall'
 east.name='East temple wall'
 wall.name='Sunvale perimeter'
 const {side,north,south,depth}=boundary
 // The full temple front closes the boundary between its corner columns.
 // Only the freestanding trail gate needs wall sections up to its piers.
 const halfTemple=sanctuarySize.width/2
 const shades=[0x516485,0x617599,0x66799b,0x495c80]
 // Short courses step up the hillside. Overlap the footings on steep ground.
 function run(wall,x,z,endX,endZ){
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
  run(s<0?west:east,s<0?trailheads[0].x-2:gate.x+halfTemple,north,side*s,north)
  run(wall,side*s,north,side*s,south)
  for(const z of [north,south]){
   const x=side*s,y=height(x,z)
   cyl(wall,stone,x,y+1.1,z,1.12,1.27,4.8,12)
   cyl(wall,gold,x,y+3.49,z,1.25,1.25,.14,12)
   cyl(wall,night,x,y+4.43,z,.04,1.55,1.8,12)
   orb(wall,star,x,y+5.4,z,.16)
  }
 }
 run(west,trailheads[0].x+2,north,gate.x-halfTemple,north)
 run(wall,-side,south,side,south)
 // Batch the north wall separately on each side of the temple. The
 // camera can pass behind a corner while the party hugs the facade.
 bake(wall)
 wall.add(bake(west),bake(east))
 return {west,east}
}

// The three outer temples share one front with regional towers.
function regionFront(shell,i,{base,trim,shine,roof,masonry}){
 const {depth}=sanctuarySize
 // Let the lintel stand clear of the side walls in the view from the trail.
 box(shell,base,0,5,-.7,14.04,2,1.75)
 for(const s of [-1,1]){
  box(shell,masonry,4.3*s,2,-.82,5.4,8,1.82)
  for(const h of [.26,4.93,5.83]){
   box(shell,base,4.3*s,h,(.3-depth)/2,5.5,.36,depth+.3)
   box(shell,gold,4.3*s,h+.18,(.3-depth)/2,5.6,.08,depth+.4)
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
 if(i===2){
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
 orb(crest,shine,0,0,.31,.39,.49,.15,true)
}

// The doorway sits on the movement boundary. The nave extends north behind it.
function sanctuary(parent,i,x,y,z){
 const building=group(parent,x,y,z),shell=group(building)
 const [base,trim]=palettes[i],shine=lights[i]
 const roof=[0xb44832,0x302453,0x195356,0x36598b][i]
 const masonry=[0xffd99c,0x675694,0x569681,0xb6dafa][i]
 const {width,depth}=sanctuarySize
 box(shell,base,0,2,2.83-depth,width,8,5.66)
 building.userData.threshold=stairs(shell,i,-.06)
 if(i===0)dawnFront(building,shell,depth)
 else regionFront(shell,i,{base,trim,shine,roof,masonry})
 bake(shell)
 const doors=group(building)
 for(const s of [-1,1]){
  const hinge=group(doors,s*1.6,0,0)
  const panel=group(hinge,-s*1.6,0,0)
  box(panel,roof,s*.8,2,0,1.59,4,.22)
  for(const a of [.09,1.47])box(panel,gold,s*a,2,.13,.1,4,.1)
  for(const h of [.27,1,3,3.76]){
   box(panel,base,s*.79,h,.14,1.37,.17,.12)
   for(let j=1;j<=4;j++)orb(panel,gold,s*j*.31,h,.21,.06)
  }
  ring(panel,gold,s*.52,1.95,.23,.21,.052)
  orb(panel,shine,s*.52,2.18,.21,.095)
  bake(hinge)
 }
 return {building,doors}
}

const palettes=[
 [0x753c34,0xe8a052,0xffd14c],
 [0x211c46,0x524384,0x83fffb],
 [0x216449,0x87b753,0xffbb4b],
 [0x516d97,0xdaeeff,0x72f6ff]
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
 for(const {x:X,z:Z,size,angle:a,j} of road.plants){
  if(!j)yield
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
 if(snow)passRidges(g)
 else yield* woodedBanks(p,i===1,random,moon,bake)
 bake(g)
 // The whole spring disappears together. Keep its stonework separate
 // from the bank, and its animated water and pickup outside the batch.
 const [a,b]=road.rest
 const spring=group(p,a,0,b)
 spring.name='Resting spring'
 cyl(spring,stone,0,.26,0,1.54,1.69,.52,16)
 ring(spring,ivory,0,.53,0,1.394,.074).rotation.x=PI/2
 for(let k=0;k<9;k++){
  const t=k*2*PI/9
  orb(spring,ivory,1.5*sin(t),.55,1.5*cos(t),.24,.2,.24)
 }
 bake(spring)
 pool(spring,time,0,.558,0,1.37,0x27b7ba,true)
 const drop=orb(spring,star,0,1.5,0,.46,.69,.46,true)
 const blossoms=[]
 if(i===1){
  bake(newPads)
  newPads.name='Lily bridge'
  for(const [x,z] of seedBeds){
   const lotus=group(p,x,.65,z)
   lotus.name='Lotus seed bed'
   ring(lotus,pink,0,0,0,2.15,.12).rotation.x=PI/2
   for(let j=0;j<10;j++){
    const angle=j*PI/5
    flower(lotus,1.92*sin(angle),.04,1.92*cos(angle),.72,false)
   }
   bake(lotus)
   blossoms.push(lotus)
  }
 }
 // Apply the saved state even when looking onto this crossing from a bank.
 function updateTrail(r,t){
  spring.visible=r.springAvailable(i)
  drop.position.y=1.51+.24*sin(3*t)
  drop.rotation.y=t
  if(i!==1)return
  newPads.visible=r.sprouted.every(Boolean)
  blossoms.forEach((lotus,j)=>{
   lotus.visible=!r.sprouted[j]
   lotus.position.y=.64+.11*sin(3*t)
   lotus.rotation.y=t*.35
  })
 }
 return {updateTrail}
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
 const crossing=group(p)
 return {...sanctuary(p,i,0,mountain?14:0,entrance.z),shortcut,trees,crossing,openGate:trailGate(crossing,i)}
}

function fountain(p,time,x,z){
 const basin=pool(p,time,x,1,z,1.055,0x24aebf,true)
 // A continuous core thins towards the rim, with loose beads leaving it.
 for(let j=0;j<4;j++){
  const a=j*PI/2,x=.79*cos(a),z=.79*sin(a)
  const path=new QuadraticBezierCurve3(new Vector3(),new Vector3(x/2,1.14,z/2),new Vector3(x,0,z))
  mesh(basin,new TubeGeometry(path,24,.035,8,false),dropMaterial).castShadow=false
 }
 cyl(basin,dropMaterial,0,.52,0,.046,.092,1.04,16).castShadow=false
 const spray=droplets(basin,55)
 p.userData.flow=()=>spray(drop=>{
  const t=time.value
  for(let k=0;k<55;k++){
   const u=(k*.618+t*(k<32?1.46:1.03))%1
   const a=k*2.4,jet=k>=32
   const r=jet?.26*u:.79*u
   const angle=jet?a:k*PI/2+.15*sin(a)
   const h=jet?1.2+.068*sin(a):.57+.052*cos(a)
   const size=jet?.033+.019*sin(a):.018+.006*cos(a)
   drop(r*cos(angle),4*h*u*(1-u),r*sin(angle),size,size*(1+.69*Math.abs(1-2*u)))
  }
 })
}

function* temple(p,i,chamber,time){
 const [base,trim]=palettes[i]
 const walls=yield* buildChamber(p,i,chamber)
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
    ring(p,trim,x,.985,v.z,1.086,.088).rotation.x=PI/2
    ring(p,gold,x,.824,v.z,1.032,.035).rotation.x=PI/2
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
 if(i===0)stoneSurface(p)
 yield
 if(i===2&&chamber===0){
  const v=stations[i][1]
  fountain(p,time,v.x-shrine,v.z)
 }
 for(const wall of walls){
  yield
  bake(wall)
 }
 p.add(...walls)
 if(i===0&&chamber===0)galleryWindows(walls,time)
 p.userData.walls=walls
 // Recess the grilles behind the masonry so the arch masks them as they lift.
 if(chamber<2||chamber===3||chamber===6)p.userData.bars=bake(grille(walls[0],i,innerGate.z-.87))
 if(chamber===6&&i===0)p.userData.lock=doorLock(p.userData.bars)
 if(chamber===1||chamber===2)p.userData.entryBars=bake(grille(walls[2],i,-door.z-1.3))
 if(chamber===0)p.userData.clues=sealCrest(walls[0])
 if(chamber>=3)p.userData.clues=chamber<5?puzzleRoom(p,i,chamber):challengeRoom(p,i,chamber-5)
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

export function createIslands(scene,village=group(scene),renderer,air){
 const throughDoor=doorway(renderer,createMonsters)
 const {west,east}=villageWall(village)
 const dawn=sanctuary(village,0,...gate)
 dawn.building.name='Sunvale temple'
 throughDoor.addScreen?.(dawn.building)
 dawn.openGate=trailGate(west,0)
 const root=group(scene)
 root.visible=false
 const vegetation=new MeshStandardMaterial({vertexColors:true,side:DoubleSide})
 const mountains=mountainRange(scene,mountainMaterial(air))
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
 const coins=createCoins(scene)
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
 // The central brass stud lights only after its guardian falls.
 const beacon=group(root)
 cyl(beacon,gold,0,.059,0,.61,.65,.043,40)
 cyl(beacon,star,0,.088,0,.536,.536,.023,40)
 const gleams=Array.from({length:8},()=>orb(beacon,star,0,0,0,.05,.12,.05,true))
 const dim=new MeshStandardMaterial({color:0x5b467a})
 const relic=moonstone(root)
 const encounters=group(root)
 encounters.name='Encounters'
 const monsters=createMonsters(encounters)
 const motes=[]
 for(let i=0;i<900;i++)motes.push(11*sin(i*11),i%23*.43,26*cos(i*1.72))
 const spot=new Uint8Array(32*32*4)
 for(let j=0;j<1024;j++){
  const r=Math.hypot(j%32-15.5,Math.floor(j/32)-15.5)/16
  spot.set([255,255,255,255*Math.max(0,1-r)**3],j*4)
 }
 const halo=new DataTexture(spot,32,32)
 halo.needsUpdate=true
 const glow=mesh(beacon,new PlaneGeometry(3.6,3.6),new MeshBasicMaterial({
  map:halo,color:0xffbd49,transparent:true,depthWrite:false,blending:AdditiveBlending
 }),0,.11,0)
 glow.rotation.x=-PI/2
 const dust=new Points(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(motes,3)),new PointsMaterial({color:0xffeb8c,size:.32,map:halo,transparent:true,depthWrite:false,blending:AdditiveBlending}))
 const rain=orchidRain(time)
 root.add(dust,rain)
 // Changing Three's fog class changes the shader variant for every
 // visible surface. Keep a single program and vary only the distances.
 const mist=scene.fog
 function* build(place,land){
  const {area,kind}=place
  if(kind==='temple'){
   yield* temple(land,area,place.room,time)
   yield
   throughDoor.prepare?.(land,scene,true,dawnRoom(area,place.room))
   return
  }
  if(kind==='trail')land.userData=yield* crossingScene(land,area,time)
  else land.userData=yield* garden(land,area,time,puppy,area===2?patrolCenters:null)
  land.traverse(m=>{if(m.material===paint)m.material=vegetation})
  if(kind==='trail'){
   yield
   throughDoor.prepare?.(land,scene,false)
  }
  if(area===2&&kind==='region'){
   land.userData.jungle=true
   for(const {model} of land.userData.trees){
    for(const part of model.children)if(part.material===vegetation)part.material=jungle
   }
  }
 }
 const sheets=sceneCache(build,land=>releaseScene(land,sharedPrimitives))
 let firstView=true
 let preview
 function sheet(area,inside,chamber,road,peek=false){
  const place=road?{kind:'trail',area}:inside?{kind:'temple',area,room:chamber}:{kind:'region',area}
  // A glance through a doorway must never synchronously build a room.
  if(peek&&!sheets.has(place)){
   preview=place
   return null
  }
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
   const side=Math.abs(Math.sin(g.yaw))>.71?(Math.sin(g.yaw)<0?1:3):Math.cos(g.yaw)<0?2:0
   const room=r.links[side]
   if(room!==null&&room>=0&&r.openSide(side))return {kind:'temple',area,room}
  }else{
   // The next bridge comes into view at z = -2, even on the route to
   // the temple. Start it while the party is still walking through town.
   const bridge={kind:'trail',area}
   if(g.pos.z<14&&r.trailOpen&&!sheets.has(bridge))return bridge
   if(g.pos.z<8&&g.passage&&Math.abs(g.pos.x-(area?entrance.x:gate.x))<8)
    return {kind:'temple',area,room:0}
   if(area&&g.pos.z>=4)return {kind:'trail',area:area-1}
  }
 }
 // Both surfaces are in view at a town's southern entrance.
 update.prepareTravel=area=>!area||sheets.prepare([{kind:'region',area},{kind:'trail',area:area-1}])
 update.clear=sheets.clear
 update.resources=sheets.resources
 return update
 function update(g,camera,story,sky){
  sheets.begin()
  const r=g.reaches,t=g.t,i=r.area,route=g.passage
  mountains(r)
  // A resumed adventure can already have both gates open. Include those
  // two views in the initial shader warmup, without loading locked areas.
  if(firstView&&renderer?.compile&&!r.active){
   if(r.trailOpen)sheet(0,false,-1,true)
   if(route)sheet(0,true,0,null)
  }
  firstView=false
  time.value=t
  puppy.value.copy(g.pet);puppy.value.x-=origin
  // Ferns react to each live patrol in the same local space as the terrain.
  if(!patrolCenters.value.length)patrolCenters.value=r.splashers.map(()=>new Vector2())
  r.splashers.forEach((f,j)=>{
   if(i===2&&!r.road&&!r.temple&&f.hp>0)patrolCenters.value[j].set(f.pos.x-origin,f.pos.z)
   else patrolCenters.value[j].set(1000,1000)
  })
  root.visible=r.active
  coins(g,camera)
  treasures.forEach((m,j)=>{
   m.visible=!r.won&&!r.road&&!r.temple&&i===j&&!r.found[j]
   if(!m.visible)return
   // Keep the silhouette readable from the walking camera and local map.
   m.quaternion.copy(camera.quaternion)
   const star=m.children[0]
   star.position.y=.095*sin(t*2.4)
   star.rotation.set(0,.32*sin(t*1.9),.095*sin(t*2.4))
  })
  const vaulted=dawnRoom(i,r.chamber)
  mist.near=vaulted?7:1
  mist.far=vaulted?54:r.temple?94:124
  const sunvale=!r.active&&r.trailOpen&&g.pos.distanceTo(r.trailhead)<15
  if((r.trail||sunvale)&&!camera.isOrthographicCamera){
   // Keep the visible radius centred on the party as the camera pulls back.
   const depth=camera.position.distanceTo(g.pos)
   // Let the first bank come into focus as the gate swings aside.
   const opening=story?.gateOpen??0
   mist.near=depth+1+4*opening
   mist.far=depth+15+6*opening
   if(sunvale){
    const clear=MathUtils.smoothstep(g.pos.distanceTo(r.trailhead),2,15)
    mist.near=MathUtils.lerp(mist.near,1,clear)
    mist.far=MathUtils.lerp(mist.far,124,clear)
   }
  }
  const current=r.active?sheet(i,r.temple,r.chamber,r.road):null
  const walking=!story&&!camera.isOrthographicCamera&&!r.temple
  const marshView=walking&&r.road&&i===0&&g.pos.z>4
  village.visible=!r.active||marshView
  const cutTemple=walking&&!r.active&&camera.userData.cutTemple
  dawn.building.visible=!cutTemple
  // Keep distant scenery on the opposite side. Include both moving leaves
  // and the bridge shrubs in the cutaway, regardless of the gate lock.
  const margin=sanctuarySize.width/2-2
  west.visible=!cutTemple||camera.position.x>gate.x-margin
  east.visible=!cutTemple||camera.position.x<gate.x+margin
  village.position.set(0,0,0)
  if(marshView)village.position.sub(trailOffsets[0])
  function show(land,x,y,z){
   const parent=r.active?root:scene
   if(land.parent!==parent)parent.add(land)
   land.visible=true
   land.userData.flow?.()
   land.userData.updateTrail?.(r,t)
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
    exterior.openGate(1)
    exterior.doors.visible=false
    if(previous){
     exterior.shortcut.visible=false
     exterior.building.visible=true
     exterior.crossing.visible=true
    }
   }
  }else if(walking||story?.gateOpen!==undefined){
   if(i&&g.pos.z>5){
    show(sheet(i-1,false,-1,true),0,0,joinDistance)
   }
   if(r.trailhead&&g.pos.z< -2&&(i||r.trailOpen)){
    const shift=trailOffsets[i],ahead=sheet(i,false,-1,true)
    show(ahead,shift.x+(i?0:origin),shift.y,shift.z)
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
  if(!r.road&&!r.temple){
   const exterior=r.active?current.userData:dawn
   const opening=story?.templeOpen??(route?1:0)
   exterior.doors.visible=true
   for(const leaf of exterior.doors.children)leaf.rotation.y=-Math.sign(leaf.position.x)*opening*Math.PI/2
   exterior.openGate?.(story?.gateOpen??(r.trailOpen?1:0))
   if(r.active){
    exterior.shortcut.visible=!r.ready
    exterior.building.visible=!walking||camera.position.z>entrance.z
    const side=Math.sign((r.trailhead?.x??origin)-origin)
    exterior.crossing.visible=exterior.building.visible||side*(camera.position.x-origin)<margin
   }
  }else if(r.temple){
   const {x,z}=camera.position
   const sides=[-z,shrine-x,z,x-shrine]
   const {bars,entryBars,clues,lock}=current.userData
   const lift=story?.grille
   if(bars){
    bars.visible=!r.onward||lift?.side===0
    bars.position.y=lift?.side===0?lift.amount*5.5:0
   }
   lock?.(lift?.turn??0)
   if(entryBars){
    entryBars.visible=r.battleLocked||lift?.side===2
    entryBars.position.y=lift?.side===2?lift.amount*5.5:0
   }
   clues?.(r.trial,t)
   // Only a scripted shot can put the lens outside the room.
   current.userData.walls.forEach((wall,j)=>wall.visible=!story||sides[j]<9.6)
  }
  preview=undefined
  throughDoor(g,camera,current,dawn,village,sheet,sky)
  if(story)sheets.finish(story.next??preview,4)
  // The temple and the first trail share the same approach in Sunvale.
  else sheets.finish(preview??upcoming(g),r.active?3:r.trailOpen?2:1)
  if(!r.active)return
  const climate=r.road?i+1:i
  rain.visible=i===2&&!r.road&&!r.temple&&!camera.isOrthographicCamera
  dust.visible=(i!==2||!!r.road)&&!vaulted
  dust.position.set(.46*sin(t*.57),climate===3?g.pos.y-(t%3):.45*sin(t),.44*cos(.52*t))
  dust.material.color.setHex([0xffeb8c,0xffeb82,0xffb63f,0xffffff][climate])
  flowers.forEach((m,j)=>{
   m.visible=i===1&&!r.temple&&!r.road
   m.material=j<r.lit?moon:j===r.lit?star:dim
   m.rotation.y=t
   m.position.y=1.14+.14*sin(t*3+j)
  })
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
  beacon.visible=!!r.returnSpot&&(!g.storyStone||story?.transport)
  if(beacon.visible){
   beacon.position.set(r.returnSpot.x-shrine,0,r.returnSpot.z)
   glow.scale.setScalar(1+.12*sin(3*t))
   gleams.forEach((m,j)=>{
    const u=(.69*t+j*.375)%1,a=j*2.4+t
    m.position.set(.48*sin(a),.12+1.43*u,.48*cos(a))
    m.scale.set(.044,.095,.044).multiplyScalar(sin(PI*u))
   })
  }
  relic.visible=r.canClaimMoonstone||!!g.storyStone
  relic.rotation.set(0,.38*sin(t*1.4),.31+.12*sin(t*2))
  relic.position.set(g.storyStone?.x??0,g.storyStone?.y??2+.23*sin(t*3),altar.z+(g.storyStone?.z??0))
  relic.scale.setScalar(g.storyStone?.size??1)
  encounters.visible=!camera.isOrthographicCamera
  if(encounters.visible)monsters(g)
 }
}
