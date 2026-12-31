import {chests,vault,roof,tiles,surfaceHeight,onRoof,crates,cratePrompt,handleCrate,moveDelivery,releaseDelivery,atStatue,inCourt,stairHeight,statueSlide,stepAt,treasureBlocked} from './web/gameplay/sunstones.js'
import {coinSpace,crossesCoin,scatterCoins} from './web/gameplay/coins.js'
// Sunvale simulation in metres. The renderer reads this state but owns all meshes.
import {Vector3,MathUtils} from 'three'
import {totoBed,clockSite,atTower,court,lampLift,stairCorners,sites,height,floor,world,pickupDuration,grove,cottageTrees,lane,laneX,yard,laneDoors,lotDepth,lotPoint} from './web/gameplay/sites.js'
import {positionAt,circuit,warningLead,breathLength,pulseTravel,pulseWindup,swingTime,protectionCooldown} from './web/gameplay/patrol.js'
import {blockedBreath} from './web/gameplay/dragonCover.js'
import {blastRock} from './web/gameplay/wingChallenges.js'
import {Reaches,origin,gate,shrine,summit,boundary,sanctuarySize,entrance,keeps,guardians} from './web/gameplay/reaches.js'
import {neighbors,tendGarden,bringCanInside,cabinet,shelfTrip,gardenCycle,potionReady,shelfTime,shelfSize,delivery,bakeCycle,harvest,harvestCycle,orchardCycle,fruitTrees,treeSide,fruitBushes} from './web/gameplay/neighbors.js'
import {locals,nightClerk,laneTime,laneRoom,lotFloor,laneBlocked,laneLocked,roomName,friend,gardenAction,favors,newHome,furniture} from './web/gameplay/lane.js'
import {porchAt,nearbyChair,sitDown,standUp,restTime} from './web/gameplay/porch.js'
import {dailyStock,shopDay,pieceName} from './web/gameplay/stock.js'
import {cottagePoint} from './web/gameplay/furniture.js'
import {chooseScent,chestSpace,nearChest} from './web/gameplay/forage.js'

const {sin,cos,hypot,abs,PI}=Math
const {clamp}=MathUtils

export const potionPrice=3
export const bombRadius=5
const shopDistance=1.2
const spinTime=.8,spinReach=2.25

export {grove}
// One lantern per gap between shops. Leave room for the grocer’s fruit tree.
export const lampSites=[[-6.2,9.5,1],[6.2,8.1,-1],[-6.2,-1.5,1],[6.2,-1.5,-1],[-6.2,19.3,1]]
// Obstacle sizes include clearance for a .29 m walker. Reserve the full
// head-width at leaning trunks, plus Bram's low boughs and berry bushes.
const props=[
 ...grove.map(([x,z])=>[x,z,1.44]),
 ...cottageTrees.map(([x,z])=>[x,z,1.44,true]),
 ...fruitTrees.map(([x,z])=>[x,z,1.29]),
 ...fruitTrees.map(([x,z])=>[x-.21*treeSide(z),z-.81*treeSide(z),.93]),
 ...fruitBushes.map(([x,z])=>[x,z,.91]),
 ...lampSites.map(([x,z])=>[x,z,.84])
]

const homes=sites.map(([x,z,yaw,name,,width=1],i)=>({
 name,level:floor(x,z)+.008,
 u:(a,b)=>((a-x)*cos(yaw)-(b-z)*sin(yaw))/width,
 v:(a,b)=>(a-x)*sin(yaw)+(b-z)*cos(yaw),
 door:world(i,0,3),
 followX:.59*cos(yaw)+.58*sin(yaw),followZ:.58*cos(yaw)-.59*sin(yaw)
}))

const shopDoors=[...homes.map(h=>h.door),...laneDoors]
export function room(x,z){
 for(let i=0;i<homes.length;i++){
  const h=homes[i]
  if(abs(h.u(x,z))<3.6&&abs(h.v(x,z))<3)return i
 }
 return -1
}
export function ground(x,z){
 if(Math.abs(x-shrine)<40||Math.abs(x-origin)<40)return 0
 const i=room(x,z)
 return i<0?height(x,z):homes[i].level
}
const point=(x,z)=>new Vector3(x,ground(x,z),z)
export {chests}
export const destination=point(clockSite.x,clockSite.z-3)
const spawn=point(0,20),companion=point(1.65,18.9)
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)

const travelerRadius=.31
const noPickups=[]
export {coinSites} from './web/gameplay/coins.js'

export class Game{
 constructor(event=()=>{},flowers=[],dragonPaused=false){
  this.dragonPaused=dragonPaused
  this.event=event
  this.flowers=flowers
  this.pos=new Vector3()
  this.pet=new Vector3()
  this.target=new Vector3()
  this.pulseOrigin=new Vector3()
  this.pulseTarget=new Vector3()
  this.keys=new Set()
  this.reset()
 }
 // A new adventure clears every discovery. Reviving and fast travel
 // only call resetPosition, so collected stones and outfits survive.
 reset(){
  this.reaches=new Reaches()
  this.neighbors=neighbors.map(person=>({...person}))
  this.allLocals=locals.map((person,local)=>({...person,local}))
  this.initialLocals=this.allLocals.filter(person=>!person.afterFeast)
  this.laneDoors=lane.map(()=>0)
  this.clock=0
  this.shopDay=null
  this.stock=[]
  this.lastRound=false
  this.home=newHome()
  this.previewOffset=0
  this.closed=false
  this.obstacles=[...props,...this.neighbors.map(({x,z})=>[x,z,.66])]
  // Steering uses the same live obstacles plus the ground chest. Its
  // wider berth belongs only to the companion, never the traveler.
  this.petObstacles=[...this.obstacles,[chestSpace.x,chestSpace.z,chestSpace.r+.08]]
  this.keys.clear()
  this.touchF=this.touchR=0
  this.runMode=false
  this.t=this.stride=this.count=0
  this.swordReady=this.bombReady=this.potionReady=this.potions=0
  this.coins=6
  this.open=homes.map(()=>0)
  this.roomKey=false
  this.outfit=this.totoOutfit=0
  this.match=true
  this.crates=crates.map(c=>({...c}))
  this.statueAt=Infinity
  this.lid=chests.map(()=>0)
  this.opened=chests.map(()=>false)
  this.collected=chests.map(()=>false)
  this.collectedAt=chests.map(()=>-Infinity)
  this.unsealAt=Infinity
  this.hp=100
  this.shield=this.protectionReady=this.treat=0
  this.drawStart=this.swing=-10
  this.done=this.journal=false
  this.ring=-10
  this.hit=-1
  this.attackAt=this.dragonPaused?Infinity:circuit
  this.pulse=this.deflected=this.alertedAt=-10
  this.pulsePending=false
  this.pulseOrigin.set(0,0,0)
  this.pulseTarget.set(0,0,0)
  this.hurt=this.warning=this.inCover=false
  this.fire=false
  this.target.set(3.36,ground(3.36,10.66)+.17,10.66)
  this.resetPosition()
  this.coinGroups=scatterCoins()
 }
 resetPosition(){
  if(this.crateGrip)releaseDelivery(this)
  this.crateGrip=null
  this.watchSpot=null
  this.recallAfter=0
  this.porchSeat=null
  this.spin=null
  this.swordHeld=false
  this.burst=null
  this.returnedFromRoom=false
  this.sleeping=false
  this.petResting=false
  this.upstairs=false
  if(!this.dragonPaused&&this.reaches.active&&!this.done)this.attackAt=(Math.floor(this.t/circuit)+1)*circuit
  this.reaches.leave()
  this.pos.copy(spawn)
  this.pet.copy(companion)
  this.face=PI
  this.petYaw=PI-.22
  this.sniff=this.tracking=this.petPace=this.petStride=this.visits=0
  this.sniffHeight=.36
  this.scent=null
  this.roamAfter=this.t+3.45
  this.moving=this.petRunning=false
  this.pace=0
  this.landed=-1
  this.lastStep=this.t
  this.jump=this.up=this.yaw=this.pitch=this.turnTime=0
 }

 lookAround(dx,dy=0){
  // Orbit just the chairs so getting up restores the walking view.
  const seat=this.porchSeat
  if(seat){
   seat.yaw=Math.atan2(sin(seat.yaw+dx),cos(seat.yaw+dx))
   // Keep the same rider's view across the wrap at ±π. The side we
   // entered from chooses the nearer chair, even on mirrored porches.
   if(abs(seat.yaw)<.94)seat.viewer=null
   else if(!seat.viewer){
    const toward=sin(seat.yaw)*Math.sign(lane[seat.seat.house][0])
    seat.viewer=(seat.other.z-seat.seat.z)*toward>0?'hero':'toto'
   }
   seat.pitch=clamp(seat.pitch+dy,-.175,.39)
  }else{
   this.yaw+=dx
   this.pitch=clamp(this.pitch+dy,-1.02,.98)
  }
 }
 setClock(now){
  this.clock=now+this.previewOffset
  const local=new Date(this.clock),hour=local.getHours()
  const day=shopDay(local)
  if(this.shopDay!==day){
   this.shopDay=day
   this.stock=dailyStock(day)
  }
  // Allow time to finish a batch, collect the can and walk indoors by nine.
  this.lastRound=hour===20&&(local.getMinutes()===59||local.getMinutes()===58&&local.getSeconds()>=55)
  const closed=hour>=21||hour<7
  if(closed===this.closed)return
  this.closed=closed
  const fern=this.neighbors[2]
  if(closed)Object.assign(fern,bringCanInside(13))
  else{
   delete fern.packing
   Object.assign(fern,tendGarden(0))
   fern.soldBatch=-1
  }
  Object.assign(this.neighbors[4],neighbors[4],closed?nightClerk:{})
  this.returnedFromRoom=false
 }
 // Store the next local calendar morning. DST can make a night shorter or longer.
 startCottage(){
  const dawn=new Date(this.clock||Date.now())
  dawn.setDate(dawn.getDate()+1)
  this.home.readyAt=dawn.setHours(7,0,0,0)
 }
 finishCottage(){
  this.home.readyAt=0
  this.home.moved=true
  this.event('loot','Your cottage is ready on the west lane!',8)
 }
 // The welcome scene has its own pre-feast Game. Visitors join the lane
 // when play resumes, including saves made during construction.
 get locals(){return this.cottageStarted?this.allLocals:this.initialLocals}
 get cottageStarted(){return this.home.moved||!!this.home.readyAt}
 get laneRoom(){
  if(this.reaches.active)return -1
  const i=laneRoom(this.pos.x,this.pos.z)
  return i!==1||this.home.moved?i:-1
 }
 get residence(){
  const i=this.laneRoom
  if(i<=0)return ''
  const [x,z]=lane[i],side=Math.sign(x)
  return roomName(i,(this.pos.z-z)*side,(x-this.pos.x)*side)
 }
 get houseNotice(){
  if(this.reaches.active||this.laneRoom>=0)return ''
  const i=laneDoors.findIndex(([x,z],j)=>j>0&&hypot(this.pos.x-x,this.pos.z-z)<2.3)
  if(i===1&&this.home.readyAt)return 'Under construction · Ready at 7 AM'
  if(i>1&&this.closed)return lane[i][3]+' · Asleep until 7 AM'
  return ''
 }
 get canRestAtHome(){
  if(!this.closed||this.laneRoom!==1)return false
  const [u,v]=cottagePoint(this.pos)
  return this.home.placed.some((bed,id)=>bed&&furniture[id].type===2&&
   (v>-.5&&bed.v>-.5||roomName(1,u,v)===roomName(1,bed.u,bed.v))&&hypot(u-bed.u,v-bed.v)<2.4)
 }
 get favor(){return favors[this.home.completed%favors.length]}
 get lockedShop(){
  if(!this.closed||this.room>=0||this.laneRoom>=0)return false
  return homes.some((h,i)=>i!==4&&hypot(this.pos.x-h.door[0],this.pos.z-h.door[1])<2.4)||
   hypot(this.pos.x-lane[0][0]+3,this.pos.z-lane[0][1])<2.4
 }
 buyFurniture(id){
  const piece=furniture[id]
  if(!this.reaches.won||this.closed||this.neighbor!==this.locals[0]||!Number.isInteger(id)||!piece||
   !this.stock.includes(id)||this.home.owned[id]||this.coins<piece.price)return false
  this.coins-=piece.price
  this.home.owned[id]=true
  this.event('loot',pieceName(id)+' added to inventory',8)
  return true
 }
 deliver(person){
  if(!this.home.moved||!this.home.gift||person.name!==this.favor.name||person!==this.neighbor)return false
  this.home.gift=false
  this.home.completed++
  this.coins+=4
  this.event('loot','Favor complete · 4 coins',8)
  return true
 }
 // Support the full footprint until it clears the edge on the way down.
 // Otherwise gravity can lower the feet inside the previous riser's collider.
 supportAt(x,z){
  if(!this.reaches.active)return stepAt(x,z,travelerRadius,this.crates,this.pos.y)
 }
 groundAt(x,z){
  if(inCourt(x,z)&&statueSlide(this)===1)return stairHeight(x)
  const step=!this.reaches.active&&stepAt(x,z,0,this.crates,-Infinity)
  if(step)return surfaceHeight(step,x,z)
  const lot=laneRoom(x,z)
  if(lot>=0&&(lot!==1||this.home.moved))return lotFloor(lot)
  const porch=porchAt(x,z)
  if(porch>0&&(porch!==1||this.cottageStarted))return lotFloor(porch)
  if(this.reaches.area===3&&!this.reaches.temple)return summit(z)
  const y=ground(x,z)
  if(!this.upstairs||this.room!==4)return y
  const h=homes[4]
  const edge=Math.max(abs(h.u(x,z)-totoBed.u)/.58,abs(h.v(x,z)-totoBed.v)/.79)
  return y+totoBed.height*(1-MathUtils.smoothstep(edge,.68,1.08))
 }
 get pickups(){
  const r=this.reaches
  return r.road||r.temple?noPickups:this.coinGroups[r.area]
 }
 get room(){
  const {x,y,z}=this.pos
  return onRoof(x,z,y)?-1:room(x,z)
 }
 get atStairs(){
  const i=this.room
  if(i<0)return false
  const [s,f]=stairCorners[i],h=homes[i],{x,z}=this.pos
  return h.u(x,z)*s>.46&&h.v(x,z)*f>1.024
 }
 changeFloor(){
  const i=this.room
  if(i<0||!this.atStairs)return
  if(i===4&&!this.upstairs&&!this.roomKey)return this.event('talk',this.neighbors[4])
  this.petResting=false
  const [s,f]=stairCorners[i]
  this.upstairs=!this.upstairs
  this.returnedFromRoom=i===4&&!this.upstairs
  const [x,z]=world(i,s*.62,f*1.27)
  this.pos.set(x,ground(x,z),z)
  const [a,b]=world(i,-s*.28,f*1.07)
  this.pet.set(a,ground(a,b),b)
  const [cx,cz]=world(i,this.upstairs?1.52*s:0,this.upstairs?-1.4*f:0)
  this.yaw=Math.atan2(cx-x,z-cz)
  this.petYaw=this.yaw
  this.face=-this.yaw
  this.pitch=this.upstairs?.16:0
  this.event('threshold')
  this.event('info',homes[i].name+(this.upstairs?' · Upstairs':i===4?' · Reception':' · Shop'),7)
 }
 nearbyChest(){
  if(this.reaches.active||this.upstairs||this.room>=0||this.jump||this.up>0)return -1
  return chests.findIndex((c,i)=>!this.collected[i]&&distance(this.pos,c)<1.85&&
   (i!==vault||statueSlide(this)===1&&inCourt(this.pos.x,this.pos.z)&&this.pos.x>=court.x+court.run)&&
   (i!==roof||this.supportAt(this.pos.x,this.pos.z)===tiles))
 }
 get near(){return chests[this.nearbyChest()]}
 checkIn(){
  if(this.room!==4||this.upstairs||(!this.atStairs&&this.neighbor?.room!==4))return
  this.returnedFromRoom=false
  this.roomKey=this.upstairs=true
  const [x,z]=world(4,-.34,-.94)
  const [cx,cz]=world(4,1.84,1.13)
  this.pos.set(x,ground(x,z),z)
  this.yaw=Math.atan2(cx-x,z-cz)
  this.face=-this.yaw
  this.pitch=.34
  this.settleToto()
  this.event('threshold')
 }
 settleToto(){
  const [a,b]=world(4,totoBed.u,totoBed.v)
  this.pet.set(a,this.groundAt(a,b),b)
  this.petYaw=Math.atan2(a-this.pos.x,b-this.pos.z)
  this.petResting=true
  this.petRunning=this.moving=false
  this.petPace=this.pace=this.tracking=this.sniff=0
  this.scent=null
 }
 get byBed(){
  if(!this.upstairs||this.room!==4||this.atStairs)return false
  const h=homes[4],{x,z}=this.pos
  return h.u(x,z)>-.5&&h.v(x,z)>-1.1
 }
 get objective(){
  if(this.reaches.active)return this.reaches.objective(this.pos)
  const i=this.room
  if(this.upstairs){
   const [s,f]=stairCorners[i]
   return point(...world(i,s*1.19,f*2.32))
  }
  if(i>=0)return null
  if(this.reaches.won)return null
  return this.reaches.trailOpen?this.reaches.trailhead:this.count===3?gate:null
 }
 // Rendering, collision, walking through and pressing E use the same lock.
 get passage(){
  const r=this.reaches
  if(r.temple||r.road)return null
  if(r.active?!r.ready:this.count!==3)return null
  return {area:r.area,temple:true}
 }
 fastTravel(area){
  const r=this.reaches
  if(!Number.isInteger(area)||!r.visited[area])return false
  if(area)r.travel(this,area)
  else{
   this.resetPosition()
   this.warning=this.fire=this.pulsePending=false
   this.pulse=-10
  }
  return true
 }
 enterGate(){
  const route=this.passage
  if(!route)return this.event('info',this.prompt,8)
  this.reaches.travel(this,route.area,route)
 }
 get neighbor(){
  if(this.porchSeat||this.reaches.active||this.upstairs||this.atStairs||this.near)return null
  const room=this.room
  if(!this.closed){
   const local=this.locals.find(n=>(n.local===0?this.laneRoom===0:this.laneRoom<0)&&distance(this.pos,n)<2.55)
   if(local)return local
  }
  if(this.closed&&room!==4)return null
  if(room===0&&(this.t-this.neighbors[0].delay)%bakeCycle>=41)return null
  return this.neighbors.find(person=>(person.room??-1)===room&&distance(this.pos,person)<2.55)??null
 }
 buyPotion(seller){
  if(this.reaches.won||seller!==this.neighbors[2]||this.neighbor!==seller)return false
  if(this.coins<potionPrice||seller.sale)return false
  const phase=seller.time%gardenCycle,batch=Math.floor(seller.time/gardenCycle)
  const fresh=phase>=potionReady&&phase<shelfTime&&seller.soldBatch!==batch
  if(fresh)seller.soldBatch=batch
  else if(!seller.stock)return false
  // Conversation freezes the recipe. A shelf sale runs its own short trip.
  const fetch=!fresh&&seller.room===1
  const carrying=fresh&&phase>=50.6
  seller.sale={fresh,fetch,carrying,slot:Math.max(0,seller.stock-1),elapsed:0,trip:0,duration:fetch?6.7:2.6}
  this.advanceSale(0)
  this.coins-=potionPrice
  this.potions++
  this.event('loot','Red potion purchased',2)
  return true
 }
 finishSale(){
  const sale=this.neighbors[2].sale
  if(sale)this.advanceSale(sale.duration)
 }
 advanceSale(dt){
  const fern=this.neighbors[2],sale=fern.sale
  if(!sale)return false
  sale.elapsed+=dt
  if(!sale.fresh&&!sale.picked&&sale.elapsed>=(sale.fetch?2.3:.24)){
   fern.stock--
   sale.picked=true
  }
  if(sale.elapsed>=sale.duration){
   fern.sale=null
   return false
  }
  sale.trip=sale.fetch?Math.min(7,sale.elapsed*7/4.6):0
  sale.position=sale.fetch?shelfTrip(sale.trip,sale.slot,fern):{x:fern.x,z:fern.z,turn:fern.turn,walk:0}
  sale.present=MathUtils.smoothstep(sale.elapsed,sale.duration-2.1,sale.duration-1.55)
  return true
 }
 drink(){
  if(this.crateGrip||this.reaches.won||this.sleeping||this.porchSeat||this.journal||this.t<this.potionReady)return
  if(!this.potions)return this.event('info','Visit Wildmint Apothecary',2)
  if(this.hp===100)return this.event('info','Full health',2)
  this.hp=Math.min(100,this.hp+45)
  this.potions--
  this.potionReady=this.t+1
  this.event('use','Health restored',2)
 }
 get prompt(){
  const crate=cratePrompt(this)
  if(crate!==undefined)return crate
  if(this.porchSeat)return this.porchSeat.rise===null?'Stand up':''
  if(nearbyChair(this))return 'Sit and rock'
  if(this.sleeping)return 'Get up'
  if(this.houseNotice)return this.houseNotice
  if(this.lockedShop)return 'Closed · Opens at 7 AM'
  if(this.home.moved){
   if(friend(this))return !this.home.gift&&this.favor.area===this.reaches.area?'Ask for '+this.favor.item:'Say hello'
   const action=gardenAction(this)
   if(action)return action
   if(this.canRestAtHome)return 'Rest'
  }
  if(this.byBed)return 'Lie down'
  if(this.reaches.active)return this.reaches.prompt(this.pos,this.t)
  if(distance(this.pos,this.reaches.trailhead)<2.6)return this.reaches.trailHint
  if(distance(this.pos,gate)<2.5)return this.passage?'':'Three sunstones needed'
  if(this.atStairs){
   if(this.room===4&&!this.upstairs&&!this.roomKey)return 'Check in with '+this.neighbors[4].name
   return this.upstairs?'Go downstairs':'Go upstairs'
  }
  if(atStatue(this))return 'Move obelisk'
  const chest=this.nearbyChest()
  if(chest>=0)return this.opened[chest]?'':'Open chest'
  if(this.neighbor)return 'Talk to '+this.neighbor.name
  return ''
 }
 interact(){
  if(this.journal)return
  if(handleCrate(this))return
  if(this.porchSeat)return standUp(this)
  const seat=nearbyChair(this)
  if(seat)return sitDown(this,seat)
  if(this.houseNotice)return this.event('info',this.houseNotice,8)
  if(this.lockedShop)return this.event('info','Closed until 7 AM · Amberlight Lodge is always open',8)
  if(this.home.moved){
   const f=friend(this)
   if(f){
    f.greeting=this.t
    if(this.home.gift||this.reaches.area!==this.favor.area)return this.event('info','A happy little hop for Toto!',8)
    this.home.gift=true
    return this.event('loot',this.favor.item+' · Bring it to '+this.favor.name,8)
   }
   if(gardenAction(this)){
    const h=this.home
    if(!h.planted)h.planted=-1
    else if(h.planted===-1)h.planted=this.t+35
    else if(this.t<h.planted)return this.event('info','Blooms in '+Math.ceil(h.planted-this.t)+' seconds',8)
    else{
     h.planted=0
     this.coins+=2
     return this.event('loot','Moonflowers sold · 2 coins',8)
    }
    return this.event('loot',h.planted===-1?'Seeds planted':'Moonflowers watered',8)
   }
   if(this.canRestAtHome){
    return this.event('info','A quiet moment with Toto',8)
   }
  }
  if(this.sleeping){
   this.sleeping=false
   return
  }
  if(this.byBed){
   this.sleeping=true
   this.sleepCredit=0
   this.settleToto()
   return
  }
  if(this.reaches.active)return this.reaches.interact(this)
  if(this.atStairs)return this.changeFloor()
  if(this.neighbor)return this.event('talk',this.neighbor)
  if(distance(this.pos,this.reaches.trailhead)<2.6)return
  if(distance(this.pos,gate)<2.5)return this.enterGate()
  if(atStatue(this)){
   this.statueAt=this.t
   return this.event('statue')
  }
  const j=this.nearbyChest()
  if(j>=0){
   this.opened[j]=true
   if(this.lid[j]===1)this.collectStone(j)
  }
 }
 collectStone(j){
  if(this.collected[j])return
  this.collected[j]=true
  this.collectedAt[j]=this.t
  this.count++
  this.treat=this.t+1.4
  if(this.count===3)this.unsealAt=this.t+pickupDuration
  this.event('loot','Sunstone +1',8)
 }
 ringBell(){
  if(this.done)return
  this.done=true
  this.fire=this.warning=false
  this.ring=this.t
  this.treat=this.t+2
  this.event('bell',guardians[0]+' defeated • Firefly Marsh is open',8)
 }
 leap(power=7.1){
  if(this.crateGrip||this.porchSeat||this.journal||this.room>=0||this.laneRoom>=0||this.jump>0||this.up>0)return false
  this.up=power
  return true
 }
 pressSword(){
  this.swordHeld=this.use()
 }
 use(spinning=false){
  if(this.crateGrip||this.reaches.won||this.sleeping||this.porchSeat||this.journal||this.room>=0||this.laneRoom>=0||this.t<this.swordReady)return false
  const remaining=clamp(1-(this.t-this.swordReady)/.39,0,1)
  this.drawStart=this.swing<0?this.t:this.t-.235*remaining
  this.swing=this.t
  this.spin=spinning?{at:this.t,angle:0,weight:0,hit:new Set()}:null
  this.swordReady=this.t+(spinning?spinTime:swingTime)
  if(this.t>=this.protectionReady){
   this.shield=this.t+3
   this.protectionReady=this.t+protectionCooldown
  }
  if(!spinning&&(!this.reaches.active||this.reaches.defended))this.cast()
  return true
 }
 // Sweep the blade once per revolution. Releasing finishes the current
 // turn. The camera and movement axes stay independent of the animation.
 spinAttack(){
  const spin=this.spin,r=this.reaches
  const age=this.t-spin.at
  if(age>=spinTime||this.sleeping||this.room>=0||this.laneRoom>=0){
   this.spin=null
   return
  }
  spin.weight=MathUtils.smoothstep(age,0,.11)*(1-MathUtils.smoothstep(age,spinTime-.11,spinTime))
  spin.angle=2*PI*MathUtils.smoothstep(age,.06,spinTime-.06)
  if(spin.weight<.85)return
  const yaw=this.face+spin.angle
  for(const f of r.foes){
   if(!f.hp||spin.hit.has(f))continue
   const dx=f.pos.x-this.pos.x,dz=f.pos.z-this.pos.z,d=hypot(dx,dz)
   if(d>spinReach||-dx*sin(yaw)-dz*cos(yaw)<.86*d||!r.visibleFrom(this.pos,f))continue
   spin.hit.add(f)
   r.hit(this,f)
  }
 }
 bomb(){
  const r=this.reaches
  if(this.crateGrip||this.reaches.won||this.sleeping||this.porchSeat||this.journal||this.room>=0||this.laneRoom>=0||this.t<this.bombReady)return false
  const targets=r.foes.filter(f=>f.hp&&distance(this.pos,f.pos)<=bombRadius&&r.visibleFrom(this.pos,f))
  const cracked=blastRock(this,r.challenge,this.pos.x-shrine,this.pos.z,bombRadius)
  if(!targets.length&&!cracked){
   this.event('info',r.defended?'Move within '+bombRadius+' m of a visible enemy':'No enemies nearby',1)
   return false
  }
  this.bombReady=this.t+8
  this.burst={at:this.t,pos:this.pos.clone()}
  for(const foe of targets)r.hit(this,foe)
  this.event('burst')
  return true
 }

 // Camera sweeps stop at the threshold even while the front door is open.
 solid(x,z,r=.31,camera=false,feet=-Infinity,ignoreBox){
  const region=this.reaches
  if(!region.temple&&!region.road&&z<boundary.north+.86+r){
   const center=region.active?entrance:gate
   // The temple columns and the gate piers stand proud of the curtain wall.
   const templeGap=abs(x-center.x)
   const trailGap=region.trailhead?abs(x-region.trailhead.x):Infinity
   if(z<boundary.north+boundary.depth+r||templeGap<=sanctuarySize.width/2+.1+r||trailGap<=2.55+r){
    if(camera||z<boundary.north-.15)return true
    const temple=this.passage&&templeGap<=boundary.opening-r
    const trail=region.trailOpen&&trailGap<=boundary.opening-r
    if(!temple&&!trail)return true
   }
  }
  if(region.active)return region.blocked(x,z,r)
  if(this.upstairs){
   const i=this.room,h=homes[i],[s,f]=stairCorners[i]
   const a=s*h.u(x,z),b=-f*h.v(x,z)
   return abs(a)>3.24-r||abs(b)>2.77-r||
    a>1.05-r&&b< -1.69+r||a>1.68-r&&b> -1.48-r&&b<(i===4?2.59:2.09)+r||
    a< -1.38+r&&abs(b-.35)<(i===4?1.4:.91)+r||a< -1.78+r&&b< -1.9+r
  }
  if(abs(x)>boundary.side-boundary.depth-r||z>boundary.south-boundary.depth-r)return true
  if(treasureBlocked(x,z,r,feet,this.crates,ignoreBox,!ignoreBox&&statueSlide(this)===1))return true
  if(onRoof(x,z,feet,r))return false
  // The four clock hands and surrounding trim project beyond the stone base.
  if(atTower(x,z,r+(camera?.78:0)))return true
  if(laneBlocked(this,x,z,r,camera))return true
  // Both movement and camera sweeps probe this list many times a frame.
  for(let index=0;index<this.obstacles.length;index++){
   const prop=this.obstacles[index]
   if(prop[3]&&this.cottageStarted)continue
   if(this.closed&&index>=props.length&&index!==props.length+4)continue
   if((x-prop[0])**2+(z-prop[1])**2<(prop[2]+r-.29)**2)return true
  }
  for(let i=0;i<homes.length;i++){
   const h=homes[i],a=h.u(x,z),b=h.v(x,z),u=abs(a)
   if(u>3.84+r||abs(b)>3.24+r)continue
   if(u>=3.48-r||b<=-2.89+r)return true
   // A visitor crossing the sill at closing time can still walk out.
   const entering=this.closed&&i!==4&&this.room!==i&&b<=h.v(this.pos.x,this.pos.z)
   if(b>2.86-r&&(u>.85-r||this.open[i]<.87||camera||entering))return true
   // Shop fixtures flank the central aisle. Front stairs shorten the display.
   const [side,end]=stairCorners[i]
   if(side*a>1-r&&end*b>1.726-r)return true
   if(i===4&&(a< -1.03+r&&b< -1.18+r||hypot(a+1.86,b-1.12)<.26+r))return true
   if(i===5&&a>-.61-r&&a<1.45+r&&b< -1.53+r)return true
   if(i===1){
    if(abs(x-cabinet.x)<cabinet.halfDepth+r&&abs(z-cabinet.z)<cabinet.halfWidth+r)return true
   }else if(a*side< -1.04+r&&b< -2.29+r)return true
   if(a< -2.01+r&&b> -1-r&&b<1.6+r)return true
   if(i===0){
    if(a>.91-r&&b>-.61-r&&b<2.42+r)return true
   }else if(a>1.54-r&&b>(end===1?-1.14:-.72)-r&&b<(end===1?1.57:2.08)+r)return true
   if(this.open[i]>.87&&abs(a+.89)<r+.09&&b>1.22-r&&b<3.06)return true
  }
  return false
 }
 // Subdivide long moves so a fast sprint cannot cross a wall in one frame.
 step(p,dx,dz,r){
  // Keep a conversational gap without enlarging obstacles for Toto or
  // trapping the player when a worker arrives through the doorway.
  const shop=p===this.pos&&!this.upstairs?this.room:-1
  const keeper=shop>=0&&(!this.closed||shop===4)?this.neighbors.find(person=>person.room===shop):null
  const combat=p===this.pos&&this.reaches.active
  const feet=p===this.pos?p.y:-Infinity
  const coins=p===this.pet&&!this.upstairs?this.pickups:null
  const free=(x,z)=>!this.solid(x,z,r,false,feet)&&(!coins||!crossesCoin(coins,p,x,z))&&
   (!combat||!this.reaches.occupied(p,x,z))&&(!keeper||
   hypot(x-keeper.x,z-keeper.z)>=Math.min(shopDistance,distance(p,keeper)))
  const n=1+Math.floor(hypot(dx,dz)/.075)
  dx/=n
  dz/=n
  for(let i=0;i<n;i++){
   if(free(p.x+dx,p.z+dz)){
    p.x+=dx
    p.z+=dz
   }else{
    if(free(p.x+dx,p.z))p.x+=dx
    if(free(p.x,p.z+dz))p.z+=dz
   }
  }
 }
 get roaming(){return !!this.scent}
 investigate(canRoam){
  if(!canRoam){
   this.scent=null
   this.roamAfter=this.t+1.85
   return
  }
  if(this.t<this.roamAfter)return
  if(this.scent){
   const {started,arrived}=this.scent
   if(arrived?this.t-arrived<1.7+.27*(this.visits%3):this.t-started<4)return
   this.scent=null
   // Check back at her side between little expeditions.
   if(this.visits%3===0){
    this.roamAfter=this.t+2.8
    return
   }
  }
  this.scent=chooseScent(this,chests,ground)
  if(!this.scent)this.roamAfter=this.t+1.2
  this.visits++
 }
 follow(dt,inside,oldX,oldZ){
  if(this.petResting&&!this.moving)return
  this.petResting=false
  const {pet,pos,yaw}=this
  const dogRoom=room(pet.x,pet.z)
  const lot=this.laneRoom,index=laneRoom(pet.x,pet.z)
  const dogLot=index===1&&!this.home.moved?-1:index
  const climbing=this.supportAt(pos.x,pos.z)
  // Wait on the same patch of paving between lifts. An intentional wait
  // can exceed the normal recall distance, especially on the roof.
  const byWeaver=pos.x>=yard.left-1.6&&pos.x<laneX&&pos.z>=yard.north-2&&pos.z<=yard.south+2
  if((this.crateGrip||climbing)&&byWeaver){
   this.watchSpot??={x:laneX+.6,z:pet.z<(yard.north+yard.south)/2?-10.65:-1.45}
  }else if(this.watchSpot&&(this.reaches.active||!byWeaver)){
   this.watchSpot=null
   this.recallAfter=this.t+1
  }
  const stairs=inCourt(pos.x,pos.z,2.2)
  this.investigate(!stairs&&!this.crateGrip&&!this.watchSpot&&!this.reaches.active&&lot<0&&dogLot<0&&inside<0&&dogRoom<0&&!this.moving&&!this.jump&&!this.warning&&!this.fire&&
   this.t>=this.treat&&this.t>=this.shield&&this.t-this.pulse>1.35)
  const {scent}=this
  let x,z
  if(scent){
   x=scent.x
   z=scent.z
  }else if(stairs){
   // Follow down the stairs, keeping away from the chest and its lid.
   x=Math.min(chests[vault].x-1.6,pos.x-.96)
   z=court.z+(pos.z>court.z?-.94:.94)
  }else if(this.watchSpot){
   x=this.watchSpot.x
   z=this.watchSpot.z
  }else if(this.crateGrip){
   // Outside the yard follow on the free side, behind the traveler.
   const {nx,nz}=this.crateGrip
   x=pos.x+1.72*nx
   z=pos.z+1.72*nz
  }else if(lot!==dogLot){
   const id=lot>=0?lot:dogLot
   ;[x,z]=lotPoint(id,0,lotDepth(id)+(lot>=0?-.6:.77))
  }else if(lot>=0){
   x=pos.x-Math.sign(pos.x)*.43
   z=pos.z+.68
  }else if(dogRoom!==inside){
   // Route Toto through the doorway before resuming the shoulder offset.
   const h=inside>=0?inside:dogRoom
   ;[x,z]=world(h,0,inside>=0?2.42:3.55)
  }else if(this.upstairs&&this.atStairs){
   const [s,f]=stairCorners[inside]
   ;[x,z]=world(inside,-s*.53,f*.89)
  }else if(inside>=0){
   x=pos.x+homes[inside].followX
   z=pos.z+homes[inside].followZ
  }else{
   // Come directly back from a distant flower before sliding into place.
   // This also prevents the shoulder offset from pinning him on a corner.
   const side=1-MathUtils.smoothstep(distance(pet,pos),2.06,2.86)
   x=pos.x+side*(1.65*cos(yaw)+1.1*sin(yaw))
   z=pos.z+side*(-1.1*cos(yaw)+1.65*sin(yaw))
   for(let i=0;i<homes.length;i++){
    const h=homes[i],v=h.v(pet.x,pet.z)
    if(v>=3&&v<3.7&&abs(h.u(pet.x,pet.z))<.91&&h.v(pos.x,pos.z)>3.65){
     [x,z]=world(i,0,4.21)
    }
   }
  }
  if(!this.reaches.active&&nearChest(x,z)){
   // If the shoulder position would put him in the chest, wait beside
   // the traveler on the side he's already approaching from.
   const u=pos.x-chestSpace.x,v=pos.z-chestSpace.z
   const side=(v*(pet.x-pos.x)-u*(pet.z-pos.z)<0?-1:1)*1.88/Math.max(.01,hypot(u,v))
   x=pos.x+v*side
   z=pos.z-u*side
  }
  const fromX=pet.x,fromZ=pet.z
  let dx=x-fromX,dz=z-fromZ
  const gap=hypot(dx,dz)
  // If a trunk or lamp cuts across the recall route, take the nearest
  // tangent. A straight pursuit can otherwise wedge him against the trunk.
  if(!scent&&dogRoom<0&&inside<0)for(const [a,b,size,onLot] of this.petObstacles){
   if(onLot&&this.cottageStarted)continue
   const u=fromX-a,v=fromZ-b,d=hypot(u,v),r=size-.08
   if(d>r+.6||u*dx+v*dz>=0||hypot(x-a,z-b)<r)continue
   const cross=u*dz-v*dx
   if(Math.abs(cross)>r*gap)continue
   const turn=Math.min(1,(r+.03)/d)*(cross<0?-1:1)
   const inward=Math.sqrt(1-turn*turn)
   dx=gap*(-u*inward-v*turn)/d
   dz=gap*(-v*inward+u*turn)/d
   break
  }
  // Aim along the nearest tangent before touching a coin. If the
  // shoulder position is occupied, wait on the near side until it clears.
  if(!this.upstairs)for(const coin of this.pickups){
   if(coin.taken)continue
   const u=fromX-coin.x,v=fromZ-coin.z,d=hypot(u,v)
   if(d>coinSpace+1.18||d<.001||u*dx+v*dz>=0)continue
   const cross=u*dz-v*dx
   if(abs(cross)>coinSpace*gap)continue
   if(hypot(x-coin.x,z-coin.z)<coinSpace){
    dx=u*(coinSpace+.04-d)/d
    dz=v*(coinSpace+.04-d)/d
   }else{
    const turn=Math.min(1,(coinSpace+.035)/d)*(cross<0?-1:1)
    const inward=Math.sqrt(1-turn*turn)
    dx=gap*(-u*inward-v*turn)/d
    dz=gap*(-v*inward+u*turn)/d
   }
   break
  }
  const pace=scent?2.3*MathUtils.smoothstep(this.t-scent.started,0,.21):13
  const k=Math.min(1-Math.exp(-7*dt),dt*pace/Math.max(gap,.001))
  this.step(pet,dx*k,dz*k,.21)
  const stepX=pet.x-fromX,stepZ=pet.z-fromZ
  const speed=dt>0?hypot(stepX,stepZ)/dt:0
  this.petPace=MathUtils.damp(this.petPace,speed,15,dt)
  this.petStride+=dt*Math.min(5.65*this.petPace,9.35+1.58*this.petPace,22)
  this.petRunning=this.petPace>.48
  this.petYaw=speed>.12?Math.atan2(-stepX,-stepZ):scent?scent.yaw:PI-yaw-.21
  if(scent&&gap<.055&&!scent.arrived){
   this.sniffHeight=scent.height
   scent.arrived=this.t
  }
  this.tracking=MathUtils.damp(this.tracking,scent?1:0,scent?8:17,dt)
  this.sniff=MathUtils.damp(this.sniff,scent?.arrived?1:0,scent?10:17,dt)
  if(this.tracking<.001)this.tracking=0
  if(this.sniff<.001)this.sniff=0
  if(this.watchSpot||stairs){
   if(!this.petRunning)this.petYaw=Math.atan2(pet.x-pos.x,pet.z-pos.z)
  }else if(this.t>=this.recallAfter&&distance(pos,pet)>4.6&&!this.supportAt(oldX,oldZ))pet.set(oldX,0,oldZ)
  // A long-distance recall can land on the traveler's last footstep.
  if(!this.reaches.active&&nearChest(pet.x,pet.z)){
   const a=Math.atan2(pet.x-chestSpace.x,pet.z-chestSpace.z)
   pet.x=chestSpace.x+chestSpace.r*sin(a)
   pet.z=chestSpace.z+chestSpace.r*cos(a)
  }
  pet.y=this.groundAt(pet.x,pet.z)
 }
 get pulseSpeed(){return this.reaches.active?2:1}
 get recharge(){return Math.max(0,this.pulse+pulseTravel/this.pulseSpeed-this.t)}
 aimPulse(){
  // Follow the raised hand during the pickup, then let the stream fly
  // independently if she turns or runs on.
  const c=cos(this.face),s=sin(this.face)
  this.pulseOrigin.set(this.pos.x+1.13*c-.55*s,this.pos.y+2.28,this.pos.z-1.13*s-.55*c)
 }
 cast(){
  if(this.crateGrip||this.sleeping||this.porchSeat||this.journal||this.room>=0||this.laneRoom>=0||this.recharge)return false
  if(this.reaches.active){
   if(!this.reaches.aim(this))return false
  }else if(this.done||this.dragonPaused)return false
  this.pulse=this.t
  this.pulsePending=true
  this.aimPulse()
  if(!this.reaches.active)positionAt(this.t+pulseTravel,this.pulseTarget)
  this.event('pulse','Frost Pulse',0)
  return true
 }
 dragon(inside){
  const {t,pos,target}=this
  if(this.pulsePending&&t<=this.pulse+pulseWindup)this.aimPulse()
  if(this.pulsePending&&t>=this.pulse+pulseTravel){
   this.pulsePending=false
   if(!this.done){
    this.deflected=t
    if(t>=this.attackAt-warningLead-1&&t<this.attackAt+breathLength){
     this.attackAt+=circuit
     this.hurt=false
     this.event('repel','Dragon driven back',0)
    }
   }
  }
  if(t>=this.attackAt+breathLength){
   this.attackAt+=circuit
   this.hurt=false
  }
  const sheltered=inside>=0||this.laneRoom>=0||!!this.porchSeat
  this.inCover=false
  // Lock the impact point at the roar. Skip a blocked pass rather than
  // reacquiring the traveler without warning when they step out of cover.
  if(t<this.attackAt-warningLead){
   if(!sheltered&&(this.moving||this.count))target.set(pos.x,pos.y-this.jump+.17,pos.z)
  }else if(!this.done){
   this.inCover=sheltered||blockedBreath(this,t,pos,.5)
   const acquiring=!this.warning&&!this.fire
   const launch=Math.max(t,this.attackAt)
   if((acquiring&&this.inCover)||blockedBreath(this,launch,target)){
    this.attackAt+=circuit
    this.hurt=false
   }
  }
  this.warning=!this.done&&t>=this.attackAt-warningLead&&t<this.attackAt
  if(this.warning&&!this.inCover&&this.alertedAt<this.attackAt-warningLead)this.alertedAt=t
  this.fire=!this.done&&t>=this.attackAt
  // A nearby traveler can still duck around a corner after the roar.
  if(this.fire&&!this.hurt&&!this.inCover&&this.jump<1.16&&this.shield<=t&&distance(pos,target)<2.15&&
   abs(pos.y-this.jump-target.y)<1.4){
   this.hurt=true
   this.hit=t
   this.hp-=30
   this.event('damage')
   if(this.hp<=0){
    this.resetPosition()
    this.hp=100
    this.event('rescue','Toto brought you back to Sunvale')
   }
  }
 }
 shopTrip(index,shop,route,dt){
  const worker=this.neighbors[index],pos=this.pos
  const [x,z]=homes[shop].door
  // Finish stocking before starting a new crop. Leave the branches bare
  // until the player has left the orchard and the grocery.
  const phase=worker.time%orchardCycle
  const restock=orchardCycle-harvestCycle+45
  if(shop===5&&phase<restock&&phase+dt>=restock&&
    (this.room===5||fruitTrees.some(([a,b])=>hypot(pos.x-a,pos.z-b)<17))){
   worker.idle=(worker.idle??0)+dt
   worker.walk=0
   return
  }
  const clock=worker.time%gardenCycle
  const fern=shop===1
  let next=worker.time+dt
  if(fern&&clock<51&&clock+dt>=51){
   worker.slot=Math.min(worker.stock,shelfSize-1)
   if(worker.soldBatch===Math.floor(worker.time/gardenCycle))next+=7
  }
  // Leave after the last flower bed or after picking the can back up.
  const pack=fern&&(worker.packing!==undefined||this.lastRound&&
   (clock<24&&clock+dt>=24||clock+dt>=gardenCycle))
  const step=pack?bringCanInside((worker.packing??0)+dt):route(next,worker.slot)
  const blocked=!this.upstairs&&distance(pos,step)<(this.room===shop?shopDistance:1.12)&&distance(pos,step)<distance(pos,worker)
  if(blocked){
   if(!pack&&abs(worker.x-x)<1.42&&abs(worker.z-z)<.01)Object.assign(worker,route(worker.time-dt))
   else worker.walk=0
  }else{
   if(fern&&!pack&&clock<shelfTime&&step.time%gardenCycle>=shelfTime&&
    worker.soldBatch!==Math.floor(worker.time/gardenCycle))worker.stock=Math.min(shelfSize,worker.stock+1)
   // The reverse face starts with a small selection of completed potions.
   if(fern&&!pack&&clock<58&&step.time%gardenCycle>=58&&worker.stock===shelfSize){
    worker.side=1-worker.side
    worker.stock=3
   }
   worker.idle=0
   Object.assign(worker,step)
  }
  const obstacle=this.obstacles[props.length+index]
  obstacle[0]=worker.x
  obstacle[1]=worker.z
 }
 tick(dt){
  if(this.journal)return
  this.t+=dt
  if(this.t>=this.unsealAt){
   this.unsealAt=Infinity
   this.event('unseal','Temple of Dawn unsealed')
  }
  if(this.burst&&this.t-this.burst.at>1)this.burst=null
  const {pos,pet,keys}=this
  if(this.home.readyAt&&this.clock>=this.home.readyAt)this.finishCottage()
  if(!this.reaches.active&&this.reaches.won&&!this.home.moved&&!this.home.readyAt){
   this.startCottage()
   this.reaches.trails.forEach(trail=>trail.fill(1))
   this.event('homecoming','Your cottage will be ready at 7 AM tomorrow · Local time')
   return
  }
  if(!this.reaches.active&&!this.closed){
   laneTime(this)
   const pip=this.neighbors[0]
   const next=delivery(this.t-pip.delay)
   if(!this.upstairs&&distance(pos,next)<shopDistance&&distance(pos,next)<distance(pos,pip)){
    pip.delay+=dt
   }else{
    Object.assign(pip,next)
    this.obstacles[props.length][0]=pip.x
    this.obstacles[props.length][1]=pip.z
   }
   this.shopTrip(2,1,tendGarden,dt)
   this.shopTrip(5,5,harvest,dt)
  }
  const oldLot=this.laneRoom
  for(let i=0;i<lane.length;i++){
   const [x,z]=laneDoors[i]
   const gap=hypot(pos.x-x,pos.z-z)
   const near=oldLot===i||!laneLocked(this,i)&&gap<2.76||
    this.laneDoors[i]>.87&&(gap<.65||laneRoom(pet.x,pet.z)===i)
   if(near&&!this.laneDoors[i]&&dt)this.event('door',lane[i][3],i)
   this.laneDoors[i]=clamp(this.laneDoors[i]+dt*(near?4.8:-2.5),0,1)
  }
  const before=this.room
  for(let i=0;i<homes.length;i++){
   const [x,z]=homes[i].door
   const worker=i===5?this.neighbors[5]:i===1?this.neighbors[2]:null
   const deliveryNear=worker&&!this.reaches.active&&abs(worker.x-x)<1.95&&abs(worker.z-z)<.7
   const leaving=this.open[i]>.87&&(hypot(pos.x-x,pos.z-z)<.65||room(pet.x,pet.z)===i)
   const approaching=deliveryNear||hypot(pos.x-x,pos.z-z)<2.76||hypot(pet.x-x,pet.z-z)<1.46
   const near=!this.upstairs&&(before===i||leaving||(!this.closed||i===4)&&approaching)
   if(near&&(!deliveryNear||distance(pos,worker)<6)&&this.open[i]===0&&dt>0)this.event('door',homes[i].name,i)
   this.open[i]=clamp(this.open[i]+dt*(near?4.8:-2.5),0,1)
  }
  for(let i=0;i<chests.length;i++){
   if(!this.opened[i]||this.collected[i])continue
   this.lid[i]=Math.min(1,this.lid[i]+dt*3.4)
   if(this.lid[i]===1)this.collectStone(i)
  }
  const key=k=>Number(keys.has(k))
  const arrows=key('arrowright')-key('arrowleft')
  const turn=this.crateGrip?0:arrows
  // Finish a sustained village turn square to the street. Short taps stay free.
  if(turn){
   if(!this.porchSeat)this.turnTime+=dt
   this.lookAround(turn*dt*(this.porchSeat?1.38:2.1))
  }else if(this.turnTime){
   const aligned=Math.round(this.yaw/(PI/2))*(PI/2)
   if((!this.reaches.active||this.reaches.road)&&before<0&&this.turnTime>.22&&abs(aligned-this.yaw)<PI/18)this.yaw=aligned
   this.turnTime=0
  }
  const f=key('w')+key('arrowup')-key('s')-key('arrowdown')+this.touchF
  const r=key('d')-key('a')+this.touchR+(this.crateGrip?arrows:0)
  const magnitude=hypot(f,r)
  if(this.porchSeat){
   if(magnitude>.01)standUp(this)
   if(this.porchSeat.rise===null||restTime(this)>0){
    if(!this.dragonPaused)this.dragon(before)
    return
   }
   this.porchSeat=null
   this.lastStep=this.t
   this.roamAfter=this.t+2
  }
  if(turn&&magnitude<=.01&&this.reaches.active)this.face=-this.yaw
  if(magnitude>.01)this.sleeping=false
  if(this.sleeping&&!this.reaches.won){
   this.sleepCredit+=dt*5
   const heal=Math.floor(this.sleepCredit+1e-9)
   this.hp=Math.min(100,this.hp+heal)
   this.sleepCredit-=heal
  }
  const sprint=!this.crateGrip&&before<0&&oldLot<0&&magnitude>.01&&(keys.has('shift')||this.runMode)
  const oldX=pos.x,oldZ=pos.z
  if(this.crateGrip)moveDelivery(this,dt,f,r)
  else if(magnitude>.01){
   this.face=-this.yaw-Math.atan2(r,f)
   const speed=before>=0||oldLot>=0?2.8:sprint?8:4.9
   const step=dt*speed/magnitude
   const c=cos(this.yaw),s=sin(this.yaw)
   const dx=(r*c+f*s)*step
   let dz=(r*s-f*c)*step
   // Gently centre a straight arrow-key approach within the paved lane.
   if(!this.reaches.active&&before<0&&abs(dz)<.001&&key('arrowup')&&!r){
    for(const [x,z] of shopDoors){
     if((x-pos.x)*dx>0&&abs(x-pos.x)<4&&abs(z-pos.z)<1.35){
      dz=clamp(z-pos.z,-step*.46,step*.46)
      break
     }
    }
   }
   this.step(pos,dx,dz,travelerRadius)
  }
  if(!this.reaches.temple&&!this.reaches.road&&pos.z<=boundary.north+.08){
   const r=this.reaches
   if(this.passage&&abs(pos.x-(r.active?entrance:gate).x)<boundary.opening)return this.enterGate()
  }
  const inside=this.room
  const lot=this.laneRoom
  if(lot!==oldLot&&lot>=0)this.event('info',lane[lot][3],7)
  if(inside!==4)this.returnedFromRoom=false
  if(inside!==before&&inside>=0)this.event('info',homes[inside].name,7)
  const traveled=hypot(pos.x-oldX,pos.z-oldZ)
  this.moving=traveled>.00001
  const grip=this.crateGrip
  const backing=grip&&(pos.x-oldX)*grip.nx+(pos.z-oldZ)*grip.nz>0
  this.stride+=traveled*(backing?-2.25:2.25)
  if(this.moving)this.lastStep=this.t
  const speed=dt>0?traveled/dt:0
  this.pace=MathUtils.damp(this.pace,speed,16,dt)
  // Keep world height continuous while crossing a riser in midair
  // or walking off a stack. Outside the climb, follow the terrain as usual.
  const from=this.supportAt(oldX,oldZ),to=this.supportAt(pos.x,pos.z)
  const base=to?surfaceHeight(to,pos.x,pos.z):this.groundAt(pos.x,pos.z)
  if(from!==to)this.jump=Math.max(0,pos.y-base)
  const airborne=this.jump>0
  this.up-=19*dt
  this.jump=inside<0?Math.max(0,this.jump+this.up*dt):0
  if(this.jump&&!this.reaches.active){
   // Cap a leap under the swinging pendant while leaving the footpath open.
   for(const [x,z,s] of lampSites){
    if(hypot(pos.x-x-.93*s,pos.z-z)>.99)continue
    const limit=Math.max(0,height(x,z)+1.9+lampLift-ground(pos.x,pos.z)-3.18)
    if(this.jump>limit){
     this.jump=limit
     this.up=Math.min(this.up,0)
    }
   }
  }
  if(airborne&&!this.jump)this.landed=this.t
  if(!this.jump)this.up=0
  pos.y=base+this.jump
  this.follow(dt,inside,oldX,oldZ)
  const region=this.reaches
  if(inside<0)for(const coin of this.pickups){
   if(coin.taken||distance(pos,coin)>.85)continue
   coin.taken=true
   this.coins++
   this.event('loot','Coin +1',8)
  }
  if(!region.won&&!region.temple&&!region.road&&!region.found[region.area]&&distance(pos,keeps[region.area])<1.55){
   region.found[region.area]=true
   this.hp=100
   this.treat=this.t+1.4
   this.event('loot','Hidden star • Full health','star')
  }
  if(!region.temple&&!region.road&&region.trailOpen&&pos.z<boundary.north-.02&&
   abs(pos.x-region.trailhead.x)<boundary.opening)return region.crossBank(this,true)
  if(this.spin)this.spinAttack()
  if(keys.has('f')||keys.has('swordTouch')){
   if(this.t>=this.swordReady)this.swordHeld=this.use(this.swordHeld)
  }else this.swordHeld=false
  if(region.active){
   region.tick(this,dt)
   region.contact(this)
  }else if(!this.dragonPaused)this.dragon(inside)
 }
}
