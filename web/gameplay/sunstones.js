import {MathUtils,Vector3} from 'three'
import {sites,floor,height,court,clearing,overhang,roofRun,roofRise,weaverRoof} from './sites.js'

// Follow the lowest courses of shingles along the north eave. The raised
// corners share the same curve as the cottage mesh, including its back trim.
const [shopX,shopZ]=sites[3],level=floor(shopX,shopZ)
export const tiles={x:shopX,z:shopZ-3.53,w:2*overhang,d:2*(roofRun-3.53)}
export function tileHeight(x,z){
 const u=MathUtils.clamp(shopZ-z,roofRun-tiles.d,roofRun)
 const v=MathUtils.clamp(shopX-x,-overhang,overhang)
 return level+roofRise(weaverRoof,u,v)+.117
}
export const awning={x:shopX+5.06,z:tiles.z,w:2.86,d:2.53,y:level+3.25}
// Three identical crates. Only a pair can reach the striped awning.
const size=1.82,rise=1.16,stance=.84,reach=size/2+stance
export const crates=[0,1,2].map(i=>{
 const x=awning.x-.24+i*(size+.11),z=shopZ+3.36
 return {x,z,w:size,h:rise,d:size,y:height(x,z)+rise,yaw:0,slopeX:0,slopeZ:0,base:null}
})
const carryTime=.54,turnTime=.42,stackTime=1.05,quarter=Math.PI/2
export const carryLift=.46
const covered=(g,box)=>g.crates.some(top=>top.base===box)

// Choose the nearest clear face. The normal points from the wood toward
// the traveler and stays fixed while the camera turns.
export function nearbyDelivery(g){
 if(g.crateGrip||g.reaches.active||g.porchSeat||g.room>=0||g.laneRoom>=0||g.jump||g.up>0||g.spin||g.journal)return
 const {x,z}=g.pos
 let nearest,best=1.6
 for(const box of g.crates){
  const dx=x-box.x,dz=z-box.z
  const across=Math.abs(dx)-size/2,along=Math.abs(dz)-size/2
  const gap=Math.max(across,along)
  if(gap<0||gap>=best||Math.min(across,along)>.08)continue
  if(covered(g,box))continue
  if(g.supportAt(x,z))return
  const nx=across>along?Math.sign(dx):0,nz=nx?0:Math.sign(dz)
  const px=box.x+nx*reach,pz=box.z+nz*reach
  if(g.solid(px,pz,.31,true)||g.solid((px+x)/2,(pz+z)/2,.31,true))continue
  nearest={box,nx,nz,depth:size/2}
  best=gap
 }
 return nearest
}

// Test both the load and the carrier against the same world geometry as
// walking. Ignore only the moving box's old position, including during turns.
function clearLoad(g,x,z,span=size){
 return !g.solid(x,z,span/2+.01,true,-Infinity,g.crateGrip.box)
}

function fits(g,x,z){
 const {box,nx,nz}=g.crateGrip
 return clearLoad(g,x,z)&&!g.solid(x+nx*reach,z+nz*reach,.31,true,-Infinity,box)
}

// Sample the ground under the four corners. The load is level in her hands
// and settles onto the grade as she lowers it.
function settle(box,lift=0,feet=0){
 const {x,z,h}=box
 const held=lift/carryLift
 if(held===1){
  box.y=feet+h
  box.slopeX=box.slopeZ=0
  return
 }
 const w=size/2,d=size/2
 const a=height(x-w,z-d),b=height(x+w,z-d),c=height(x-w,z+d),e=height(x+w,z+d)
 const slope=v=>MathUtils.clamp(v,-.24,.24)*(1-held)
 box.slopeX=slope((b-a+e-c)/(4*w))
 box.slopeZ=slope((c-a+e-b)/(4*d))
 box.y=h+MathUtils.lerp((a+b+c+e)/4,feet,held)
}

export function surfaceHeight(surface,x,z){
 if(surface===tiles)return tileHeight(x,z)
 if(surface===awning)return surface.y
 return surface.y+(x-surface.x)*surface.slopeX+(z-surface.z)*surface.slopeZ
}

// Sweep the corners around the traveler's feet before committing to the
// turn. If the preferred direction is blocked, try the other shoulder.
export function turnDelivery(g){
 const grip=g.crateGrip
 if(!grip||grip.turn||grip.stack||grip.placing||grip.time<carryTime)return false
 const {box,nx,nz}=grip
 const angle=Math.atan2(nx,nz)
 for(const delta of [-quarter,quarter]){
  let clear=true
  for(let i=1;i<=24;i++){
   const a=delta*i/24,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a))
   const x=g.pos.x-reach*Math.sin(angle+a),z=g.pos.z-reach*Math.cos(angle+a)
   if(!clearLoad(g,x,z,size*(c+s))){
    clear=false
    break
   }
  }
  if(clear){
   grip.turn={angle,delta,yaw:box.yaw,time:0}
   return true
  }
 }
 g.event('info','Move away from the obstacle to turn the crate.','crate')
 return false
}

function pivot(g,dt){
 const grip=g.crateGrip,{turn,box}=grip
 turn.time+=dt
 const t=MathUtils.smoothstep(turn.time,0,turnTime)
 const a=turn.delta*t
 g.face=turn.angle+a
 grip.nx=Math.sin(g.face)
 grip.nz=Math.cos(g.face)
 if(t===1){
  grip.nx=Math.round(grip.nx)
  grip.nz=Math.round(grip.nz)
  grip.turn=null
 }
 box.yaw=turn.yaw+a
 box.x=g.pos.x-grip.nx*reach
 box.z=g.pos.z-grip.nz*reach
}

// Only offer a stack when the held crate is directly facing a single one.
// Passing beside a crate always leaves ordinary placement available.
function stackTarget(g){
 const {box,nx,nz,time,turn}=g.crateGrip
 if(time<carryTime||turn)return
 return g.crates.find(base=>{
  if(base===box||base.base||covered(g,base))return false
  const dx=box.x-base.x,dz=box.z-base.z
  const ahead=dx*nx+dz*nz
  return ahead>size&&ahead<size+.56&&Math.abs(dx*nz-dz*nx)<.65&&
   !g.solid(base.x+nx*reach,base.z+nz*reach,.31,true,-Infinity,box)
 })
}

export function cratePrompt(g){
 const grip=g.crateGrip
 if(!grip){
  const found=nearbyDelivery(g)
  return found&&(found.box.base?'Lift top crate':'Lift crate')
 }
 if(grip.placing||grip.stack)return ''
 return stackTarget(g)?'Stack crate':'Place crate · Space to turn · WASD / arrows'
}

export function handleCrate(g){
 const grip=g.crateGrip
 if(grip){
  if(grip.stack||grip.placing)return true
  const base=stackTarget(g)
  if(base)grip.stack={base,x:grip.box.x,z:grip.box.z,t:0}
  grip.placing=true
  return true
 }
 const found=nearbyDelivery(g)
 if(!found)return false
 const {box,nx,nz}=found
 g.crateGrip={...found,from:g.pos.clone(),time:0,reach:0,lift:0,placing:false}
 if(box.base){
  const x=box.x+nx*(size+.1),z=box.z+nz*(size+.1)
  if(!fits(g,x,z)){
   g.crateGrip=null
   g.event('info','Try lifting the top crate from another side.','crate')
   return true
  }
  g.crateGrip.stack={base:box.base,x,z,t:1}
 }
 g.swordHeld=false
 return true
}

function seatCrate(box,base){
 Object.assign(box,{base,x:base.x,z:base.z,y:base.y+rise,slopeX:base.slopeX,slopeZ:base.slopeZ})
}

function climbHint(g){
 const top=g.crates.find(box=>box.base)
 if(!top||Math.hypot(top.x-awning.x,top.z-awning.z)>3.3)return
 const step=g.crates.find(box=>box!==top&&box!==top.base)
 const ready=Math.hypot(step.x-top.x,step.z-top.z)<3.05
 g.event('info',ready?'Jump from the single crate to the stack, then onto the awning.':
  'Set the last crate beside the stack for a first step.','crate')
}

// Play the same lift, step and release backwards to take the top crate off.
function moveStack(g,dt){
 const grip=g.crateGrip,{box,stack,placing,nx,nz}=grip
 const {base,x,z}=stack
 const t=stack.t=MathUtils.clamp(stack.t+(placing?dt:-dt)/stackTime,0,1)
 const slide=MathUtils.smoothstep(t,.24,.73),lower=MathUtils.smoothstep(t,.73,.85)
 grip.reach=1-MathUtils.smoothstep(t,.85,1)
 grip.lift=carryLift
 box.x=MathUtils.lerp(x,base.x,slide)
 box.z=MathUtils.lerp(z,base.z,slide)
 const px=box.x+nx*reach,pz=box.z+nz*reach
 g.pos.x=placing?px:MathUtils.lerp(grip.from.x,px,grip.reach)
 g.pos.z=placing?pz:MathUtils.lerp(grip.from.z,pz,grip.reach)
 g.face=Math.atan2(nx,nz)
 const start=height(x+nx*reach,z+nz*reach)+carryLift
 const high=Math.max(start,base.y)+.17
 box.y=rise-carryLift+MathUtils.lerp(start,high,MathUtils.smoothstep(t,0,.24))-(high-base.y)*lower
 box.slopeX=base.slopeX*lower
 box.slopeZ=base.slopeZ*lower
 if(t===1){
  seatCrate(box,base)
  g.crateGrip=null
  climbHint(g)
 }else if(t===0){
  box.base=null
  grip.stack=null
  grip.time=carryTime
 }
}

// Fast travel can interrupt a lift or a turn. Leave the box on the ground
// with its collision footprint square to the street.
export function releaseDelivery(g){
 if(g.crateGrip.stack)return seatCrate(g.crateGrip.box,g.crateGrip.stack.base)
 if(g.crateGrip.turn)pivot(g,turnTime)
 settle(g.crateGrip.box)
}

export function moveDelivery(g,dt,forward,right){
 const grip=g.crateGrip,{box,from,placing,nx,nz}=grip
 if(grip.stack)return moveStack(g,dt)
 if(grip.turn)return pivot(g,dt)
 grip.time=MathUtils.clamp(grip.time+(placing?-dt:dt),0,carryTime)
 grip.reach=MathUtils.smoothstep(grip.time,0,.24)
 grip.lift=carryLift*MathUtils.smoothstep(grip.time,.24,carryTime)
 const speed=Math.hypot(forward,right)
 if(grip.time===carryTime&&speed>.01){
  const step=dt*2.7/Math.max(1,speed),c=Math.cos(g.yaw),s=Math.sin(g.yaw)
  const x=box.x+(right*c+forward*s)*step
  const z=box.z+(right*s-forward*c)*step
  if(fits(g,x,box.z))box.x=x
  if(fits(g,box.x,z))box.z=z
 }
 if(!placing){
  g.pos.x=MathUtils.lerp(from.x,box.x+nx*reach,grip.reach)
  g.pos.z=MathUtils.lerp(from.z,box.z+nz*reach,grip.reach)
 }
 settle(box,grip.lift,height(g.pos.x,g.pos.z))
 g.face=Math.atan2(nx,nz)
 if(placing&&grip.time===0){
  g.crateGrip=null
  climbHint(g)
 }
}

export const vault=1,roof=2
export const chests=[
 new Vector3(clearing.x,height(clearing.x,clearing.z),clearing.z),
 new Vector3(court.x+court.length-1.07,court.y-court.depth,court.z),
 new Vector3(shopX,tileHeight(shopX,tiles.z),tiles.z)
]
export const chestYaw=[0,-Math.PI/2,Math.PI/2]
export const slideSeconds=1.75
export function statueSlide(g){
 return g.opened[vault]?1:MathUtils.smoothstep(g.t-g.statueAt,0,slideSeconds)
}
export function atStatue(g){
 const {x,z}=g.pos
 return !g.jump&&g.up<=0&&x<court.x&&x>court.x-2.15&&Math.abs(z-court.z)<court.width/2&&
  g.statueAt===Infinity&&!g.opened[vault]
}
export function inCourt(x,z,approach=0){
 return x>=court.x-approach&&x<court.x+court.length&&Math.abs(z-court.z)<court.width/2
}
export function stairHeight(x){
 // Match the tread centres without jolting the camera at each riser.
 return court.y-court.depth*MathUtils.clamp((x-court.x)/court.run,0,1)
}
// Below the eaves the Weaver's walls and shop floor still own collisions.
export function onRoof(x,z,feet,pad=0){
 return feet>=awning.y-.1&&Math.abs(x-tiles.x)<=tiles.w/2+pad&&Math.abs(z-tiles.z)<=tiles.d/2+pad
}
export function stepAt(x,z,pad=0,boxes=crates,feet=Infinity,ignore){
 if(onRoof(x,z,feet,pad))return tiles
 if(Math.abs(x-awning.x)<=awning.w/2+pad&&Math.abs(z-awning.z)<=awning.d/2+pad)return awning
 let top
 for(const box of boxes){
  if(box===ignore||Math.abs(x-box.x)>1.4+pad||Math.abs(z-box.z)>1.4+pad)continue
  const dx=x-box.x,dz=z-box.z,c=Math.cos(box.yaw),s=Math.sin(box.yaw)
  if(Math.abs(dx*c-dz*s)<=size/2+pad&&Math.abs(dx*s+dz*c)<=size/2+pad&&(!top||box.y>top.y))top=box
 }
 return top
}
export function courtFootprint(x,z,r){
 return x>court.x-r&&x<court.x+court.length+court.plinth+r&&Math.abs(z-court.z)<court.width/2+court.rim+r
}
export function treasureBlocked(x,z,r,feet,boxes=crates,ignore,open=false){
 // Only the west end opens. The curbs, rear wall and statue remain solid.
 if(courtFootprint(x,z,r)&&(!open||Math.abs(z-court.z)>court.width/2-r||x>court.x+court.length-r))return true
 for(let i=0;i<chests.length;i++){
  const c=chests[i]
  if(Math.abs(c.x-x)>2+r||i===roof&&feet<awning.y-.1)continue
  if(Math.hypot(c.x-x,c.z-z)<r+(i===vault?.92:i===roof?.57:.65))return true
 }
 const surface=stepAt(x,z,r,boxes,feet,ignore)
 if(surface===tiles){
  // Only the rising slope toward the ridge is a barrier. The exposed
  // eaves drop to the street once her feet clear the last tile.
  if(z>tiles.z+tiles.d/2-.08)return true
  return feet<tileHeight(x,z)-.045
 }
 return !!surface&&feet<surfaceHeight(surface,x,z)-.035
}
