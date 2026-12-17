// A path is a chain of island centres in local metres. The same discs
// and rectangular bridge decks determine the scenery and walking surface.
const start=[0,18],end=[0,-18]
function crossing(name,sky,water,turf,rest,paths){
 const banks=[],bridges=[]
 for(const path of paths)path.forEach(([x,z],j)=>{
  if(!banks.some(([a,b])=>x===a&&z===b))banks.push([x,z])
  if(!j)return
  const [a,b]=path[j-1]
  bridges.push([(x+a)/2,(z+b)/2,x!==a])
 })
 return {name,sky,water,turf,rest,banks,bridges}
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
 if(road.banks.some(([a,b])=>Math.hypot(x-a,z-b)<bankRadius-r))return true
 return road.bridges.some(([a,b,east])=>{
  if(!grown&&road===crossings[1]&&growingBridge(a,b))return false
  const dx=Math.abs(x-a),dz=Math.abs(z-b)
  return (east?dx:dz)<4&&(east?dz:dx)<deckWidth/2-r
 })
}
