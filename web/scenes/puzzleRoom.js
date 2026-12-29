import {pairs,scales,glacier,tunnel} from './wingGames.js'
import {MathUtils,TorusGeometry} from 'three'
import {group,mesh,orb,box,cyl,limb} from '../../world.js'
import {beat,flow,puzzles,roomClear,seals,shrine} from '../gameplay/temples.js'
import {bake,lamp,star,moon} from './materials.js'

const brass=0xc98839,gold=0xffd385,ink=0x231b38
const stone=[0x94473c,0x493469,0x156361,0x354d8a]
const enamel=[0xff813b,0xae75f9,0x7ad648,0x89caff]
const dark=lamp(0x494370),aquamarine=lamp(0x50ffe1)
const notes=[lamp(0xf88a70),lamp(0x7cf1fc),lamp(0xf7aaff)]
const quarter=Math.PI/2

function band(p,r,y,w,c){
 mesh(p,new TorusGeometry(r,w,6,40),c,0,y,0).rotation.x=quarter
}
function rosette(p,count,r,y,c){
 for(let j=0;j<count;j++){
  const a=j*2*Math.PI/count
  orb(p,c,r*Math.sin(a),y,r*Math.cos(a),r*.21,.052,r*.45,true).rotation.y=a
 }
}

// The three sockets read left to right like the west, middle and east rooms.
export function sealCrest(parent){
 const frame=group(parent,0,6.12,-9.23)
 for(let j=-1;j<=1;j++){
  const x=j*1.03,h=-.23*j*j
  box(frame,ink,x,h,0,.79,.79,.19).rotation.z=quarter/2
  box(frame,gold,x,h,.115,.68,.68,.08).rotation.z=quarter/2
 }
 bake(frame)
 const stones=seals.map((_,j)=>{
  const stone=orb(frame,dark,(j-1)*1.03,-.23*(j-1)**2,.22,.37,.37,.16,true)
  stone.name='Seal gem '+j
  return stone
 })
 return trial=>stones.forEach((m,j)=>m.material=roomClear(trial,seals[j])?aquamarine:dark)
}

function pathTile(p,data,j,area){
 const w=data.step-.08
 box(p,brass,0,.088,0,w,.13,w)
 box(p,ink,0,.159,0,w-.11,.036,w-.11)
 const special=j===data.start||j===data.end
 for(const s of [-1,1])for(const b of [-1,1]){
  box(p,gold,s*(w/2-.21),.197,b*(w/2-.21),.19,.03,.19).rotation.y=quarter/2
 }
 if(j===data.start){
  rosette(p,8,w*.213,.245,star)
  cyl(p,star,0,.25,0,.28,.29,.074,18)
 }else if(j===data.end){
  box(p,star,0,.243,0,w*.4,.061,w*.4).rotation.y=quarter/2
  box(p,ink,0,.282,0,w*.25,.032,w*.25).rotation.y=quarter/2
 }else rosette(p,area===3?6:8,.415,.219,enamel[area])
 bake(p)
 const face=box(p,dark,0,.183,0,w-.27,.03,w-.27)
 const jewel=orb(p,star,0,1,0,.18,.31,.18,true)
 return (state,t)=>{
  const lit=state.solved||state.trail.includes(j)
  face.material=lit?aquamarine:dark
  jewel.visible=special&&!lit&&(!state.trail.length?j===data.start:state.trail.length===data.pads.length-1)
  jewel.position.y=.87+.14*Math.sin(3*t)
  jewel.rotation.y=t
 }
}

function wheel(p,data,j,area){
 const fixed=group(p)
 cyl(fixed,brass,0,.091,0,1.66,1.73,.16,32)
 cyl(fixed,ink,0,.176,0,1.58,1.61,.06,32)
 band(fixed,1.32,.21,.056,gold)
 rosette(fixed,16,1,.245,stone[area])
 for(let k=0;k<4;k++){
  const mark=group(fixed)
  mark.rotation.y=-k*quarter
  orb(mark,k===data.goal[j]?star:brass,0,.24,-1.53,.21,.141,.25,true)
  if(k===data.goal[j]){
   box(mark,gold,0,.27,-1.82,.76,.065,.095)
   for(const s of [-1,1])orb(mark,gold,.36*s,.28,-1.82,.096)
  }
 }
 bake(fixed)
 const hand=group(p)
 box(hand,brass,0,.275,-.2,.26,.069,1.54)
 box(hand,star,0,.32,-.43,.103,.034,.96)
 for(const s of [-1,1])limb(hand,gold,[0,.34,-1.17],[s*.4,.34,-.67],.104)
 cyl(hand,gold,0,.37,0,.31,.39,.21,16)
 bake(hand)
 const jewel=orb(hand,dark,0,.5,0,.26,.19,.26,true)
 return (state,t)=>{
  const n=state.solved?data.goal[j]:state.turns[j]
  hand.rotation.y=-quarter*(n-turnOffset(state,j,t))
  jewel.material=n%4===data.goal[j]?aquamarine:dark
 }
}

function turnOffset(state,j,t){
 const at=state.turnedAt?.[j]
 return at===undefined?0:1-MathUtils.smoothstep(t-at,0,.25)
}

function conduit(p,data,j,area){
 box(p,brass,0,.078,0,2.705,.117,2.705)
 box(p,stone[area],0,.16,0,2.6,.081,2.6)
 band(p,1.081,.199,.032,gold)
 cyl(p,ink,0,.214,0,1.017,1.017,.041,32)
 if(j===0||j===8){
  const s=j===0?-1:1
  box(p,brass,s*1.92,.16,0,1.5,.22,.68)
  box(p,j===0?moon:ink,s*1.92,.28,0,1.5,.033,.35)
  cyl(p,brass,s*3,.25,0,.81,.61,.5,12)
  cyl(p,j===0?moon:ink,s*3,.508,0,.69,.69,.06,12)
 }
 bake(p)
 const rotor=group(p)
 for(const k of [0,data.bends.includes(j)?1:2]){
  const rim=group(rotor)
  rim.rotation.y=-k*quarter
  box(rim,brass,0,.25,-.688,.62,.071,1.375)
 }
 cyl(rotor,gold,0,.257,0,.412,.418,.089,16)
 bake(rotor)
 const lights=[cyl(rotor,dark,0,.318,0,.327,.326,.049,16)]
 for(const k of [0,data.bends.includes(j)?1:2]){
  const line=group(rotor)
  line.rotation.y=-k*quarter
  lights.push(box(line,dark,0,.31,-.688,.366,.035,1.375))
 }
 const drop=j===0||j===8?orb(p,moon,j===0?-3:3,1,0,.255,.49,.255,true):null
 return (state,t,lit)=>{
  rotor.rotation.y=-quarter*(state.turns[j]-turnOffset(state,j,t))
  for(const l of lights)l.material=lit.includes(j)||state.solved?aquamarine:dark
  if(drop){
   drop.material=j===0||state.solved?aquamarine:dark
   drop.rotation.y=t
   drop.position.y=1.19+.14*Math.sin(t*2)
  }
 }
}

function bell(p,data,j,area){
 const stand=j===3
 cyl(p,brass,0,.126,0,1.14,1.24,.23,16)
 cyl(p,stone[area],0,.24,0,1.04,1.09,.09,16)
 band(p,.89,.29,.05,gold)
 if(stand){
  // A low music stand with brass staff lines and a pair of notes.
  const page=group(p,0,.37,0)
  page.rotation.x=-.18
  box(page,brass,0,0,0,1.42,.156,1.07)
  box(page,ink,0,.088,0,1.32,.038,.972)
  for(let k=-2;k<=2;k++)box(page,gold,0,.117,k*.13,1.14,.025,.021)
  for(const s of [-1,1]){
   orb(page,star,s*.235,.16,.169,.126,.06,.091)
   box(page,star,.084+s*.235,.16,-.051,.051,.052,.45)
  }
  box(page,star,.086,.16,-.26,.51,.051,.081)
  bake(p)
  const gems=data.song.map((_,k)=>orb(p,dark,.35*(k-(data.song.length-1)/2),.34,.83,.121,.17,.121,true))
  return state=>gems.forEach((m,k)=>m.material=state.solved||k<state.note?aquamarine:dark)
 }
 for(const s of [-1,1]){
  cyl(p,brass,s*.97,1.54,-.69,.07,.112,2.98)
  orb(p,gold,s*.97,3,-.69,.148,.26,.148,true)
 }
 box(p,stone[area],0,2.86,-.69,2.32,.19,.26)
 box(p,gold,0,2.95,-.69,2.44,.073,.31)
 for(let k=0;k<=j;k++)orb(p,star,(k-j/2)*.29,.39,.61,.096,.168,.096,true)
 bake(p)
 const pivot=group(p,0,2.77,-.69)
 cyl(pivot,brass,0,-.27,0,.06,.06,.53)
 cyl(pivot,gold,0,-1.05,0,.32,.604,1.1,20)
 cyl(pivot,brass,0,-1.61,0,.62,.78,.24,20)
 band(pivot,.72,-1.73,.066,gold)
 orb(pivot,ink,0,-1.8,0,.157)
 bake(pivot)
 const glow=cyl(pivot,notes[j],0,-1.33,0,.547,.62,.25,20)
 const pad=cyl(p,dark,0,.297,0,.78,.78,.03,20)
 return (state,t)=>{
  const marked=state.playing>=0&&state.song[state.heard]===j
  const clock=marked?t-state.playing-state.heard*beat:state.rang===j?t-state.rangAt:10
  const active=clock<.55
  pivot.rotation.z=active?.32*Math.sin(clock*12)*(1-clock/.55):0
  glow.material=active?star:notes[j]
  pad.material=state.solved?aquamarine:active?star:dark
 }
}

// Only the active chamber and the one seen through the door are animated.
export function puzzleRoom(parent,area,room){
 const data=puzzles[area][room-3]
 const scene={pairs,balance:scales,ice:glacier,wind:tunnel}[data.kind]
 if(scene){
  const draw=scene(parent,data)
  return (trial,t)=>draw(trial.wings[room-3],t)
 }
 const build={path:pathTile,dial:wheel,flow:conduit,echo:bell}[data.kind]
 const parts=data.pads.map(({x,z},j)=>build(group(parent,x-shrine,0,z),data,j,area))
 return (trial,t)=>{
  const state=trial.wings[room-3]
  const lit=data.kind==='flow'?flow(state).lit:null
  for(const draw of parts)draw(state,t,lit)
 }
}
