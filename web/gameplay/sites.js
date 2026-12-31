// Shared meter-space layout. Local +Z exits a cottage, toward the central street.
const east=Math.PI/2,west=-east
// Local X side and Z end of the stairs in each cottage.
export const stairCorners=[[1,-1],[-1,-1],[1,1],[-1,-1],[1,-1],[1,1]]
export const totoBed={u:1.01,v:1.49,height:.228}
export const clockSite={x:0,z:31.75}
export function atTower(x,z,pad=0){
 return Math.abs(x-clockSite.x)<2.26+pad&&Math.abs(z-clockSite.z)<2.24+pad
}
export const lampLift=1.75
export const sites=[
 [-11,15,east,'Honeycomb Bakery',0xc52635],
 [11,4,west,'Wildmint Apothecary',0x227568],
 [-11,4,east,'The Mapmaker',0x325e87],
 [11,-7,west,'The Weaver',0x96364a],
 [-11,-7,east,'Amberlight Lodge',0xc6800e,1.18],
 [-11,26,east,'Sunvale Grocery',0x69804a]
]
// Keep a full footpath between the loading yard and the front porches.
export const cottageX=31,laneX=21
export const lane=[
 [11,15,west,'Furniture',0x7444ad],
 [-cottageX,14,east,'Your cottage',0x715095],
 [cottageX,4,west,'Ivy & Kit',0x267860],
 [-cottageX,-6,east,'Otis',0xb74732]
]
// Ranch houses face the lanes. Local +Z points out of the front door.
export const ranchWidth=7.2,ranchDepth=5
// The fence stops short of the house on both sides for walk-in access.
export const backFence=ranchDepth+8,sideEnd=ranchDepth+3.2
export const villageSide=cottageX+backFence+3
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
 [-27.5,4.6],[28.5,15],[-31.5,4],[25.5,-7],[-25.3,-16],[-30.5,-17],[31.5,-7],[-16.9,26],[21.3,27.8],[19,-19.5],[-27.5,24.5],
 [-33.5,25],[31.5,24],[28.5,-13],[-34.5,-17],[-34.5,4],[27.5,19],[27.5,29],[-14.7,32],
 [-40,25],[-40,-17],[40,-10],[41,18],[38,25]
]
// These trees grow only on the vacant west lot. Leave a gap down the middle.
export const cottageTrees=[
 [...lotPoint(1,-4,2.4),.84],
 [...lotPoint(1,1.75,-2.2),.97],
 [...lotPoint(1,3.8,6),.78]
]
export const pickupDuration=1.24
// A level loading yard keeps the wooden crates seated on the ground.
export const yard={left:15.35,right:laneX-1.4,north:-14.25,south:.35}
// The obelisk slides away from the western entrance. Measure eastward from the lip of the first step.
export const court={x:5.05,y:-.78,z:26.6,width:3.72,length:6,run:3,depth:1.56,steps:6,rim:.42,plinth:2.2}
export const clearing={x:-16.1,z:-16.5}
const hillside=(x,z)=>.118*(20-z)+.032*Math.abs(x)+.35*Math.sin(.36*x+.13*z)+.15*Math.cos(.6*z)
const grassLevel=hillside(clearing.x,clearing.z)
export function height(x,z){
 const grade=(a,b)=>.118*(20-b)+.032*Math.abs(a)
 let y=hillside(x,z)
 // Blend the flat patch under the chest into the surrounding meadow.
 const d2=(x-clearing.x)**2+(z-clearing.z)**2
 if(d2<9){
  const t=Math.max(0,(Math.sqrt(d2)-1.16)/1.84)
  y=grassLevel+(y-grassLevel)*t*t*(3-2*t)
 }
 for(const lot of buildings){
  const [a,b,yaw,,,width=1]=lot,ranch=Math.abs(a)>20
  const dx=x-a,dz=z-b,u=dx*Math.cos(yaw)-dz*Math.sin(yaw),v=dx*Math.sin(yaw)+dz*Math.cos(yaw)
  const end=ranch?(v>0?ranchDepth+porchDepth+.16:backFence+.5):3.55
  const across=(Math.abs(u)-(ranch?ranchWidth+.35:4*width))/(ranch?2.4:1.8)
  const approach=(Math.abs(v)-end)/(ranch&&v>0?3.4:1.8)
  const f=Math.max(0,Math.min(1,Math.max(across,approach)))
  y=grade(a,b)+(y-grade(a,b))*f*f*(3-2*f)
 }
 const d=Math.max(yard.left-x,x-yard.right,yard.north-z,z-yard.south)
 if(d<2.5){
  const t=Math.max(0,Math.min(1,(d-1)/1.5))
  const flat=floor(sites[3][0],sites[3][1])-.22
  y=flat+(y-flat)*t*t*(3-2*t)
 }
 // Keep the stone rails level and soften the bank into the lawn.
 const border=Math.max(court.x-x,x-court.x-court.length-court.plinth,Math.abs(z-court.z)-court.width/2)
 if(border<2.3){
  const t=Math.max(0,(border-.8)/1.5)
  y=court.y+(y-court.y)*t*t*(3-2*t)
 }
 return y
}
export const floor=(a,b)=>.118*(20-b)+.032*Math.abs(a)+.082
export function world(i,u,v){
 const [a,b,r,,,width=1]=sites[i]
 u*=width
 return [a+u*Math.cos(r)+v*Math.sin(r),b-u*Math.sin(r)+v*Math.cos(r)]
}

// Local coordinates of the curved cottage roof, shared with the Weaver climb.
export const roofRun=4.274,overhang=3.626
export const weaverRoof={ridge:7.28,bow:1.74}
export function roofRise(guild,x,z){
 const t=Math.abs(x)/roofRun
 return 4.035+.143*(z/overhang)**4+(guild.ridge-4.035)*Math.max(0,1-t)**guild.bow+.289*t**13
}
