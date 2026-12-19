// Sunvale simulation in metres. The renderer reads this state but owns all meshes.
import {Vector3,MathUtils} from 'three'
import {totoBed,clockSite,lampLift,stairCorners,sites,height,floor,world,chestHomes,grove} from './web/gameplay/sites.js'
import {positionAt,circuit,warningLead,breathLength,pulseTravel,pulseWindup,swingTime,protectionCooldown} from './web/gameplay/patrol.js'
import {Reaches,origin,gate,shrine,summit,boundary,entrance,innerGate,keeps,guardians} from './web/gameplay/reaches.js'
import {neighbors,tendGarden,cabinet,shelfTrip,gardenCycle,potionReady,shelfTime,shelfSize,delivery,bakeCycle,harvest,harvestCycle,orchardCycle,fruitTrees} from './web/gameplay/neighbors.js'
import {chooseScent} from './web/gameplay/forage.js'

const {sin,cos,hypot,abs,PI}=Math
const {clamp}=MathUtils

export const potionPrice=3
export const bombRadius=5
const shopDistance=1.2
const spinTime=.8,spinReach=2.25

export {grove}
// One lantern per gap between shops. Leave room for the grocer’s fruit tree.
export const lampSites=[[-6.2,9.5,1],[6.2,8.1,-1],[-6.2,-1.5,1],[6.2,-1.5,-1]]
const props=[...fruitTrees.map(([x,z])=>[x,z,.66]),...grove.map(([x,z])=>[x,z,.68]),...lampSites.map(([x,z])=>[x,z,.84])]

const homes=sites.map(([x,z,yaw,name,,width=1],i)=>({
 name,level:floor(x,z)+.008,
 u:(a,b)=>((a-x)*cos(yaw)-(b-z)*sin(yaw))/width,
 v:(a,b)=>(a-x)*sin(yaw)+(b-z)*cos(yaw),
 door:world(i,0,3),
 followX:.59*cos(yaw)+.58*sin(yaw),followZ:.58*cos(yaw)-.59*sin(yaw)
}))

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
export const chests=chestHomes.map(i=>point(...world(i,-2.56,.245)))
export const destination=point(clockSite.x,clockSite.z+3)
const spawn=point(0,20),companion=point(1.65,18.9)
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)

// Each district has two open spots, at least nine metres from the others.
export const coinSites=[
 [[-5,19],[-3,22]],[[3,8],[5,11]],[[-5,-1],[-5,2]],
 [[5,-12],[4,-13]],[[-7,-18],[-6,-18]]
]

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
  this.obstacles=[...props,...this.neighbors.map(({x,z})=>[x,z,.66])]
  this.keys.clear()
  this.touchF=this.touchR=0
  this.t=this.stride=this.count=0
  this.swordReady=this.bombReady=this.potionReady=this.potions=0
  this.coins=6
  this.open=homes.map(()=>0)
  this.roomKey=false
  this.outfit=this.totoOutfit=0
  this.match=true
  this.lid=chests.map(()=>0)
  this.opened=chests.map(()=>false)
  this.collected=chests.map(()=>false)
  this.collectedAt=chests.map(()=>-Infinity)
  this.hp=this.energy=100
  this.shield=this.protectionReady=this.treat=0
  this.drawStart=this.swing=-10
  this.done=this.journal=this.tired=false
  this.ring=-10
  this.hit=-1
  this.attackAt=this.dragonPaused?Infinity:circuit
  this.pulse=this.deflected=this.alertedAt=-10
  this.pulsePending=false
  this.pulseOrigin.set(0,0,0)
  this.pulseTarget.set(0,0,0)
  this.hurt=this.warning=false
  this.fire=false
  this.target.set(3.36,ground(3.36,10.66)+.24,10.66)
  this.resetPosition()
  this.pickups=coinSites.map(pair=>point(...pair[Math.floor(Math.random()*pair.length)]))
 }
 resetPosition(){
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

 groundAt(x,z){
  if(this.reaches.area===3&&!this.reaches.temple)return summit(z)
  const y=ground(x,z)
  if(!this.upstairs||this.room!==4)return y
  const h=homes[4]
  const edge=Math.max(abs(h.u(x,z)-totoBed.u)/.58,abs(h.v(x,z)-totoBed.v)/.79)
  return y+totoBed.height*(1-MathUtils.smoothstep(edge,.68,1.08))
 }
 get room(){return room(this.pos.x,this.pos.z)}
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
  if(this.upstairs||this.atStairs)return -1
  const j=chestHomes.indexOf(this.room)
  return j>=0&&!this.collected[j]&&distance(this.pos,chests[j])<1.78?j:-1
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
  this.energy=100
  this.event('threshold')
 }
 settleToto(){
  const [a,b]=world(4,totoBed.u,totoBed.v)
  this.pet.set(a,this.groundAt(a,b),b)
  this.petYaw=Math.atan2(a-this.pos.x,b-this.pos.z)
  this.petResting=true
  this.petRunning=this.moving=this.tired=false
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
  if(this.reaches.active||this.upstairs||this.atStairs||this.near)return null
  const room=this.room
  if(room===0&&(this.t-this.neighbors[0].delay)%bakeCycle>=41)return null
  return this.neighbors.find(person=>(person.room??-1)===room&&distance(this.pos,person)<2.55)??null
 }
 buyPotion(seller){
  if(seller!==this.neighbors[2]||this.neighbor!==seller)return false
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
  if(this.sleeping||this.journal||this.t<this.potionReady)return
  if(!this.potions)return this.event('info','Visit Wildmint Apothecary',2)
  if(this.hp===100)return this.event('info','Full health',2)
  this.hp=Math.min(100,this.hp+45)
  this.potions--
  this.potionReady=this.t+1
  this.event('use','Health restored',2)
 }
 get prompt(){
  if(this.sleeping)return 'Get up'
  if(this.byBed)return 'Lie down'
  if(this.reaches.active)return this.reaches.prompt(this.pos)
  if(distance(this.pos,this.reaches.trailhead)<2.6)return this.reaches.trailHint
  if(distance(this.pos,gate)<2.5)return this.passage?'':'Three sunstones needed'
  if(this.atStairs){
   if(this.room===4&&!this.upstairs&&!this.roomKey)return 'Check in with Nell'
   return this.upstairs?'Go downstairs':'Go upstairs'
  }
  const chest=this.nearbyChest()
  if(chest>=0)return !this.opened[chest]?'Open chest':this.lid[chest]===1?'Take sunstone':''
  if(this.neighbor)return 'Talk to '+this.neighbor.name
  return ''
 }
 interact(){
  if(this.journal)return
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
  const j=this.nearbyChest()
  if(j>=0){
   if(!this.opened[j]){
    this.opened[j]=true
    return
   }
   if(this.lid[j]<1)return
   this.collected[j]=true
   this.collectedAt[j]=this.t
   this.count++
   this.treat=this.t+1.4
   this.event('loot','Sunstone +1',8)
  }
 }
 ringBell(){
  if(this.done)return
  this.done=true
  this.fire=this.warning=false
  this.ring=this.t
  this.treat=this.t+2
  this.hp=100
  this.event('bell',guardians[0]+' defeated • Firefly Marsh is open',8)
 }
 leap(power=7.1){
  if(this.journal||this.room>=0||this.jump>0||this.up>0||this.energy<14)return false
  this.up=power
  this.energy-=14
  return true
 }
 pressSword(){
  this.swordHeld=this.use()
 }
 use(spinning=false){
  if(this.sleeping||this.journal||this.room>=0||this.t<this.swordReady)return false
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
  if(age>=spinTime||this.sleeping||this.room>=0){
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
  if(this.sleeping||this.journal||this.room>=0||this.t<this.bombReady)return false
  const targets=r.foes.filter(f=>f.hp&&distance(this.pos,f.pos)<=bombRadius&&r.visibleFrom(this.pos,f))
  if(!targets.length){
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
 solid(x,z,r=.31,camera=false){
  const region=this.reaches
  if(!region.temple&&!region.road&&z<boundary.north+boundary.depth+r){
   const center=region.active?entrance:gate
   if(camera||z<boundary.north-.15)return true
   const temple=this.passage&&abs(x-center.x)<=boundary.opening-r
   const trail=region.trailOpen&&abs(x-region.trailhead.x)<=boundary.opening-r
   if(!temple&&!trail)return true
  }
  if(region.chamber===0||region.chamber===1){
   if(z<innerGate.z+.5+r&&(abs(x-shrine)>boundary.opening-r||!region.onward))return true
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
  if(abs(x-clockSite.x)<2.26+r&&abs(z-clockSite.z)<2.24+r)return true
  for(const [a,b,size] of this.obstacles)if((x-a)**2+(z-b)**2<(size+r-.29)**2)return true
  for(let i=0;i<homes.length;i++){
   const h=homes[i],a=h.u(x,z),b=h.v(x,z),u=abs(a)
   if(u>3.84+r||abs(b)>3.24+r)continue
   if(u>=3.48-r||b<=-2.89+r)return true
   if(b>2.86-r&&(u>.85-r||this.open[i]<.87||camera))return true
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
  const keeper=shop>=0?this.neighbors.find(person=>person.room===shop):null
  const combat=p===this.pos&&this.reaches.active
  const free=(x,z)=>!this.solid(x,z,r)&&(!combat||!this.reaches.occupied(p,x,z))&&(!keeper||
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
  this.investigate(!this.reaches.active&&inside<0&&dogRoom<0&&!this.moving&&!this.jump&&!this.warning&&!this.fire&&
   this.t>=this.treat&&this.t>=this.shield&&this.t-this.pulse>1.35)
  const {scent}=this
  let x,z
  if(scent){
   x=scent.x
   z=scent.z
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
  const fromX=pet.x,fromZ=pet.z
  let dx=x-fromX,dz=z-fromZ
  const gap=hypot(dx,dz)
  // If a trunk or lamp cuts across the recall route, take the nearest
  // tangent. A straight pursuit can otherwise wedge him against the trunk.
  if(!scent&&dogRoom<0&&inside<0)for(const [a,b,size] of this.obstacles){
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
  if(distance(pos,pet)>4.6)pet.set(oldX,0,oldZ)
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
  if(this.sleeping||this.journal||this.room>=0||this.recharge)return false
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
  // Lock the target when the roar starts, giving the player time to dodge.
  if(t<this.attackAt-warningLead&&inside<0&&(this.moving||this.count)){
   target.set(pos.x,ground(pos.x,pos.z)+.24,pos.z)
  }
  this.warning=!this.done&&t>=this.attackAt-warningLead&&t<this.attackAt
  if(this.warning&&inside<0&&this.alertedAt<this.attackAt-warningLead)this.alertedAt=t
  this.fire=!this.done&&t>=this.attackAt
  if(this.fire&&!this.hurt&&inside<0&&this.jump<1.16&&this.shield<=t&&distance(pos,target)<2.15){
   this.hurt=true
   this.hit=t
   this.hp-=30
   this.event('damage')
   if(this.hp<=0){
    this.resetPosition()
    this.hp=this.energy=100
    this.event('info','Toto leads you back to the gate',2)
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
  const step=route(next,worker.slot)
  const blocked=!this.upstairs&&distance(pos,step)<(this.room===shop?shopDistance:1.12)&&distance(pos,step)<distance(pos,worker)
  if(blocked){
   if(abs(worker.x-x)<1.42&&abs(worker.z-z)<.01)Object.assign(worker,route(worker.time-dt))
   else worker.walk=0
  }else{
   if(fern&&clock<shelfTime&&step.time%gardenCycle>=shelfTime&&
    worker.soldBatch!==Math.floor(worker.time/gardenCycle))worker.stock=Math.min(shelfSize,worker.stock+1)
   // The reverse face starts with a small selection of completed potions.
   if(fern&&clock<58&&step.time%gardenCycle>=58&&worker.stock===shelfSize){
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
  if(this.burst&&this.t-this.burst.at>1)this.burst=null
  const {pos,pet,keys}=this
  if(!this.reaches.active){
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
  const before=this.room
  for(let i=0;i<homes.length;i++){
   const [x,z]=homes[i].door
   const worker=i===5?this.neighbors[5]:i===1?this.neighbors[2]:null
   const deliveryNear=worker&&!this.reaches.active&&abs(worker.x-x)<1.95&&abs(worker.z-z)<.7
   const near=deliveryNear||!this.upstairs&&(before===i||hypot(pos.x-x,pos.z-z)<2.76||hypot(pet.x-x,pet.z-z)<1.46)
   if(near&&(!deliveryNear||distance(pos,worker)<6)&&this.open[i]===0&&dt>0)this.event('door',homes[i].name,i)
   this.open[i]=clamp(this.open[i]+dt*(near?4.8:-2.5),0,1)
  }
  for(let i=0;i<chests.length;i++){
   if(this.opened[i])this.lid[i]=Math.min(1,this.lid[i]+dt*3.4)
  }
  const key=k=>Number(keys.has(k))
  const turn=key('arrowright')-key('arrowleft')
  // Finish a sustained village turn square to the street. Short taps stay free.
  if(turn){
   this.turnTime+=dt
   this.yaw+=turn*dt*2.1
  }else if(this.turnTime){
   const aligned=Math.round(this.yaw/(PI/2))*(PI/2)
   if((!this.reaches.active||this.reaches.road)&&before<0&&this.turnTime>.22&&abs(aligned-this.yaw)<PI/18)this.yaw=aligned
   this.turnTime=0
  }
  const f=key('w')+key('arrowup')-key('s')-key('arrowdown')+this.touchF
  const r=key('d')-key('a')+this.touchR
  const magnitude=hypot(f,r)
  if(turn&&magnitude<=.01&&this.reaches.active)this.face=-this.yaw
  if(magnitude>.01)this.sleeping=false
  if(this.sleeping){
   this.sleepCredit+=dt*5
   const heal=Math.floor(this.sleepCredit+1e-9)
   this.hp=Math.min(100,this.hp+heal)
   this.sleepCredit-=heal
  }
  if(this.energy<=0)this.tired=true
  if(this.energy>=23)this.tired=false
  const sprint=before<0&&magnitude>.01&&keys.has('shift')&&!this.tired
  this.energy=clamp(this.energy+dt*(sprint?-21:13),0,100)
  const oldX=pos.x,oldZ=pos.z
  if(magnitude>.01){
   this.face=-this.yaw-Math.atan2(r,f)
   const speed=before>=0?2.8:sprint?8:4.9
   const step=dt*speed/magnitude
   const c=cos(this.yaw),s=sin(this.yaw)
   const dx=(r*c+f*s)*step
   let dz=(r*s-f*c)*step
   // Gently centre a straight arrow-key approach within the paved lane.
   if(!this.reaches.active&&before<0&&abs(dz)<.001&&key('arrowup')&&!r){
    for(const h of homes){
     const [x,z]=h.door
     if((x-pos.x)*dx>0&&abs(x-pos.x)<4&&abs(z-pos.z)<1.35){
      dz=clamp(z-pos.z,-step*.46,step*.46)
      break
     }
    }
   }
   this.step(pos,dx,dz,.31)
  }
  if(this.reaches.onward&&pos.z<=innerGate.z){
   this.reaches.advance(this)
   return
  }
  if(!this.reaches.temple&&!this.reaches.road&&pos.z<=boundary.north+.08){
   const r=this.reaches
   if(this.passage&&abs(pos.x-(r.active?entrance:gate).x)<boundary.opening)return this.enterGate()
  }
  const inside=this.room
  if(inside!==4)this.returnedFromRoom=false
  if(inside!==before&&inside>=0)this.event('info',homes[inside].name,7)
  const traveled=hypot(pos.x-oldX,pos.z-oldZ)
  this.moving=traveled>.00001
  this.stride+=traveled*2.25
  if(this.moving)this.lastStep=this.t
  const speed=dt>0?traveled/dt:0
  this.pace=MathUtils.damp(this.pace,speed,16,dt)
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
  pos.y=this.groundAt(pos.x,pos.z)+this.jump
  this.follow(dt,inside,oldX,oldZ)
  const region=this.reaches
  if(!region.active&&inside<0)for(const coin of this.pickups){
   if(coin.taken||distance(pos,coin)>.85)continue
   coin.taken=true
   this.coins++
   this.event('loot','Coin +1',8)
  }
  if(!region.temple&&!region.road&&!region.found[region.area]&&distance(pos,keeps[region.area])<1.55){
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
