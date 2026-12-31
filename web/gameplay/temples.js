import {challenges} from './wingChallenges.js'
import {Vector3} from 'three'
import {galleries,guardians,rivals} from './regions.ts'

// The wall indices follow the rotations of the four meshes in dungeon.js.
export const shrine=800
export const returnSpot=new Vector3(shrine,0,0)
export const exits=[
 new Vector3(shrine,0,-9),new Vector3(shrine-9,0,0),
 new Vector3(shrine,0,8),new Vector3(shrine+9,0,0)
]
export const directions=['North','West','South','East']
export const [innerGate,,door]=exits
// West starts in a quiet room. East starts with a roaming sentry. Keep
// the original room numbers so adventures saved in a puzzle still load.
export const layout=[
 [1,3,-1,6],
 [2,null,0,null],
 [null,null,1,null],
 [5,null,null,0],
 [null,null,6,null],
 [null,null,3,null],
 [4,0,null,null]
]

const points=row=>row.map(([x,z])=>new Vector3(shrine+x,0,z))
const grid=Array.from({length:9},(_,j)=>[(j%3-1)*2.75,(Math.floor(j/3)-1)*2.75])
const dials=points([[-4.4,0],[0,0],[4.4,0]])
const bells=points([[-4,-2],[0,-2],[4,-2],[0,3]])
const mosaic=points(grid)
const cards=points(Array.from({length:8},(_,j)=>[(j%4-1.5)*3.15,j<4?-2.13:2.13]))
const fruit=points([-2,-1,0,1,2].map(k=>[k*2.58,2.3]))
const arrows=points([-1.5,-.5,.5,1.5].map(k=>[k*2.58,5.1]))
const track=points([[0,5.5],[0,-5.5]])
export const gusts=[3,0,-3]
export const iceBlocks=[0,1,4,7,19,21]
export const iceGoal=12
export const iceX=i=>(i%5-2)*1.98
export const iceZ=i=>(Math.floor(i/5)-2)*1.98-1.51
export const puzzles=[
 [
  {name:'Sunlit Path',kind:'path',pads:mosaic,step:2.75,start:6,end:2},
  {name:'Orrery',kind:'dial',pads:dials,start:[3,1,1],goal:[0,1,0]}
 ],[
  {name:'Moth Choir',kind:'echo',pads:bells,song:[0,2,1,2,0,1]},
  {name:'Moonlit Pairs',kind:'pairs',pads:cards,symbols:[1,2,0,3,2,3,1,0],start:Array(8).fill(0)}
 ],[
  {name:'Riverbed',kind:'flow',pads:mosaic,bends:[0,1,2,6,7,8],start:[3,2,1,1,0,1,1,2,0]},
  {name:'Orchard Scales',kind:'balance',pads:fruit,weights:[1,2,3,4,6],start:Array(5).fill(0)}
 ],[
  {name:'Glacier Lock',kind:'ice',pads:arrows,start:[20]},
  {name:'Wind Tunnel',kind:'wind',pads:track}
 ]
]
export function newWings(area){
 return puzzles[area].map(p=>({...p,solved:false,turns:Array.isArray(p.start)?p.start.slice():[],trail:[],note:0,playing:-1,heard:-1}))
}
// Restored-world previews should display completed apparatus, too.
export function completeWings(trial){
 for(const f of trial.sentries)f.hp=0
 for(const p of trial.challenges)p.solved=true
 for(const p of trial.wings){
  p.solved=true
  if(p.kind==='balance')p.turns=[0,1,0,0,1]
  if(p.kind==='flow')p.turns=[2,1,2,0,0,0,0,3,0]
 }
}
export function roomName(area,room){
 if(room>=5)return challenges[area][room-5].name
 return room===-1?'Outside':room===0?galleries[area]:room===1?rivals[area]:room===2?guardians[area]:puzzles[area][room-3].name
}
export function roomClear(trial,room){
 if(room>=5)return trial.challenges[room-5].solved
 if(room===0)return trial.lights.every(Boolean)
 if(room===1)return trial.guards.every(f=>!f.hp)
 return trial.wings[room-3].solved
}
export const seals=[3,0,4]
export function earned(trial,id){
 return roomClear(trial,id)&&(id===0||roomClear(trial,id+2))
}
export function unlocked(trial,room,to){
 if(to===null)return false
 if(to===5||room===6&&to===4)return roomClear(trial,room)
 if(room===0&&to===1)return seals.every(id=>earned(trial,id))
 if(to===2)return roomClear(trial,1)&&seals.every(id=>earned(trial,id))
 return true
}
export function puzzleHint(p){
 if(p.kind==='path')return 'Walk from the star to the diamond. Step on each disc once. No diagonals.'
 if(p.kind==='echo'){
  if(p.playing>=0)return 'Bells · '+p.song.slice(0,p.heard+1).map(n=>n+1).join('  ›  ')
  if(p.note)return p.note+' of '+p.song.length+' bells correct'
  return 'Play at the gold stand and repeat the sequence. Bells 1 to 3 run west to east.'
 }
 if(p.kind==='flow')return 'Turn the channels with E. Connect all nine to the glowing source and the far basin.'
 if(p.kind==='pairs')return 'Reveal two symbols with E. Find all four matching pairs.'
 if(p.kind==='balance'){
  const right=fruitWeight(p)
  return 'Move fruit with E until both baskets balance. Left '+(16-right)+' · Right '+right
 }
 if(p.kind==='ice')return 'Slide the crystal to the star with E. Ice stops it at rocks and edges.'
 if(p.kind==='wind')return p.running?'Reach the north flag. Cross on turquoise or jump the gusts.':'Start at the south flag. Cross on turquoise or jump the gusts.'
 return 'Point each arrow at its gold gem. A gear drags the next wheel east along with it. The east wheel turns alone.'
}

// Each channel connects two sides in clockwise order from north. Trace
// only reciprocal joints so neighbouring pieces never light across a gap.
export function channel(p,j){
 const a=p.turns[j]%4
 return [a,(a+(p.bends.includes(j)?1:2))%4]
}
export function flow(p){
 const lit=[]
 let j=0,entry=3
 while(!lit.includes(j)){
  const pair=channel(p,j)
  if(!pair.includes(entry))break
  lit.push(j)
  const out=pair[0]===entry?pair[1]:pair[0]
  if(j===8&&out===1)return {lit,complete:lit.length===9}
  if(out===1&&j%3===2||out===3&&j%3===0)break
  j+=[-3,1,3,-1][out]
  if(j<0||j>8)break
  entry=(out+2)%4
 }
 return {lit,complete:false}
}
function solve(g,p){
 p.solved=true
 const r=g.reaches
 g.event('loot',p.name+' complete · '+(r.chamber===3?'North door open':r.sealCount+' of 3 seals'),1)
}
export function fruitWeight(p){
 return p.weights.reduce((total,n,j)=>total+n*p.turns[j],0)
}
export function gustPhase(t,j){return (t+j*1.23)%3.72}
export const blowing=(t,j)=>gustPhase(t,j)<2.07

// Travel to the last free square on a straight line. All reachable
// stops have a route back to the centre, so no reset button is needed.
function slide(i,dir){
 const step=[-5,1,5,-1][dir]
 while(i+step>=0&&i+step<25&&!iceBlocks.includes(i+step)){
  if(dir===1&&i%5===4||dir===3&&i%5===0)break
  i+=step
 }
 return i
}
function nearest(p,pos){
 let best=-1,reach=p.kind==='echo'||p.kind==='dial'?1.94:1.36
 for(let j=0;j<p.pads.length;j++){
  const pad=p.pads[j],d=Math.hypot(pad.x-pos.x,pad.z-pos.z)
  if(d<reach){best=j;reach=d}
 }
 return best
}
export function puzzlePrompt(p,pos){
 if(p.solved||p.kind==='path'||p.kind==='wind')return ''
 const j=nearest(p,pos)
 if(j<0)return ''
 if(p.kind==='echo')return j===3?'Play melody':p.playing>=0?'':'Ring bell '+(j+1)
 if(p.kind==='pairs')return p.turns[j]||p.first===j||p.second!=null?'':'Reveal symbol'
 if(p.kind==='balance')return 'Move '+p.weights[j]+' fruit '+(p.turns[j]?'left':'right')
 if(p.kind==='ice')return p.sliding?'':'Slide crystal '+['north','east','south','west'][j]
 if(p.kind==='dial')return j<p.pads.length-1?'Turn wheel and its geared neighbour':'Turn wheel'
 return 'Rotate channel'
}
export function usePuzzle(g,p){
 if(!puzzlePrompt(p,g.pos))return
 const j=nearest(p,g.pos)
 if(p.kind==='echo'){
  if(j===3){
   p.playing=g.t
   p.note=0
   p.heard=-1
   return
  }
  p.rang=j
  p.rangAt=g.t
  g.event('tone','',j)
  if(j!==p.song[p.note]){
   p.note=0
   return g.event('info','Try again from the first bell. The gold stand replays the melody.',1)
  }
  if(++p.note===p.song.length)solve(g,p)
  return
 }
 if(p.kind==='pairs'){
  if(p.first==null)p.first=j
  else if(p.symbols[j]===p.symbols[p.first]){
   p.turns[p.first]=p.turns[j]=1
   p.first=null
   if(p.turns.every(Boolean))return solve(g,p)
  }else{
   p.second=j
   p.hideAt=g.t+1.36
  }
  return g.event('tone','',p.symbols[j]%3)
 }
 if(p.kind==='balance'){
  p.turns[j]=1-p.turns[j]
  g.event('tone','',j%3)
  if(fruitWeight(p)===8)solve(g,p)
  return
 }
 if(p.kind==='ice'){
  const from=p.turns[0],to=slide(from,j)
  if(from===to)return g.event('info','Ice blocks that direction',1)
  p.sliding={from,to,time:g.t}
  return g.event('tone','',j)
 }
 p.turnedAt??=[]
 // Each wheel drags its eastern neighbour through the gear between them.
 for(const k of p.kind==='dial'&&j<p.pads.length-1?[j,j+1]:[j]){
  p.turns[k]++
  p.turnedAt[k]=g.t
 }
 g.event('tone','',j%3)
 if(p.kind==='dial'?p.turns.every((n,k)=>n%4===p.goal[k]):flow(p).complete)solve(g,p)
}

export const beat=.74
export function tickPuzzle(g,p){
 if(p.solved)return
 if(p.kind==='echo'&&p.playing>=0){
  const index=Math.floor((g.t-p.playing)/beat)
  if(index>=p.song.length)p.playing=-1
  else if(index!==p.heard){
   p.heard=index
   g.event('tone','',p.song[index])
  }
 }
 if(p.kind==='pairs'&&p.second!=null&&g.t>=p.hideAt)p.first=p.second=null
 if(p.kind==='ice'&&p.sliding&&g.t-p.sliding.time>=.58){
  p.turns[0]=p.sliding.to
  p.sliding=null
  if(p.turns[0]===iceGoal)solve(g,p)
 }
 if(p.kind==='wind'){
  const {x,z}=g.pos
  if(Math.abs(x-shrine)>3.36||z>7)p.running=false
  else if(!g.jump&&z>4.77&&z<6.48&&!p.running){
   p.running=true
   g.event('tone','',0)
  }
  if(!p.running)return
  if(z< -5)return solve(g,p)
  if(g.jump<.57&&gusts.some((row,j)=>Math.abs(z-row)<.66&&blowing(g.t,j))){
   p.running=false
   p.blownUntil=g.t+.56
   g.event('info','Caught by the wind · Try again from the south flag',1)
  }
  return
 }
 if(p.kind!=='path')return
 const j=g.jump?-1:p.pads.findIndex(v=>Math.max(Math.abs(v.x-g.pos.x),Math.abs(v.z-g.pos.z))<=p.step/2)
 const trail=p.trail,last=trail.at(-1)
 if(j===last||!trail.length&&j!==p.start)return
 const adjacent=j>=0&&(!trail.length||p.pads[last].distanceTo(p.pads[j])<p.step*1.1)
 if(!adjacent||trail.includes(j)||j===p.end&&trail.length!==p.pads.length-1){
  trail.length=0
  if(j===p.start)trail.push(j)
  return g.event('info',j===p.end?'Save the diamond for last':'Path reset · Begin on the star',1)
 }
 trail.push(j)
 if(trail.length===p.pads.length)solve(g,p)
 else g.event('tone','',(trail.length-1)%3)
}
