// A path is a chain of island centres in local metres. The same discs
// and rectangular bridge decks determine the scenery and walking surface.
const start=[0,18],end=[0,-18]
// Leave a clear lane between the temple's back wall and the first side bridge.
export const landingZ=30.75,approachLength=landingZ-21
export const gateShrubs=[-1,1].flatMap(side=>Array.from({length:6},(_,j)=>({
 x:side*(3.9+.3*Math.sin(j)),z:-1.7-j*1.48,w:2.01,h:1.45+.63*Math.cos(j),d:1.55
})))
// Generate the four clumps once per bank. The scenery and collision checks
// use these same centers, independent of the order sheets are loaded.
function planting(banks){
 let seed=27
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 return banks.flatMap(([x,z])=>Array.from({length:4},(_,j)=>{
  const angle=Math.PI*(.25+j*.5)+(random()-.5)*.18
  return {x:x+4.63*Math.sin(angle),z:z+4.63*Math.cos(angle),size:.73+.52*random(),angle,j}
 }))
}
function crossing(name,sky,water,turf,rest,paths){
 const banks=[],bridges=[]
 for(const path of paths)path.forEach(([x,z],j)=>{
  if(!banks.some(([a,b])=>x===a&&z===b))banks.push([x,z])
  if(!j)return
  const [a,b]=path[j-1]
  bridges.push([(x+a)/2,(z+b)/2,x!==a])
 })
 return {name,sky,water,turf,rest,banks,bridges,plants:planting(banks)}
}
export const crossings=[
 crossing('Firefly Marsh',0x503866,0x255876,0x60905b,[-12,-6],[
  [start,[0,6],[-12,6],[-12,-6]],
  [[0,6],[12,6],[12,-6],[0,-6],end],
  [[12,6],[12,18]]
 ]),
 crossing('Lotus Delta',0x18585e,0x177e89,0x52a466,[-12,-6],[
  [start,[12,18],[12,6],[0,6],[0,-6],[12,-6],[12,-18],end],
  [start,[-12,18],[-12,6],[0,6]],
  [[-12,6],[-12,-6],[0,-6]]
 ]),
 crossing('Frostwind Pass',0x6578a4,0x476194,0xc2e3f2,[12,-18],[
  [start,[-12,18],[-12,6],[0,6],[0,-6],[12,-6],[12,-18],end],
  [start,[12,18],[12,6]],
  [[0,-6],[-12,-6],[-12,-18]]
 ])
]
// Stepping on both seed beds grows the final string of lily pads.
export const seedBeds=[[-12,-6],[12,6]]
export const growingBridge=(x,z)=>x===6&&z===-18
export const bankRadius=5.1,deckWidth=4.6
export function onCrossing(road,x,z,r,grown){
 if(road.banks.some(([a,b])=>Math.hypot(x-a,z-b)<bankRadius-r)){
  for(const plant of road.plants){
   const dx=x-plant.x,dz=z-plant.z
   if(Math.abs(dx)>1.6+r||Math.abs(dz)>1.6+r)continue
   // Cover the big mushroom cap and the two smaller stems beside it.
   const radius=road===crossings[0]?.78*plant.size:road===crossings[1]?.86*plant.size:.88
   if(dx*dx+dz*dz<(radius+r+.14)**2)return false
   if(road===crossings[0])for(const s of [-1,1])
    if((dx-s*.57)**2+(dz+s*.28)**2<(.38*plant.size+r+.08)**2)return false
  }
  return true
 }
 return road.bridges.some(([a,b,east])=>{
  if(!grown&&road===crossings[1]&&growingBridge(a,b))return false
  const dx=Math.abs(x-a),dz=Math.abs(z-b)
  return (east?dx:dz)<4&&(east?dz:dx)<deckWidth/2-r
 })
}
