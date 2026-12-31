import {validValues} from './wingChallenges.js'
import {Game} from '../../game.js'
import {scatterCoins} from './coins.js'
import {loadHome,homeData,restoreHome} from './lane.js'
import {releaseDelivery,vault} from './sunstones.js'
import {phaseStart} from './duels.js'

const fields=['hp','coins','potions','outfit','totoOutfit','match','done','roomKey']
const flags=['visited','crossed','sprouted','rested','found','fires']
const boxFields=['x','y','z','yaw','slopeX','slopeZ']
const pick=(object,keys)=>Object.fromEntries(keys.map(k=>[k,object[k]]))
const enemies=r=>[...r.bosses,...r.gloamFoes,...r.wildlife,...r.embers]
const hp=f=>f.hp
const key=slot=>'moonstone.adventure.'+(slot||'auto')

function snapshot(g){
 const r=g.reaches,coins=g.coinGroups.flat()
 // Set a carried crate down on a copy. Never disturb the live animation.
 const grip=g.crateGrip
 const boxes=g.crates.map(box=>{
  if(box===grip?.box){
   box={...box}
   releaseDelivery({pos:g.pos,crateGrip:{...grip,box,turn:grip.turn&&{...grip.turn}}})
  }
  return {...pick(box,boxFields),base:g.crates.indexOf(box.base)}
 })
 return JSON.stringify({
  version:1,time:Date.now(),place:r.temple?r.title+' · '+r.chamberName:r.title,
  ...pick(g,fields),collected:g.collected,opened:g.opened,statueMoved:Number.isFinite(g.statueAt),boxes,
  pickups:coins.map(p=>p.taken),choices:coins.map(p=>p.choice),home:homeData(g),
  area:r.area,temple:r.temple,room:r.chamber,road:!!r.road,north:r.road?r.roadFrom>r.area:r.returning,
  ...pick(r,flags),lit:r.lit,won:r.won,trails:r.trails.map(a=>a.join('')),enemies:enemies(r).map(hp),
  trials:r.trials.map(t=>({lights:t.lights,water:t.water,guards:t.guards.map(hp),
   sentries:t.sentries.map(hp),challenges:t.challenges.map(p=>pick(p,['solved','values'])),
   wings:t.wings.map(p=>pick(p,['solved','turns','note','trail']))})),
  position:g.room<0&&g.laneRoom<0&&!g.porchSeat&&!g.jump?
   {pos:g.pos.toArray(),pet:g.pet.toArray(),face:g.face,yaw:g.yaw,pitch:g.pitch,plate:r.plate}:null
 })
}

function requireValid(condition){
 if(!condition)throw Error('Invalid adventure data')
}
const number=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
function list(values,count){
 requireValid(Array.isArray(values)&&values.length===count)
 return values
}
function checks(values,count){
 requireValid(list(values,count).every(v=>typeof v==='boolean'))
 return values
}
function restoreHP(foes,values){
 list(values,foes.length).forEach((n,i)=>{
  requireValid(number(n,foes[i].max))
  foes[i].hp=n
 })
}

// Rebuild simulation objects before swapping them in. A bad slot cannot
// partially overwrite a running game. Never resume attacks or cutscenes.
function restore(game,s){
 const g=new Game(undefined,game.flowers,game.dragonPaused),r=g.reaches
 requireValid(s.version===1&&number(s.area,3)&&number(s.lit,3)&&!(s.road&&s.temple))
 requireValid(!s.road||s.area<3)
 requireValid(!s.temple||number(s.room,6))
 // Slot 1 used to be the well chest. Keep its discovery across upgrades.
 const moved=s.statueMoved??s.hoisted
 checks([s.match,s.done,s.roomKey,s.temple,s.road,s.north,s.won,moved],8)
 requireValid(number(s.coins,Number.MAX_SAFE_INTEGER)&&number(s.potions,Number.MAX_SAFE_INTEGER)&&
  number(s.outfit,4)&&number(s.totoOutfit,4)&&s.hp>0&&s.hp<=100&&Number.isFinite(s.hp))
 Object.assign(g,pick(s,fields))
 g.collected=checks(s.collected,g.collected.length)
 g.count=g.collected.filter(Boolean).length
 g.opened=checks(s.opened,g.opened.length)
 g.lid=g.opened.map(Number)
 if(moved||g.opened[vault]||g.collected[vault])g.statueAt=-10
 list(s.boxes,g.crates.length).forEach((box,i)=>{
  requireValid(boxFields.every(k=>Number.isFinite(box[k]))&&(box.base===-1||
   number(box.base,g.crates.length-1)&&s.boxes[box.base].base===-1))
  Object.assign(g.crates[i],pick(box,boxFields),{base:g.crates[box.base]??null})
 })
 g.coinGroups=scatterCoins(s.pickups,s.choices)
 if(s.home)requireValid(s.won&&restoreHome(g,s.home))
 for(const k of flags)r[k]=checks(s[k],r[k].length)
 r.lit=s.lit
 restoreHP(enemies(r),s.enemies)
 // Older guardians had one third of their current health.
 if(!s.trials[0].sentries)for(const boss of r.bosses){
  requireValid(boss.hp*3<=boss.max)
  boss.hp*=3
 }
 if(s.won)r.restoreMoonstone()
 r.trails.forEach((trail,i)=>{
  const row=s.trails[i]
  requireValid(typeof row==='string'&&row.length===trail.length&&!/[^01]/.test(row))
  trail.set(row.split(''))
 })
 if(s.temple||s.road||s.area)r.travel(g,s.area,{temple:s.temple,room:s.room,road:s.road,north:s.north})
 r.trials.forEach((trial,i)=>{
  const t=s.trials[i]
  trial.lights=checks(t.lights,trial.lights.length)
  trial.water=!!t.water
  restoreHP(trial.guards,t.guards)
  trial.wings.forEach((p,j)=>{
   const w=t.wings[j]
   requireValid(list(w.turns,p.turns.length).every(v=>number(v,Number.MAX_SAFE_INTEGER))&&
    number(w.note,p.song?.length??0)&&Array.isArray(w.trail)&&w.trail.length<=p.pads.length&&
    w.trail.every(v=>number(v,p.pads.length-1))&&typeof w.solved==='boolean')
   Object.assign(p,pick(w,['solved','turns','note','trail']))
  })
  // Preserve completed wings from the original five-room temples.
  if(!t.sentries){
   trial.wings.forEach((p,j)=>{
    if(!p.solved)return
    trial.sentries[j].hp=0
    trial.challenges[j].solved=true
   })
  }else if(!t.challenges){
   // Earlier sentry rooms used a shield or one set of floor plates.
   restoreHP(trial.sentries,t.runes?t.sentries:t.sentries.map(f=>f.hp))
   trial.challenges.forEach((p,j)=>{
    const length=[[2,1],[1,1],[2,2],[2,1]][i][j]
    p.solved=t.runes?t.runes[j].length===length:!trial.sentries[j].hp
   })
  }else{
   restoreHP(trial.sentries,t.sentries)
   list(t.challenges,trial.challenges.length).forEach(({solved,values},j)=>{
    const p=trial.challenges[j]
    // Snow Spire gained a fourth ring. It starts at the bottom of the first post.
    if(p.kind==='spire'&&Array.isArray(values)&&values.length===3)values=solved?[2,2,2,2]:[...values,0]
    // Sun Catcher now counts catches. Lily Leap grew from five lilies to seven.
    if(p.kind==='sun'&&Array.isArray(values)&&!values.length)values=[0]
    if(p.kind==='frogs'&&Array.isArray(values)&&values.length===5)values=solved?[0,0,0,1,0,0,0]:p.start.slice()
    requireValid(typeof solved==='boolean'&&validValues(p,values))
    Object.assign(p,{solved,values})
   })
  }
 })
 r.guardianWard=r.chamber===2&&phaseStart(r.boss)
 // Use the entrance if an indoor door closed or a moving obstacle is in the way.
 if(s.position){
  const {pos,pet,face,yaw,pitch,plate}=s.position
  requireValid([...list(pos,3),...list(pet,3),face,yaw,pitch].every(Number.isFinite))
  if(!g.solid(pos[0],pos[2],.31,false,pos[1])){
   g.pos.fromArray(pos)
   g.pet.fromArray(pet)
   Object.assign(g,{face,yaw,pitch})
   r.plate=plate
  }
 }
 Object.assign(game,g,{event:game.event})
}

export function adventureSaves(game,storage){
 let last=null
 function read(slot){return storage.getItem(key(slot))}
 function load(slot){
  try{
   const raw=read(slot)
   if(!slot&&!raw)return loadHome(game,storage)
   restore(game,JSON.parse(raw))
   if(!slot)last=raw
   return true
  }catch{return false}
 }
 function save(slot,force=false){
  try{
   // A stale background tab must not roll back another tab's progress.
   if(!slot&&!force&&read(0)!==last)return false
   const raw=snapshot(game)
   storage.setItem(key(slot),raw)
   if(!slot)last=raw
   return true
  }catch{return false}
 }
 function slots(){
  return [0,1,2,3].map(slot=>{
   try{
    const raw=read(slot)
    if(!raw)return null
    const s=JSON.parse(raw)
    requireValid(s.version===1&&typeof s.place==='string'&&Number.isFinite(s.time))
    return {place:s.place,time:s.time,stones:checks(s.collected,3).filter(Boolean).length}
   }catch{return {place:'Unavailable',time:0,stones:0}}
  })
 }
 return {save,load,slots}
}
