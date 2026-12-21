import {lane,ranchWidth,ranchDepth} from './sites.js'

export const furniture=[
 {name:'Cloud armchair',price:4},
 {name:'Maple bookcase',price:6},
 {name:'Star quilt bed',price:8},
 {name:'Clover tea table',price:5},
 {name:'Velvet sofa',price:7},
 {name:'Country kitchen',price:10},
 {name:'Breakfast table & chairs',price:6},
 {name:'Bath suite',price:8},
 {name:'Laundry set',price:6},
 {name:'Writing desk & stool',price:5}
]

// Wall and furnishing footprints in local metres, also used to build the rooms.
// The rear doors lead to a bedroom, bathroom, laundry and second bedroom or study.
export const partitions=[[-2.9,-2.75,.16,4.5],[0,-2.75,.16,4.5],[2.9,-2.75,.16,4.5]]
export const passages=[-4.56,-1.45,1.45,4.56]
let edge=-ranchWidth
for(const door of [...passages,ranchWidth+.86]){
 const end=door-.86
 partitions.push([(edge+end)/2,-.5,end-edge,.16])
 edge=door+.86
}
export const layout=[
 [-2.02,2.87,1.6,1.65],[-4.06,-4.48,2.04,.8],[-5.91,-3.57,2.02,2.44],
 [-3.96,2.77,1.29,1.14],[-6.33,2.8,1.4,3.26],[6.46,2.25,1.2,2.45],
 [3.57,2.64,1.92,3.12],[-1.45,-4.16,2.45,1.29],[1.45,-4.28,2.52,1.21],[4.08,-3.95,1.83,1.78]
]
export const bathFixtures=[[-2.42,-2.36,.69,1.21],[-.56,-2.34,.86,.87]]

// A purchase lives in inventory until it has a pose. Keep all coordinates in
// cottage space, with the entrance at the bottom of the plan (+v).
export function cottagePoint({x,z}){
 const [a,b]=lane[1]
 return [b-z,x-a]
}
export function suggestedSpot(id){
 const [u,v]=layout[id]
 // Fit the adjacent headboard and bookcase between the two bedroom walls.
 return {u:id===1?-4:id===2?-6.05:u,v:id===1?-4.45:id===8?-4.25:v,turn:0}
}

// Clockwise quarter turns, including the sink and toilet relative to the bath.
export function footprint(id,{u,v,turn}){
 const base=layout[id]
 const pieces=id===7?[base,...bathFixtures]:[base]
 return pieces.map(([x,z,w,d])=>{
  let a=x-base[0],b=z-base[1]
  for(let i=0;i<turn;i++)[a,b]=[-b,a]
  return turn%2?[u+a,v+b,d,w]:[u+a,v+b,w,d]
 })
}
const doorways=[[0,4.14,2.04,1.94],...passages.map(u=>[u,-.5,1.32,1.55])]
const intersects=([x,z,w,d],[a,b,width,depth])=>
 Math.abs(x-a)<(w+width)/2-.00001&&Math.abs(z-b)<(d+depth)/2-.00001

// Test routes only while editing. Flood the walkable floor from the entrance,
// expanding every obstacle by the same .31 m radius used in Game.step.
function reachable(boxes,player){
 const stride=2*ranchWidth*10+1,rows=2*ranchDepth*10+1
 const grid=new Uint8Array(stride*rows),queue=new Uint16Array(grid.length)
 const cell=(u,v)=>Math.round((v+ranchDepth)*10)*stride+Math.round((u+ranchWidth)*10)
 for(const [x,z,w,d] of [...partitions,...boxes,[-.89,4.11,.18,1.78]]){
  const left=Math.max(0,Math.ceil((x+ranchWidth-w/2-.31)*10))
  const right=Math.min(stride-1,Math.floor((x+ranchWidth+w/2+.31)*10))
  const top=Math.max(0,Math.ceil((z+ranchDepth-d/2-.31)*10))
  const bottom=Math.min(rows-1,Math.floor((z+ranchDepth+d/2+.31)*10))
  for(let j=top;j<=bottom;j++)grid.fill(1,j*stride+left,j*stride+right+1)
 }
 const directions=[-1,1,-stride,stride]
 let tail=1
 queue[0]=cell(0,4)
 grid[queue[0]]=2
 for(let j=0;j<tail;j++){
  const k=queue[j],col=k%stride
  if(col<=4||col>=stride-5||k<5*stride||k>=stride*(rows-5))continue
  for(const offset of directions){
   const next=k+offset
   if(grid[next])continue
   grid[next]=2
   queue[tail++]=next
  }
 }
 if(passages.some(u=>grid[cell(u,-1)]!==2))return false
 if(!player||player[1]>4.5)return true
 const p=cell(...player)
 return [p,p-1,p+1,p+stride,p-stride].some(i=>grid[i]===2)
}

export function placementIssue(placed,id,pose,player,pet){
 if(!layout[id]||!pose||!Number.isFinite(pose.u)||!Number.isFinite(pose.v)||
  !Number.isInteger(pose.turn)||pose.turn<0||pose.turn>3)return 'Choose a spot inside the cottage'
 const boxes=footprint(id,pose)
 const others=placed.flatMap((item,i)=>item&&i!==id?item.boxes:[])
 for(const box of boxes){
  const [x,z,w,d]=box
  if(Math.abs(x)+w/2>ranchWidth-.12||Math.abs(z)+d/2>ranchDepth-.13||
   partitions.some(wall=>intersects(box,wall)))return 'Keep clear of the walls'
  if(doorways.some(door=>intersects(box,door)))return 'Leave the doorway clear'
  if(intersects(box,[0,-.22,1.04,.44]))return 'Leave room for the sword display'
  if(others.some(other=>intersects(box,other)))return 'Another piece is here'
  if(player&&intersects(box,[...player,.68,.68]))return 'Move away from this spot first'
  if(pet&&intersects(box,[...pet,.52,.52]))return 'Toto is standing here'
 }
 return reachable([...others,...boxes],player)?'':'Leave a path to each room and the exit'
}

function placement(id,{u,v,turn}){
 return {u,v,turn,boxes:footprint(id,{u,v,turn})}
}

export function restoreFurniture(owned,saved){
 const placed=furniture.map(()=>null)
 for(const [id,bought] of owned.entries()){
  if(!bought)continue
  // Older saves only tracked ownership and displayed each piece automatically.
  const row=saved?.[id]
  const pose=saved===undefined?suggestedSpot(id):Array.isArray(row)?{u:row[0],v:row[1],turn:row[2]}:null
  if(pose&&!placementIssue(placed,id,pose))placed[id]=placement(id,pose)
 }
 return placed
}

export function arrangeFurniture(game,id,pose){
 const {owned,placed,moved}=game.home
 if(!moved||game.laneRoom!==1||!Number.isInteger(id)||!owned[id])return false
 if(pose===null){
  if(!placed[id])return false
  placed[id]=null
 }else{
  if(placementIssue(placed,id,pose,cottagePoint(game.pos),cottagePoint(game.pet)))return false
  placed[id]=placement(id,pose)
 }
 return true
}
