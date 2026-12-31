import {newChallenges,challengeHint,challengePrompt,challengeBlocked,unlockDoor,useChallenge,tickChallenge} from './wingChallenges.js'
import {sentries,phases,phaseStart,phaseOf,guardianHealth,inStrike} from './duels.js'
import {earned,shrine,innerGate,door,returnSpot,exits,directions,layout,newWings,unlocked,roomClear,roomName,seals,
 puzzleHint,puzzlePrompt,usePuzzle,tickPuzzle} from './temples.js'
export {shrine,innerGate,door}
import {regions,temples,guardians,sparks,rivals,galleries,locations} from './regions.ts'
export {regions,temples,guardians,sparks,rivals,galleries,locations}
import {Vector3,MathUtils} from 'three'
import {pulseTravel} from './patrol.js'
import {crossings,onCrossing,seedBeds,landingZ,gateShrubs} from './crossings.js'
import {height,villageSide} from './sites.js'

// Separate map sheets keep village interiors and the dragon patrol intact.
export const origin=400
export const guardianScale=2.32,guardianHeight=3.33
// Keep the rendered curtain wall, gate posts and movement bounds aligned.
export const boundary={side:villageSide,north:-22,south:35,depth:.4,opening:1.47}
export const gate=new Vector3(0,height(0,boundary.north),boundary.north)
export const local=(x,z)=>new Vector3(origin+x,0,z)
// The three onward trails have their own openings in the north boundary.
export const trailheads=[new Vector3(-11,height(-11,boundary.north),boundary.north),
 local(14,boundary.north),local(-14,boundary.north)]
export const exit=local(0,24),entrance=local(0,boundary.north)
export const landing=local(0,landingZ),farBank=local(0,-20.8)
// Both banks share the same stretch of path in their local coordinates.
export const trailOffsets=trailheads.map(v=>v.clone().sub(landing))
export const joinDistance=exit.z-farBank.z
export const blooms=[local(-17,10),local(16,1),local(-12,-15)]
export const beacons=[local(17,7),local(-17,-10)]
export const keeps=[new Vector3(19,0,-16),local(18,-16),local(-18,-15),local(17,-14)]
export const span=22
export const sanctuarySize={width:14,depth:10.5}
// Rock islands in local metres [centre X, centre Z, width, depth].
// The last island in each region recedes to open the return shortcut.
export const islands=[
 [],
 [[-10,8,4,15],[9,13,10,4],[9,4,4,14],[-6,-5,16,4],[7,-11,15,4],[-16,-12,3,8],[0,9,9,5]],
 [[-9,10,4,15],[10,-8,4,17],[-14,-6,12,4],[14,8,12,4],[0,-13,7,5],[0,14,6,4],[0,0,10,9]],
 [[-9,10,11,4],[8,10,9,4],[0,0,6,12],[-14,-3,12,4],[13,-5,13,4],[0,-13,21,4],[0,10,7,4]]
]
export const altar=new Vector3(shrine,0,-7)
export const stations=[
 [[-6,2],[0,-4],[6,2]],
 [[-6,-2],[0,-2],[6,-2]],
 [[-6,-5],[0,2],[6,-5]],
 [[-6,3],[5,0],[-3,-5]]
].map(row=>row.map(([x,z])=>new Vector3(shrine+x,0,z)))
export const patterns=phases.map(moves=>moves[0])
export const rivalMoves=[['circle'],['cross'],['ring'],['cross','ring']]
export const flashTime=1.35
export const inhale=.95,spout=.65,mouth=.74
const sprayRange=5.5,fireRange=6
// Combined footprints. Use the same gap whichever actor moves first.
// Keep a sliver of safe ground inside the 2.6 m ring, even on contact.
const bodyGap=f=>f.boss?2.4:f.roller?1.53:f.route?1.32:1.39
function closer(f,player,x,z){
 return Math.hypot(x-player.x,z-player.z)<Math.min(bodyGap(f),distance(f.pos,player))
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const summit=z=>14*MathUtils.smoothstep(-z,-19,18)
function spirit(pos,hp,boss=false){
 return {pos,home:pos.clone(),hp,max:hp,boss,hit:-10}
}

// Each loop stays on one side of the rainforest ridges, even before
// the shortcut opens. The first point doubles as the revival position.
export const releaseTime=.86,dropDelay=releaseTime+1.22,dropRadius=2.28
const throwRange=6
const flightRoutes=[
 [[-16,8],[-18,5],[-15,2],[-14,9]],
 [[16,7],[18,2],[15,-2],[14,4]]
]
export const shellRadius=.91
const burrows=[
 [[4,1.6],[3,3],[4,-1]],
 [[-9,-10],[-11,-11],[-6,-9]],
 [[16,-10],[18,-7],[18,-12]]
]
const patrols=[
 [[11.8,18],[10,14],[13,13],[15,18],[12,20]],
 [[-13.5,18],[-16,14],[-19,16],[-17,20]],
 [[6.45,2],[10,2.5],[13,4],[8,4.7],[6.45,4]],
 [[-6.8,-10],[-8,-13],[-10,-12],[-12,-10]],
 [[14,-17.8],[17,-15],[19,-18],[16,-19.4]]
]
const snowPatrols=[
 [[11.4,15],[12,14],[15,17],[10.5,17]],
 [[-14,15],[-17,12],[-19,16],[-16,18]],
 [[-8,2],[-6,5],[-12,6],[-15,2]],
 [[9,2],[14,4],[18,2],[15,-1]],
 [[-6,-8],[-10,-9],[-13,-7],[-9,-6]],
 [[12,-15],[16,-17],[18,-12],[13,-10]]
]
function patrolGroup(paths,fire=false){
 return paths.map((points,index)=>{
  const route=points.map(([x,z])=>local(x,z))
  if(fire)for(const p of route)p.y=summit(p.z)
  const yaw=Math.atan2(route[1].x-route[0].x,route[1].z-route[0].z)
  return {...spirit(route[0].clone(),1),index,fire,route,yaw,lastSeen:route[0].clone(),
   waypoint:1,direction:1,stride:0,pace:0,wait:0}
 })
}
function returnHome(f){
 f.pos.copy(f.home)
 if(!f.route)return
 f.waypoint=1
 f.direction=1
 f.anchor=null
 f.yaw=Math.atan2(f.route[1].x-f.pos.x,f.route[1].z-f.pos.z)
}
function turnTo(f,yaw,dt){
 const delta=yaw-f.yaw
 const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
 const step=MathUtils.clamp(angle,-7*dt,7*dt)
 f.yaw+=step
 return Math.abs(angle-step)<.01
}

export class Reaches{
 constructor(){
  this.trials=guardians.map((_,i)=>({
   room:0,wings:newWings(i),lights:[false,i===1,false],water:false,
   sentries:sentries[i].map((meta,side)=>({...spirit(new Vector3(shrine,0,-4.25),i<2?2:3),
    ...meta,side})),
   challenges:newChallenges(i),
   guards:i===0?[-1,1].map(side=>spirit(new Vector3(shrine+side*5,0,-2),1)):
    [spirit(new Vector3(shrine,0,-2),i===3?3:2)]
  }))
  // One metre per cell, with separate histories for paths and regions.
  this.trails=Array.from({length:6},()=>new Uint8Array(64*64))
  this.lastSurvey=-1
  this.visited=regions.map((_,i)=>i===0)
  this.crossed=crossings.map(()=>false)
  this.sprouted=seedBeds.map(()=>false)
  this.rested=crossings.map(()=>false)
  this.found=keeps.map(()=>false)
  this.fires=beacons.map(()=>false)
  this.lit=0
  this.won=false
  this.wisps=[spirit(local(-17,9),1),spirit(local(17,-9),1)]
  this.flyers=patrolGroup(flightRoutes)
  for(const f of this.flyers)f.flying=true
  this.rollers=patrolGroup(burrows)
  for(const f of this.rollers)f.roller=true
  this.gloamFoes=[...this.flyers,...this.rollers]
  this.splashers=patrolGroup(patrols)
  this.embers=patrolGroup(snowPatrols,true)
  this.wildlife=[...this.wisps,...this.splashers]
  this.bosses=guardianHealth.map(hp=>spirit(new Vector3(shrine,0,-4),hp,true))
  this.leave()
 }
 leave(){
  this.area=0
  this.road=null
  this.roadFrom=null
  this.temple=false
  this.returning=false
  this.onReturnSpot=false
  this.plate=null
  this.clearAttacks()
  this.turn=this.next=0
 }
 clearAttacks(){
  this.guardianWard=false
  this.shot=this.strike=null
  for(const f of [...this.gloamFoes,...this.splashers,...this.embers]){
   f.roll=null
   f.drop=null
   f.jet=null
   f.alert=false
   f.greeting=null
   f.lostAt=-Infinity
   f.next=f.wait=f.pace=0
  }
 }
 get active(){return !!this.road||this.temple||this.area>0}
 get trail(){
  if(this.temple||!this.active)return null
  return this.trails[this.road?this.area:this.area+2]
 }
 discovered(point){
  if(!this.trail||!point)return true
  return !!this.trail[(Math.floor(point.z)+32)*64+Math.floor(point.x-origin)+32]
 }
 survey(pos){
  const trail=this.trail
  if(!trail)return
  const x=pos.x-origin,z=pos.z
  const cell=(Math.floor(z)+32)*64+Math.floor(x)+32
  if(cell===this.lastSurvey)return
  this.lastSurvey=cell
  // Stop at the first ridge. Open water reveals nearby banks and bridges.
  for(let j=0;j<128;j++){
   const a=j*Math.PI/64,dx=Math.cos(a),dz=Math.sin(a)
   for(let d=0;d<9;d+=.5){
    const u=x+dx*d,v=z+dz*d
    if(Math.abs(u)>=32||Math.abs(v)>=32)break
    trail[(Math.floor(v)+32)*64+Math.floor(u)+32]=1
    if(!this.road&&this.blocked(origin+u,v,0))break
   }
  }
 }
 get boss(){return this.bosses[this.area]}
 // The notes and the answer follow permanent milestones, even after backtracking.
 get songAnswered(){return this.trials[3].lights.every(Boolean)}
 get journalEntry(){
  if(this.won)return 'The Moonstone is safe. I drew Toto beside Father’s three notes. He was with me for every one.'
  if(this.songAnswered)return 'The Moonstone sang back to us inside Cloudspire’s Sky Temple! I heard it beyond the chimes, in the guardian’s chamber.'
  if(!this.bosses[2].hp)return 'The last drops of rain played the third note. Now I know the whole tune. If I can play it somewhere, will the Moonstone answer?'
  if(!this.bosses[1].hp)return 'The pedestal was empty. But the lanterns hummed the second note in Father’s journal. Our next trail leads across Lotus Delta.'
  if(!this.bosses[0].hp)return 'I knew that sound. The Sunvale bell rang the first note in Father’s journal. The road to Gloamwood is open.'
  return 'Someone stole the Moonstone from Gloamwood’s Lantern Crypt. Where did they take it? Father drew three notes beside it. Lio says the stone sings them back if it’s near.'
 }
 get trailhead(){return trailheads[this.area]}
 get trailOpen(){return !!this.trailhead&&!this.boss.hp}
 get trailHint(){return this.trailOpen?'':('Defeat '+guardians[this.area]+' to open '+crossings[this.area].name)}
 get plates(){return stations[this.area]}
 get trial(){return this.trials[this.area]}
 get chamber(){return this.temple?this.trial.room:-1}
 // Friendly wildlife still occupies space but cannot deal or receive damage.
 get foes(){return this.won&&!this.temple?[]:this.creatures}
 get creatures(){
  if(this.road||this.chamber===0||this.wing)return []
  if(this.sentry)return [this.sentry]
  if(this.chamber===1)return this.trial.guards
  return this.temple?[this.boss]:this.area===1?this.gloamFoes:this.area===2?this.wildlife:this.area===3?this.embers:[]
 }
 get sentry(){return this.trial.sentries[this.chamber-5]}
 get challenge(){return this.trial.challenges[this.chamber-5]}
 get wing(){return this.trial.wings[this.chamber-3]}
 get links(){return layout[this.chamber]}
 get returnSpot(){return this.chamber===2&&!this.boss.hp?returnSpot:null}
 get canClaimMoonstone(){return this.area===3&&!!this.returnSpot&&!this.won}
 get chamberName(){return roomName(this.area,this.chamber)}
 get sealCount(){return seals.filter(id=>earned(this.trial,id)).length}
 get battleLocked(){return (this.chamber===1||this.chamber===2)&&this.defended}
 openSide(side){
  if(!this.temple||side===2&&this.battleLocked)return false
  return unlocked(this.trial,this.chamber,this.links[side])
 }
 get onward(){return this.openSide(0)}
 get cleared(){
  return this.chamber===2?!this.boss.hp:roomClear(this.trial,this.chamber)
 }
 get routeSide(){
  if(this.chamber===4||this.chamber===5)return 2
  if(this.chamber===3)return earned(this.trial,3)?3:0
  if(this.chamber===6)return earned(this.trial,4)?1:0
  if(this.chamber===2||!this.boss.hp||this.returning)return 2
  if(this.onward)return 0
  return earned(this.trial,3)?3:1
 }
 doorHint(side){
  const to=this.links[side]
  if(this.openSide(side))return roomName(this.area,to)
  if(side===2&&this.battleLocked)return 'Defeat '+this.chamberName+' to leave'
  if(to===2)return 'Defeat '+rivals[this.area]
  if(to===4&&this.challenge.kind==='key')return this.challenge.values[0]===2?'Unlock door':'Locked · Find the brass key'
  if(to===4||to===5)return 'Solve '+this.chamberName
  const missing=seals.filter(id=>!earned(this.trial,id)).map(id=>{
   if(id===3&&roomClear(this.trial,3))return 5
   if(id===4&&!roomClear(this.trial,6))return 6
   return id
  })
  return this.sealCount+' / 3 seals · '+missing.map(id=>roomName(this.area,id)).join(' · ')
 }
 get defended(){return this.foes.some(f=>f.hp)}
 get ready(){return this.readyFor(this.area)}
 readyFor(area){
  if(this.won)return true
  if(area===1)return this.lit===3
  if(area===2)return this.wisps.every(f=>!f.hp)
  return area!==3||this.fires.every(Boolean)
 }
 get title(){return this.road?this.road.name:this.temple?temples[this.area]:regions[this.area]}
 // Keep the departure theme until the player steps off the crossing.
 get musicTrack(){return (this.roadFrom??this.area)+1}
 springAvailable(area){return !this.won&&!this.rested[area]}
 get growing(){return this.road===crossings[1]&&!this.sprouted.every(Boolean)}
 get task(){
  if(this.growing)return 'Step on both pink seed beds'
  if(this.road)return this.won?'Return to '+regions[this.area]:'Cross to '+regions[this.area+1]
  if(this.temple){
   if(this.chamber!==2&&this.cleared){
    const side=this.routeSide
    return directions[side]+' door · '+this.doorHint(side)
   }
   if(this.wing)return puzzleHint(this.wing)
   if(this.chamber===0)return ['Step on seals in spark order','E flips nearby lamps · Light all',
    this.trial.water?'Water a dry orchid with E':'Draw water at the fountain · E','Jump and land on each chime'][this.area]
   if(this.chamber===1)return ['Hit both sparks · F or B','Chase the shifting mask','Dodge the pollen ring · F','Dodge the charge · F'][this.area]
   if(this.challenge)return challengeHint(this.challenge)
   if(this.boss.hp)return this.guardianWard?'Shield up · Dodge the next attack':'Face the guardian · Sword within 10 m'
   if(this.area<3||this.won)return 'Step into the gold light to return, or walk south'
   return 'Claim the Moonstone'
  }
  if(this.won)return 'Return to Sunvale'
  if(!this.ready)return locations[this.area]
  if(!this.boss.hp)return this.area===3?'Claim the Moonstone':'Take the '+(this.area===1?'east':'west')+' trail · '+crossings[this.area].name
  return this.area===3?'Climb to the Sky Temple':'Enter the '+temples[this.area]
 }
 get battle(){
  if(this.chamber===2&&this.boss.hp)return 'Phase '+(phaseOf(this.boss)+1)+'/3 · '+this.boss.hp+' HP'
  if(this.sentry?.hp&&!this.cleared)return this.sentry.name+' · Optional'
  return ''
 }
 get progress(){
  if(this.growing)return this.sprouted.filter(Boolean).length+' / 2 · Grow the last bridge'
  if(this.road)return this.springAvailable(this.area)?'Find the spring · V for trail':'V for trail'
  if(this.temple){
   const count=this.sealCount+' / 3 seals'
   if(this.chamber===2)return guardians[this.area]+(this.boss.hp?' · '+this.battle:' defeated')
   const hp=this.foes.reduce((sum,f)=>sum+f.hp,0)
   return this.chamberName+' · '+(hp?'◆'.repeat(hp)+' · ':'')+count
  }
  if(this.won)return 'Moonstone restored'
  if(this.area===1)return this.lit+' / 3 flowers'
  if(this.area===2)return this.wisps.filter(f=>!f.hp).length+' / 2 Orchid Wisps'
  return this.fires.filter(Boolean).length+' / 2 beacons'
 }
 // Include both walking seams, the fast-travel start and the temple exit.
 nearArrival(x,z,r){
  const dx=x-origin,trail=this.trailhead
  return Math.hypot(dx,Math.max(0,20-z))<r||Math.hypot(dx,z+19)<r||
   !!trail&&Math.hypot(x-trail.x,z-trail.z)<r
 }
 occupied(p,x,z){
  for(const f of this.creatures){
   if(f.hp>0&&Math.hypot(x-f.pos.x,z-f.pos.z)<Math.min(bodyGap(f),distance(f.pos,p)))return true
  }
  return false
 }
 blocked(x,z,r){
  if(this.road){
   const u=x-origin,lateral=Math.abs(u)
   // Neighbouring sheets are visible and solid on both sides of each seam.
   if(z>landing.z-sanctuarySize.depth-r-.55){
    const templeX=(this.area?entrance:gate).x-this.trailhead.x
    if(Math.abs(u-templeX)<sanctuarySize.width/2+r+.3)return true
   }
   if(z>18&&lateral<6){
    if(z>21)return lateral>boundary.opening-r||z>landing.z+.5
    for(const bush of gateShrubs)
     if(((u-bush.x)/(bush.w+r))**2+((z-landing.z-bush.z)/(bush.d+r))**2<1)return true
   }
   if(z<farBank.z+r+.2&&lateral>2-r)return true
   return !onCrossing(this.road,x-origin,z,r,!this.growing)
  }
  if(this.temple){
   if(this.chamber===2&&(this.area===1||this.area===3)){
    const radius=this.area===1?1.11:1.02
    if(Math.hypot(x-altar.x,z-altar.z)<radius+r)return true
   }
   if(this.challenge&&challengeBlocked(this.challenge,x-shrine,z,r))return true
   const puzzle=this.wing?.kind
   if(puzzle==='echo'&&Math.abs(z+2.69)<.46+r&&this.wing.pads.some((p,j)=>j<3&&Math.abs(x-p.x)<1.03+r))return true
   if(puzzle==='balance'&&Math.abs(z+3.45)<1.31+r&&Math.abs(x-shrine)<4.51+r)return true
   if(puzzle==='ice'&&Math.abs(z+1.51)<4.97+r&&Math.abs(x-shrine)<4.97+r)return true
   if(puzzle==='wind'&&Math.abs(z)<4.31+r&&Math.abs(Math.abs(x-shrine)-3.72)<.32+r)return true
   // Test the same four thresholds that the renderer cuts into the walls.
   const u=x-shrine
   for(let side=0;side<4;side++){
    const along=side===0?-z:side===1?-u:side===2?z:u
    const limit=side===2?8:9
    if(along<=limit-.5-r)continue
    const across=Math.abs(side%2?z:u)
    if(this.links[side]!==null&&across<2.62+r){
     if(across>boundary.opening-r||!this.openSide(side)||along>limit+1-r)return true
    }else if(along>9.16-r)return true
   }
   return false
  }
  const localX=Math.abs(x-origin)
  if(z>exit.z+.5||z>exit.z-r&&localX>2-r)return true
  if(z>22.25-r&&localX>2-r)return true
  if(z>21.45-r&&localX>3.5-r&&localX<10.7+r)return true
  if(Math.abs(x-origin)>span-r)return true
  const rocks=islands[this.area]
  return rocks.some(([a,b,w,d],j)=>(j!==rocks.length-1||!this.ready)&&
   Math.abs(x-origin-a)<w/2+r&&Math.abs(z-b)<d/2+r)
 }
 // Wisps protect their own ruins. Never shoot or alert them through a ridge.
 visibleFrom(pos,foe){
  if(this.temple)return true
  const n=Math.ceil(distance(pos,foe.pos)*2)
  for(let j=1;j<n;j++){
   if(this.blocked(pos.x+(foe.pos.x-pos.x)*j/n,pos.z+(foe.pos.z-pos.z)*j/n,0))return false
  }
  return true
 }
 // Travelling clears local effects, but only a full restart clears discoveries.
 travel(g,area,{temple=false,north=false,road=false,room=0}={}){
  if(temple||this.temple)g.event('threshold')
  g.resetPosition()
  this.area=area
  this.temple=temple
  // The doorway chooses the room. Progress lives in lights and enemy HP.
  if(temple){
   this.trial.room=room
   this.guardianWard=room===2&&phaseStart(this.boss)
   if(this.challenge){
    this.challenge.selected=null
    this.challenge.moth=this.challenge.leap=null
   }
   if(this.wing){
    this.wing.playing=-1
    this.wing.running=false
    this.wing.blownUntil=0
    this.wing.sliding=null
    this.wing.first=this.wing.second=null
    if(!this.wing.solved)this.wing.trail.length=0
   }
  }
  this.returning=temple&&north
  this.road=road?crossings[area]:null
  if(road){
   this.roadFrom=north?area+1:area
   this.crossed[area]=true
  }
  else this.visited[area]=true
  this.next=g.t+(this.guardianWard?.85:1.8)
  const z=north?-19:20
  if(road)g.pos.set(origin,0,north?-18:18)
  else if(temple){
   // Leave room behind the sentry and the full width of the glacier board.
   const fromNorth=this.wing?.kind==='ice'?-7.19:room===6?-6.55:-5
   g.pos.set(shrine,0,north?fromNorth:5)
  }
  else if(area)g.pos.set(origin,area===3?summit(z):0,z)
  else g.pos.set(gate.x,height(gate.x,gate.z+2.7),gate.z+2.7)
  this.lastSurvey=-1
  this.survey(g.pos)
  g.yaw=!this.active||north?Math.PI:0
  g.face=-g.yaw
  g.pet.copy(g.pos)
  g.pet.x+=1
  g.petYaw=g.yaw
  g.warning=g.fire=g.pulsePending=false
  g.pulse=-10
 }
 // Only the local origin changes here. Keep the camera, stride, jump and Toto's offset.
 crossBank(g,forward){
  const enteringRoad=!this.road
  const atTrail=forward===enteringRoad
  // On the road, area indexes the southern bank even when arriving from the north.
  this.roadFrom=enteringRoad?this.area:null
  if(!atTrail)this.area+=forward?1:-1
  this.road=enteringRoad?crossings[this.area]:null
  if(enteringRoad)this.crossed[this.area]=true
  else this.visited[this.area]=true
  for(const point of [g.pos,g.pet]){
   if(atTrail)point.addScaledVector(trailOffsets[this.area],forward?-1:1)
   else point.z+=forward?joinDistance:-joinDistance
  }
  g.scent=null
  this.clearAttacks()
  g.spin=null
  g.burst=null
  g.pulsePending=false
  this.next=g.t+1.8
  this.lastSurvey=-1
  this.survey(g.pos)
 }
 crossDoor(g,side){
  if(!this.openSide(side))return
  const room=this.links[side]
  const {yaw,pitch}=g
  if(room===-1){
   // The hall and the town share a heading. Keep movement camera-relative
   // even when the player backs out or crosses the threshold at an angle.
   const {face,moving,pace}=g
   this.travel(g,this.area,{north:true})
   g.yaw=yaw
   g.pitch=pitch
   if(moving){
    g.face=face
    g.moving=true
    g.pace=pace
   }
   return
  }
  this.travel(g,this.area,{temple:true,room,north:side===2})
  if(side%2){
   const inset=this.challenge?6.84:6
   g.pos.set(shrine+(side===1?inset:-inset),0,0)
   g.yaw=yaw
   g.face=g.petYaw=side===1?Math.PI/2:-Math.PI/2
   g.pet.copy(g.pos)
   g.pet.z+=this.challenge?-1.5:1.5
  }
 }
 leaveTemple(g){this.crossDoor(g,2)}
 nearest(pos,targets=this.foes){
  let best=null
  for(const f of targets)if(f.hp&&this.visibleFrom(pos,f)&&(!best||distance(pos,f.pos)<distance(pos,best.pos)))best=f
  return best
 }
 objective(pos){
  if(this.road)return this.won?landing:farBank
  if(this.temple&&this.chamber!==2&&this.cleared)return exits[this.routeSide]
  if(this.wing?.kind==='wind')return this.wing.pads[this.wing.running?1:0]
  if(this.wing)return this.wing.kind==='path'?this.wing.trail.length?null:this.wing.pads[this.wing.start]:
   this.wing.kind==='echo'&&!this.wing.note?this.wing.pads[3]:null
  if(this.chamber===0){
   const {lights,water}=this.trial
   if(this.area===1)return null
   if(this.area===2&&!water)return this.plates[1]
   return this.plates[lights.indexOf(false)]
  }
  if(this.challenge)return this.challenge.kind==='key'&&this.challenge.values[0]===2?innerGate:null
  if(this.chamber===1)return this.nearest(pos)?.pos
  if(this.temple)return this.boss.hp?this.boss.pos:this.area===3&&!this.won?altar:door
  if(this.won)return exit
  if(!this.ready)return null
  return this.trailOpen?this.trailhead:entrance
 }
 prompt(pos,t=0){
  if(this.road)return ''
  if(this.temple){
   const side=exits.findIndex((v,j)=>this.links[j]!==null&&distance(pos,v)<2.3)
   if(side>=0)return this.doorHint(side)
   if(this.challenge)return challengePrompt(this.challenge,pos.x-shrine,pos.z,t)
   if(this.wing)return puzzlePrompt(this.wing,pos)
   const j=this.plates.findIndex(p=>distance(pos,p)<2.2)
   if(this.chamber===0&&!this.cleared&&j>=0){
    if(this.area===1)return 'Flip lamp and neighbours'
    if(this.area===2)return j===1?'Draw water':this.trial.lights[j]?'In bloom':'Water orchid'
   }
   if(this.canClaimMoonstone&&distance(pos,altar)<2.3)return 'Claim the Moonstone'
   return ''
  }
  if(this.trailhead&&distance(pos,this.trailhead)<2.6)return this.trailHint
  if(this.area===3&&beacons.some((b,i)=>!this.fires[i]&&distance(pos,b)<2.5))return 'Light beacon'
  if(this.area===1&&!this.ready&&blooms.some(b=>distance(b,pos)<2))return 'Light flower'
  if(!this.ready&&distance(pos,entrance)<2.6)return this.task
  return ''
 }
 interact(g){
  const pos=g.pos
  if(this.road)return
  if(this.temple){
   const side=exits.findIndex((v,j)=>this.links[j]!==null&&distance(pos,v)<2.3)
   if(side>=0){
    if(this.openSide(side))return this.crossDoor(g,side)
    if(side===0&&this.challenge?.kind==='key')return unlockDoor(g,this.challenge)
    return g.event('info',this.doorHint(side),1)
   }
   if(this.challenge)return useChallenge(g,this.challenge,pos.x-shrine,pos.z)
   if(this.wing)return usePuzzle(g,this.wing)
   if(this.canClaimMoonstone&&distance(pos,altar)<2.3)return this.claimMoonstone(g)
   const j=this.plates.findIndex(p=>distance(pos,p)<2.2)
   if(this.chamber===0&&!this.cleared&&j>=0){
    const trial=this.trial
    if(this.area===1){
     trial.lights=trial.lights.map((on,k)=>Math.abs(j-k)<=1?!on:on)
     return g.event('loot',this.cleared?'All lamps alight':'Linked lamps reversed',8)
    }
    if(this.area===2){
     if(j===1)trial.water=true
     else if(trial.lights[j])return g.event('info','Already in bloom',8)
     else if(!trial.water)return g.event('info','Fill up at the blue fountain',8)
     else{
      trial.water=false
      trial.lights[j]=true
     }
     trial.lights[1]=trial.water||trial.lights[0]&&trial.lights[2]
     return g.event('loot',this.cleared?'Garden restored':trial.water?'Water collected':'Orchid revived',8)
    }
   }
   return
  }
  if(this.trailhead&&distance(pos,this.trailhead)<2.6)return
  if(distance(pos,entrance)<2.6)return g.enterGate()
  if(this.area===3){
   const j=beacons.findIndex((b,i)=>!this.fires[i]&&distance(pos,b)<2.5)
   if(j>=0){
    this.fires[j]=true
    return g.event(this.ready?'unseal':'loot',this.ready?'Sky Temple unsealed · Shortcut open':'Beacon lit',8)
   }
  }
  if(this.area===1&&!this.ready){
   const i=blooms.findIndex(b=>distance(b,pos)<2)
   if(i>=0){
    if(i!==this.lit)return g.event('info',i<this.lit?'Already alight':'Count the sparks above each flower',8)
    this.lit++
    return g.event(this.ready?'unseal':'loot',this.ready?'Lantern Crypt unsealed · Shortcut open':'Flower lit • Follow the sparks',8)
   }
  }
 }
 advance(g){this.crossDoor(g,0)}
 aim(g){
  // Select at the start of a swing, using the heroine's heading even
  // when the player orbits the camera. Allow a diagonal either way.
  const x=-Math.sin(g.face),z=-Math.cos(g.face)
  const foe=this.nearest(g.pos,this.foes.filter(f=>{
   const dx=f.pos.x-g.pos.x,dz=f.pos.z-g.pos.z
   return x*dx+z*dz>=Math.SQRT1_2*Math.hypot(dx,dz)-1e-8
  }))
  if(!foe||distance(foe.pos,g.pos)>10)return false
  this.shot=foe
  return true
 }
 hit(g,f){
  if(!f.hp||f.mood==='happy')return
  if(f.boss&&(this.guardianWard||g.t-f.hit<.48))return
  const {t,pos}=g
  f.hit=t
  f.hp--
  if(f.boss&&phaseStart(f)){
   this.guardianWard=true
   this.strike=null
   this.turn=0
   this.next=t+.85
  }
  g.event('monster',f.hp?'thud':'vanish',f.pos)
  if(f.route){
   f.roll=null
   f.drop=null
   f.jet=null
   return
  }
  if(f.hp&&this.chamber===1&&this.area===1){
   f.pos.set(shrine+(pos.x>=shrine?-7:7),0,pos.z>0?-5:5)
   g.event('info',rivals[this.area]+' shifted across the crypt',8)
  }
  if(!f.hp){
   this.strike=null
   if(!this.temple)g.hp=Math.min(100,g.hp+25)
   let message
   if(f.boss){
    if(this.area===0)return g.ringBell()
    if(this.area<3){
     const note=this.area===1?'The lanterns hum the second note':'The rain plays the third note'
     return g.event('gate',note+' · '+crossings[this.area].name+' is open')
    }
    message=guardians[this.area]+' defeated • Claim the Moonstone'
   }else if(f===this.sentry)message=f.name+' defeated'
   else if(this.temple)message=this.defended?sparks[this.foes.indexOf(f)]+' defeated':
    this.onward?'Guardian chamber unlocked':rivals[this.area]+' defeated'
   else if(this.ready)return g.event('unseal','Rain Temple unsealed · Shortcut open')
   else message='Orchid Wisp cleared'
   g.event('loot',message,8)
  }
 }
 claimMoonstone(g){
  if(!this.canClaimMoonstone)return false
  this.restoreMoonstone()
  g.treat=g.t+2
  g.event('bell','Moonstone restored • All four temples are free',8)
  return true
 }
 restoreMoonstone(){
  this.won=true
  this.clearAttacks()
  for(const f of [...this.gloamFoes,...this.wildlife,...this.embers]){
   returnHome(f)
   f.hp=f.max
   f.hit=-10
   f.mood='happy'
  }
 }
 roam(g,dt){
  for(const f of this.creatures){
   if(!f.route)continue
   const d=distance(g.pos,f.pos)
   if(d>6)f.greeting=null
   if(f.greeting==null&&d<4.5&&this.visibleFrom(g.pos,f))f.greeting=g.t
   let moving=false
   if(f.greeting!=null&&g.t-f.greeting<1.45)
    turnTo(f,Math.atan2(g.pos.x-f.pos.x,g.pos.z-f.pos.z),dt)
   else moving=this.patrol(f,g,dt*.75)
   f.pace=MathUtils.damp(f.pace,moving?1:0,10,dt)
  }
 }
 patrol(f,g,dt){
  const target=f.anchor??f.route[f.waypoint]
  if(g.t<f.wait||!turnTo(f,Math.atan2(target.x-f.pos.x,target.z-f.pos.z),dt))return
  const gap=distance(target,f.pos)
  const step=Math.min(gap,dt*(1.35+.13*(f.index%3)))
  const x=f.pos.x+Math.sin(f.yaw)*step,z=f.pos.z+Math.cos(f.yaw)*step
  if(this.blocked(x,z,.77)||this.nearArrival(x,z,8.2)||closer(f,g.pos,x,z)){
   if(f.anchor)return
   // Turn back along the current segment if the player stands in the way.
   f.direction*=-1
  }else{
   f.pos.set(x,f.fire?summit(z):0,z)
   f.stride+=step*6.6
   if(gap>step)return true
  }
  if(f.anchor)f.anchor=null
  else f.waypoint=(f.waypoint+f.direction+f.route.length)%f.route.length
  f.wait=g.t+.35+.16*((f.index+f.waypoint)%4)
 }
 // Pursue only while the way back to the patrol stays clear.
 chase(f,player,dx,dz,d,dt,stop=2.7,speed=f.flying?2:3.8){
  if(!turnTo(f,Math.atan2(dx,dz),dt)||d<=stop)return false
  const step=Math.min(dt*speed,d-stop)
  const x=f.pos.x+step*dx/d,z=f.pos.z+step*dz/d
  if(closer(f,player,x,z))return false
  const home=f.anchor??f.pos
  const n=Math.ceil(Math.hypot(x-home.x,z-home.z)*5)
  for(let j=1;j<=n;j++){
   const u=home.x+(x-home.x)*j/n,v=home.z+(z-home.z)*j/n
   if(this.blocked(u,v,.77)||this.nearArrival(u,v,8.2))return false
  }
  f.anchor??=f.pos.clone()
  f.pos.set(x,f.fire?summit(z):0,z)
  f.stride+=step*6.6
  return true
 }
 // Lock the direction before the leap so a sidestep during the windup always works.
 shellAttack(f,g,dt,arriving){
  const {pos,t}=g,d=distance(f.pos,pos)
  const sees=!arriving&&d<(f.alert?10:7.5)&&this.visibleFrom(pos,f)
  const roll=f.roll
  if(!roll){
   if(sees&&t>=f.next){
    f.alert=true
    g.event('monster','sprout',f.pos)
    f.roll={phase:'open',at:t,angle:0}
    f.yaw=Math.atan2(pos.x-f.pos.x,pos.z-f.pos.z)
   }
   return
  }
  const age=t-roll.at
  const phase=name=>{roll.phase=name;roll.at=t}
  if(roll.phase==='open'){
   if(age>=.55)phase('walk')
  }else if(roll.phase==='walk'){
   const moving=sees?this.chase(f,pos,pos.x-f.pos.x,pos.z-f.pos.z,d,dt,1.95,1.35):f.anchor&&this.patrol(f,g,dt)
   f.pace=MathUtils.damp(f.pace,moving?1:0,12,dt)
   if(sees?age>=1.45:!f.anchor||age>3){
    roll.attack=sees
    phase('windup')
   }
  }else if(roll.phase==='windup'){
   f.pace=MathUtils.damp(f.pace,0,15,dt)
   if(age>=.72){
    if(roll.attack&&!arriving){
     phase('charge')
     g.event('monster','tumble',f.pos)
    }
    else {f.alert=false;f.roll=f.anchor=null}
   }
  }else if(roll.phase==='charge'){
   const remaining=(2*Math.PI-roll.angle)*shellRadius
   const step=Math.min(remaining,dt*5.8)
   // Recoil along the approach after contact, keeping the flip continuous.
   const travel=roll.hit?-Math.min(step*.62,roll.recoil):step
   if(roll.hit)roll.recoil+=travel
   const x=f.pos.x+travel*Math.sin(f.yaw),z=f.pos.z+travel*Math.cos(f.yaw)
   // Finish the somersault in place if a ridge interrupts the leap.
   const contact=closer(f,pos,x,z)
   if(!roll.stopped&&!contact){
    roll.stopped=this.blocked(x,z,shellRadius)||this.nearArrival(x,z,8.2)
    if(!roll.stopped)f.pos.set(x,0,z)
   }
   roll.angle+=step/shellRadius
   if(remaining<=step){
    phase('rest')
    g.event('monster','thud',f.pos)
   }
   if(!roll.stopped&&!roll.hit&&contact){
    roll.hit=true
    roll.recoil=.72
   }
  }else if(age>.85){
   f.roll=null
   f.alert=false
   f.anchor=null
   f.next=t+.4
  }
 }
 // Lock the aim before the windup. The rendered stream and the hit test
 // use the same moving front and tail, clipped to the first ridge.
 patrolAttacks(g,dt){
  const {pos,t}=g
  const arriving=this.nearArrival(pos.x,pos.z,4.5)
  const range=this.area===3?fireRange:sprayRange
  const notice=this.area===1?throwRange:range-.5
  for(const f of this.area===1?this.gloamFoes:this.area===3?this.embers:this.splashers){
   if(!f.hp)continue
   if(f.roller){
    this.shellAttack(f,g,dt,arriving)
    continue
   }
   const dx=pos.x-f.pos.x,dz=pos.z-f.pos.z,d=Math.hypot(dx,dz)
   // Nearby footsteps draw attention even from behind. Farther out,
   // require a forward view, then follow the last sighting briefly around cover.
   const ahead=dx*Math.sin(f.yaw)+dz*Math.cos(f.yaw)>.3*d
   const sees=!arriving&&d<=(f.alert?15:ahead?8:notice)&&this.visibleFrom(pos,f)
   if(sees){
    f.lastSeen.copy(pos)
    f.lostAt=t+1.8
   }
   f.alert=sees||(!arriving&&f.alert&&d<=15&&t<f.lostAt&&distance(f.pos,f.lastSeen)>.5)
   if(f.flying){
    // Commit the drop to one spot. A sidestep, jump or ward avoids it.
    if(f.drop){
     const age=t-f.drop.at
     if(age>=releaseTime&&!f.drop.released){
      f.drop.released=true
      g.event('monster','fuse',f.pos)
     }
     if(age<releaseTime+.24){
      turnTo(f,f.drop.yaw,dt)
      f.pace=MathUtils.damp(f.pace,0,12,dt)
      continue
     }
     if(age>=dropDelay&&!f.drop.spent){
      f.drop.spent=true
      g.event('monster','boom',f.drop.pos)
      if(distance(pos,f.drop.pos)<dropRadius&&g.jump<.83&&g.shield<=t&&
       this.visibleFrom(pos,f.drop)&&this.damage(g,10))return true
     }
     if(age>dropDelay+.38)f.drop=null
    }
    if(sees&&d<=throwRange&&t>=f.next){
     const yaw=Math.atan2(dx,dz)
     g.event('monster','trill',f.pos)
     f.drop={pos:pos.clone().setY(0),yaw,distance:d,at:t,spent:false}
     f.next=t+5.4
     continue
    }
    const target=f.lastSeen
    const moving=f.alert?this.chase(f,pos,target.x-f.pos.x,target.z-f.pos.z,distance(target,f.pos),dt,1.6):this.patrol(f,g,dt)
    f.pace=MathUtils.damp(f.pace,moving?1:0,12,dt)
    continue
   }
   if(f.jet&&t<f.jet.at&&!sees){f.jet=null;f.next=t+.6}
   if(!f.jet){
    if(!sees||t<f.next||d>range-.5){
     const target=f.lastSeen
     const moving=f.alert
      ?this.chase(f,pos,target.x-f.pos.x,target.z-f.pos.z,distance(target,f.pos),dt,sees?2.7:.5)
      :this.patrol(f,g,dt)
     f.pace=MathUtils.damp(f.pace,moving?1:0,12,dt)
     continue
    }
    const yaw=Math.atan2(dx,dz),u=Math.sin(yaw),v=Math.cos(yaw)
    let limit=0
    while(limit<range&&!this.blocked(f.pos.x+u*limit,f.pos.z+v*limit,f.fire?.28:.14))limit+=.125
    g.event('monster',f.fire?'snarl':'gulp',f.pos)
    f.jet={yaw,u,v,limit,at:t+inhale,front:mouth,back:mouth,spent:false,splashAt:-1}
    f.next=t+4.6
   }
   const jet=f.jet,age=t-jet.at
   f.pace=MathUtils.damp(f.pace,0,12,dt)
   turnTo(f,jet.yaw,dt)
   if(age<0)continue
   if(!jet.released){
    jet.released=true
    g.event('monster',f.fire?'flare':'spray',f.pos)
   }
   if(f.fire){
    // A single ember follows the grade with a small arc. Use its actual
    // position for both rendering and contact, including on steep slopes.
    if(jet.spent){
     if(t>=jet.splashAt+.32)f.jet=null
     continue
    }
    jet.front=Math.min(jet.limit,mouth+age*6)
    const z=f.pos.z+jet.v*jet.front
    const arc=Math.sin(Math.PI*(jet.front-mouth)/(fireRange-mouth))
    const ground=MathUtils.lerp(f.pos.y,summit(z),MathUtils.smoothstep(jet.front,mouth,1.65))
    jet.height=ground+.92+.23*arc
    const contact=Math.hypot(dx-jet.u*jet.front,dz-jet.v*jet.front)<.65&&pos.y<jet.height+.22
    if(contact||jet.front>=jet.limit){
     jet.spent=true
     jet.splashAt=t
     if(contact&&!arriving&&g.shield<=t&&this.damage(g,10))return true
    }
    continue
   }
   jet.front=Math.min(jet.limit,mouth+age*10)
   jet.back=mouth+Math.max(0,age-spout)*10
   if(jet.back>=jet.limit){
    if(t>=jet.splashAt+.36)f.jet=null
    continue
   }
   const along=dx*jet.u+dz*jet.v
   const gap=along-MathUtils.clamp(along,jet.back,jet.front)
   if(arriving||jet.spent||Math.hypot(gap,dx*jet.v-dz*jet.u)>.59||g.jump>1||g.shield>t)continue
   jet.spent=true
   jet.splashAt=t
   jet.limit=jet.front=Math.max(mouth,Math.min(jet.front,along-.35))
   if(this.damage(g,10))return true
  }
 }
 tick(g,dt){
  const {pos,t}=g
  this.survey(pos)
  if(this.road){
   if(this.growing&&!g.jump)seedBeds.forEach(([x,z],j)=>{
    if(this.sprouted[j]||Math.hypot(pos.x-origin-x,pos.z-z)>2.15)return
    this.sprouted[j]=true
    g.event('loot',this.growing?'Lotus awakened · Find its twin':'A lily bridge grew in the northeast',8)
   })
   const [x,z]=this.road.rest
   if(this.springAvailable(this.area)&&Math.hypot(pos.x-origin-x,pos.z-z)<2.25){
    this.rested[this.area]=true
    g.hp=100
    g.treat=t+1.4
    g.event('loot','Resting spring • Full health',8)
   }
   if(pos.z<farBank.z-.02&&Math.abs(pos.x-origin)<2)return this.crossBank(g,true)
   if(pos.z>landing.z+.02)return this.crossBank(g,false)
   return
  }
  if(this.temple){
   const u=pos.x-shrine
   const side=Math.abs(u)<1.55?(pos.z>=door.z?2:pos.z<=innerGate.z?0:-1):
    Math.abs(pos.z)<1.55&&Math.abs(u)>=9?(u<0?1:3):-1
   if(side>=0&&this.openSide(side))return this.crossDoor(g,side)
   if(this.wing){
    const p=this.wing
    if(p.blownUntil>t){
     g.step(pos,0,Math.min(17*dt,Math.max(0,5.6-pos.z)),.31)
     return
    }
    return tickPuzzle(g,p)
   }
   if(this.returnSpot){
    const d=distance(this.returnSpot,pos)
    if(d>1)this.onReturnSpot=false
    if(!g.jump&&d<.69&&!this.onReturnSpot){
     this.onReturnSpot=true
     return g.event('offerReturn')
    }
   }
  }
  if(!this.temple&&pos.z>exit.z+.02&&Math.abs(pos.x-origin)<2)return this.crossBank(g,false)
  if(this.won&&!this.temple)return this.roam(g,dt)
  if(this.won&&this.sentry)return
  if(this.chamber===0){
   const {lights}=this.trial
   const j=this.plates.findIndex(p=>distance(p,pos)<1.44)
   if(j>=0&&!g.jump&&!this.cleared){
    if(this.area===0&&this.plate!==j){
     const correct=j===lights.indexOf(false)
     if(correct)lights[j]=true
     else lights.fill(false)
     g.event(correct?'loot':'info',this.cleared?'Seal Gallery complete':correct?'Seal lit':'Start again with one spark',8)
    }
    if(this.area===3&&g.landed===t&&!lights[j]){
     lights[j]=true
     // Each new landing plays the next pitch, in any pad order.
     const note=lights.filter(Boolean).length-1
     if(this.cleared)g.event('answer','The Moonstone answered the chimes',8)
     else g.event('note','Chime awakened · '+(note+1)+' / 3',note)
    }
   }
   this.plate=j
   return
  }
  if(this.challenge)tickChallenge(g,this.challenge,pos.x-shrine,pos.z,dt)
  if(this.shot){
   const f=this.shot
   g.pulseTarget.copy(f.pos)
   g.pulseTarget.y=f.pos.y+(f.boss?guardianHeight:1.1)
   if(t>=g.pulse+pulseTravel/g.pulseSpeed){
    this.shot=null
    g.pulsePending=false
    this.hit(g,f)
   }
  }
  if(!this.defended)return
  if(!this.temple){
   if(this.patrolAttacks(g,dt)||this.area!==2)return
   const target=this.nearest(pos,this.wisps)
   if(!target||distance(target.pos,pos)>10){this.strike=null;return}
  }
  for(const f of this.foes){
   if(!f.hp||!this.temple||this.chamber===1&&this.area===2)continue
   if(f===this.sentry){
    // Leave the puzzle and the route around it clear.
    const x=shrine+2.4*Math.sin(t*.8)
    const next=MathUtils.clamp(x,f.pos.x-dt*2,f.pos.x+dt*2)
    if(!closer(f,pos,next,f.pos.z))f.pos.x=next
    continue
   }
   if(this.chamber===1&&this.area===3&&this.strike?.kind==='cross'){
    const remaining=this.strike.at-t
    if(remaining<.36){
     const center=this.strike.center
     const fraction=Math.min(1,dt/Math.max(dt,remaining+dt))
     const steps=Math.ceil(distance(f.pos,center)*fraction/.075)
     const fromX=f.pos.x,fromZ=f.pos.z
     for(let k=1;k<=steps;k++){
      const u=fraction*k/steps
      const x=MathUtils.lerp(fromX,center.x,u),z=MathUtils.lerp(fromZ,center.z,u)
      if(closer(f,pos,x,z))break
      f.pos.set(x,0,z)
     }
    }
    continue
   }
   const d=distance(pos,f.pos)
   const step=Math.min(dt*(f.boss?1.25+.55*phaseOf(f):this.area===3?3.2:1.9),Math.max(0,d-(f.boss?3.5:2)))
   if(step&&t-f.hit>.45){
    f.pos.x+=(pos.x-f.pos.x)*step/d
    f.pos.z+=(pos.z-f.pos.z)*step/d
   }
  }
  const guardian=this.chamber===2
  const phase=guardian?phaseOf(this.boss):0
  if(!this.strike&&t>=this.next){
   const turn=this.turn++
   const moves=this.sentry?.moves??(guardian?phases[this.area][phase]:rivalMoves[this.chamber===1?this.area:0])
   const kind=moves[turn%moves.length]
   const center=kind==='ring'?this.nearest(pos).pos.clone():pos.clone()
   center.y=0
   g.event('monster','omen',this.nearest(pos,this.temple?this.foes:this.wisps).pos)
   const duration=flashTime-phase*.13
   this.strike={center,kind,at:t+duration,duration,width:kind==='star'?.84:1.25,
    radius:kind==='ring'?7:kind==='bloom'?2.6:this.temple?2.8+phase*.35:2}
  }
  const s=this.strike
  if(!s||t<s.at)return
  this.strike=null
  this.next=t+(guardian?1.25-phase*.35:1.65)
  this.guardianWard=false
  if(!inStrike(s,pos)||g.shield>t||g.jump>1)return
  this.damage(g,this.temple?25:15)
 }
 // Test both actors' final positions, including the last movement substep
 // just outside the footprint. One injury window covers overlapping attacks.
 contact(g){
  if(g.shield>g.t||g.t-g.hit<.9)return
  for(const f of this.foes){
   if(f.hp>0&&distance(g.pos,f.pos)<=bodyGap(f)+.075&&this.visibleFrom(g.pos,f)){
    this.damage(g,10)
    return
   }
  }
 }
 damage(g,amount){
  if(this.won||g.t-g.hit<.9)return
  g.hp-=amount
  g.hit=g.t
  g.event('damage')
  if(g.hp<=0){
   for(const f of this.foes){
    if(f.boss)f.hp=f.max
    returnHome(f)
   }
   this.travel(g,this.area,{temple:this.temple,room:this.chamber})
   g.hp=100
   g.event('rescue','Toto brought you back to the entrance')
   return true
  }
 }
}
