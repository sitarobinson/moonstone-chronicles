// Shared meter-space layout. Local +Z exits a cottage, toward the central street.
const east=Math.PI/2,west=-east
// Local X side and Z end of the stairs in each cottage.
export const stairCorners=[[1,-1],[-1,-1],[1,1],[-1,-1],[1,-1],[1,1]]
export const totoBed={u:1.01,v:1.49,height:.228}
export const clockSite={x:-15,z:-17.5}
export const lampLift=1.75
export const sites=[
 [-11,15,east,'Honeycomb Bakery',0xb83e20],
 [11,4,west,'Wildmint Apothecary',0x227568],
 [-11,4,east,'The Mapmaker',0x325e87],
 [11,-7,west,'The Weaver',0x96364a],
 [-11,-7,east,'Amberlight Lodge',0xae5b22,1.18],
 [11,15,west,'Sunvale Grocery',0x69804a]
]
// The landscape and collision system share the same trunk positions.
export const grove=[[-17,13],[17,13],[-17,3],[17,-6],[-19,-16],[-19,-9],[18,1],[-8,23],[8,24],[15,-16],[-18,19]]
// Reserve the middle of these workbenches for a sunstone chest.
export const chestHomes=[5,0,3]
export function height(x,z){
 const grade=(a,b)=>.118*(20-b)+.032*Math.abs(a)
 let y=grade(x,z)+.35*Math.sin(.36*x+.13*z)+.15*Math.cos(.6*z)+Math.max(0,Math.abs(x)-17)*(.36+.19*Math.sin(.21*z))
 for(const [a,b,yaw,,,width=1] of sites){
  const dx=x-a,dz=z-b,u=dx*Math.cos(yaw)-dz*Math.sin(yaw),v=dx*Math.sin(yaw)+dz*Math.cos(yaw)
  const f=Math.max(0,Math.min(1,(Math.max(Math.abs(u)-4*width,Math.abs(v)-3.55))/1.8))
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
