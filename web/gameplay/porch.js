import {lane,lotPoint,floor,ranchDepth,porchDepth,porchWidth} from './sites.js'

// Local distances from the front wall. Keep the chairs opposite the garden,
// wagon or woodpile and leave a clear approach down the middle.
export const porchPosts=[1.49,porchWidth-.19],postLine=porchDepth-.25
export const chairs=[[2.69,1.31,.39],[5.31,1.45,-.36]]
export const teaTable=[4,1.5],orangePot=[-5.32,1.41]
export const seatSide=i=>i===1?1:-1

// The runners and both riders use the same rolling contact.
export const rockRadius=1.56
export function rockAngle(t,phase){
 return (.072+.042*Math.sin(.55*t+phase))*Math.sin(2.27*t+phase*2.4)
}
const seats=lane.map(([a,b,facing],house)=>chairs.map(([u,v,turn],index)=>{
 const sign=seatSide(house)
 const [x,z]=lotPoint(house,u*sign,ranchDepth+v)
 return {house,index,x,y:floor(a,b),z,yaw:facing+turn*sign,phase:2*house+index}
}))

export function nearbyChair(g){
 if(g.reaches.active||g.sleeping||g.jump||g.up>0||g.spin||g.upstairs)return
 const {x,z}=g.pos
 let nearest,range=2.12
 for(let i=g.home.moved?1:2;i<lane.length;i++){
  const [a,b]=lane[i]
  const front=(a-x)*Math.sign(a)-ranchDepth
  if(front<1||front>3.6||Math.abs(z-b)>porchPosts[1])continue
  for(const seat of seats[i]){
   const d=Math.hypot(x-seat.x,z-seat.z)
   if(d>=range)continue
   nearest=seat
   range=d
  }
 }
 return nearest
}

export function sitDown(g,seat){
 // Keep the walkable positions for getting back up and for map travel.
 g.porchSeat={seat,other:seats[seat.house][1-seat.index],start:g.t,rise:null,yaw:0,pitch:.097}
 g.petRunning=g.moving=g.swordHeld=false
 g.petPace=g.pace=g.tracking=g.sniff=0
 g.scent=null
}
export function standUp(g){
 const rest=g.porchSeat
 if(rest.rise===null)rest.rise=g.t
}
export function restTime(g){
 const {start,rise}=g.porchSeat
 return rise===null?g.t-start:Math.max(0,Math.min(1.15,rise-start)-(g.t-rise)*1.75)
}

export function porchAt(x,z){
 for(let i=1;i<lane.length;i++){
  const [a,b]=lane[i],front=(a-x)*Math.sign(a)-ranchDepth
  if(front>=0&&front<=porchDepth&&Math.abs(z-b)<=porchWidth)return i
 }
 return -1
}

export function porchBlocked(i,u,v,r,fruit){
 const a=Math.abs(u)
 if(porchPosts.some(x=>Math.abs(a-x)<.18+r&&Math.abs(v-postLine)<.18+r))return true
 if(Math.abs(a-porchPosts[1])<.09+r&&v<postLine+r)return true
 if(Math.abs(a-4.96)<1.06+r&&v<.61+r)return true
 if(i===1&&fruit&&Math.hypot(u-orangePot[0],v-orangePot[1])<1.03+r)return true
 if(i>1&&Math.abs(u-3.06)<.83+r&&v<1.04+r)return true
 const x=u*seatSide(i)
 if(Math.hypot(x-teaTable[0],v-teaTable[1])<.46+r)return true
 for(const [cx,cz,yaw] of chairs){
  const dx=x-cx,dz=v-cz,s=Math.sin(yaw),c=Math.cos(yaw)
  const across=Math.abs(dx*c-dz*s),along=dx*s+dz*c
  if(across<.68+r&&Math.abs(along)<.66+r)return true
  if(Math.abs(across-.48)<.07+r&&along>-.91-r&&along<1.03+r)return true
 }
 return false
}
