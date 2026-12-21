// Shared meter-space layout. Local +Z exits a cottage, toward the central street.
const east=Math.PI/2,west=-east
// Local X side and Z end of the stairs in each cottage.
export const stairCorners=[[1,-1],[-1,-1],[1,1],[-1,-1],[1,-1],[1,1]]
export const totoBed={u:1.01,v:1.49,height:.228}
export const clockSite={x:0,z:30}
export const lampLift=1.75
export const sites=[
 [-11,15,east,'Honeycomb Bakery',0xb83e20],
 [11,4,west,'Wildmint Apothecary',0x227568],
 [-11,4,east,'The Mapmaker',0x325e87],
 [11,-7,west,'The Weaver',0x96364a],
 [-11,-7,east,'Amberlight Lodge',0xae5b22,1.18],
 [-11,26,east,'Sunvale Grocery',0x69804a]
]
// Leave an eight metre street between the shop backs and the cottages.
export const lane=[
 [11,15,west,'Cedar & Peg',0x965027],
 [-27.5,14,east,'Your cottage',0x715095],
 [27.5,4,west,'Ivy & Kit',0x267860],
 [-27.5,-6,east,'Otis',0xb74732]
]
// Ranch houses face the lanes. Local +Z points out of the front door.
export const ranchWidth=7.2,ranchDepth=5
export const porchWidth=6.62,porchDepth=2.44
export const lotDepth=i=>i?ranchDepth:3
export function lotPoint(i,u,v){
 const [a,b]=lane[i],side=Math.sign(a)
 return [a-v*side,b+u*side]
}
export const laneDoors=lane.map((_,i)=>lotPoint(i,0,lotDepth(i)))
const buildings=[...sites,...lane]
// The landscape and collision system share the same trunk positions.
export const grove=[
 [-24,4.6],[25,15],[-28,4],[22,-7],[-21.8,-16],[-27,-17],[28,-7],[-16.9,26],[9.5,24.5],[15,-17],[-24,24.5],
 [-30,25],[28,24],[25,-13],[-31,-17],[-31,4],[24,19],[24,29],[-14.7,32]
]
// Reserve the middle of these workbenches for a sunstone chest.
export const pickupDuration=1.24
export const chestHomes=[5,0,3]
export function height(x,z){
 const grade=(a,b)=>.118*(20-b)+.032*Math.abs(a)
 let y=grade(x,z)+.35*Math.sin(.36*x+.13*z)+.15*Math.cos(.6*z)+Math.max(0,Math.abs(x)-31)*(.36+.19*Math.sin(.21*z))
 for(const lot of buildings){
  const [a,b,yaw,,,width=1]=lot,ranch=Math.abs(a)>20
  const dx=x-a,dz=z-b,u=dx*Math.cos(yaw)-dz*Math.sin(yaw),v=dx*Math.sin(yaw)+dz*Math.cos(yaw)
  const end=ranch?ranchDepth+(v>0?porchDepth+.16:1.1):3.55
  const across=(Math.abs(u)-(ranch?ranchWidth+.35:4*width))/(ranch?2.4:1.8)
  const approach=(Math.abs(v)-end)/(ranch&&v>0?3.4:1.8)
  const f=Math.max(0,Math.min(1,Math.max(across,approach)))
  y=grade(a,b)+(y-grade(a,b))*f*f*(3-2*f)
 }
 return y
}
export const floor=(a,b)=>.118*(20-b)+.032*Math.abs(a)+.082
export function world(i,u,v){
 const [a,b,r,,,width=1]=sites[i]
 u*=width
 return [a+u*Math.cos(r)+v*Math.sin(r),b-u*Math.sin(r)+v*Math.cos(r)]
}
