import {solveMixed} from './solveMixed.js'
import {puzzles,blowing,gusts} from '../web/gameplay/temples.js'
import {crates,tiles,tileHeight,awning,stepAt,turnDelivery,vault,roof,slideSeconds,statueSlide} from '../web/gameplay/sunstones.js'
import {coinSpace,coinRoutes} from '../web/gameplay/coins.js'
import assert from 'node:assert/strict'
import lines from '../web/voices/lines.json' with {type:'json'}
import {Box3,Color,Raycaster,PerspectiveCamera,Scene,Vector3,Quaternion} from 'three'
import {Game,potionPrice,coinSites,chests,destination,grove,lampSites,ground,room} from '../game.js'
import {gardens} from '../web/gameplay/backyards.js'
import {backFence,ranchWidth,totoBed,court,clockSite,stairCorners,sites,world,lotPoint,laneX,yard,cottageTrees,ranchDepth,porchDepth} from '../web/gameplay/sites.js'
import {tracks,score} from '../web/audio/score.js'
import {renderTrack} from '../web/audio/music.js'
import {samples,soundscape} from '../sound.js'
import {chest,poseSunstone,pickupDuration} from '../web/scenes/treasures.js'
import {createVillage,studioFlowers} from '../web/scenes/sunvale/village.js'
import {bellSequence,bellSwing,tolls} from '../web/story/bell.js'
import {chamber} from '../web/scenes/dungeon.js'
import {answerLine,moonstoneAnswer} from '../web/story/prologue.js'
import {expression} from '../web/characters/dragon/dragonFace.js'
import {frontOrbit,trailCamera,trailClearance} from '../web/rendering/trailCamera.js'
import {crossings} from '../web/gameplay/crossings.js'
import {shellRadius,releaseTime,dropDelay,landing,farBank,gate,sanctuarySize,trailheads,blooms,origin,exit,altar,door,entrance,beacons,keeps,islands,shrine,boundary,innerGate} from '../web/gameplay/reaches.js'
import {createFlight} from '../web/characters/dragon/flight.js'
import {hero as heroine,body,head,arms,legs} from '../web/rigs/hero.js'
import {dragon,wings,breathOrigin} from '../web/rigs/dragon.js'
import {muzzle,paws,companionBody} from '../web/rigs/companion.js'
import {furFinish} from '../web/characters/coat.js'
import {gearFinish,outfits} from '../web/characters/wardrobe.js'
import {loadCharacter,saveCharacter,original as defaultCharacter,costumes,hairstyles,pigment} from '../web/characters/character.js'
import {createCast} from '../web/characters/cast.js'
import {hairFinish} from '../web/characters/hair.js'
import {acting,puppyPose} from '../web/characters/acting.js'
import {clips as takes,sample,studioSample,studioClips,shopkeepers} from '../web/studio/studio.js'
import {monsters} from '../web/studio/monsterStudio.js'
import {createMonsters} from '../web/scenes/encounters.js'
import {positionAt,touchdown,liftoff,circuit,warningLead,breathLength,pulseTravel} from '../web/gameplay/patrol.js'
import {fruitTrees,fruitBushes,neighbors,beds,conversation,produceCounter,potionSlot,shelfSize,harvestCycle,orchardCycle,gardenCycle,harvest} from '../web/gameplay/neighbors.js'
import {mistwing} from '../web/characters/monsters/mistwing.js'
import {locals,nightClerk,laneRoom} from '../web/gameplay/lane.js'
import {createVillagers,createShopPreview,villageCast} from '../web/characters/villagers/villagers.js'
import {recipe} from '../web/characters/villagers/bakery.js'
import {worldChart,worldView,worldPosition,sheets,placeAt,worldLandmarks} from '../web/ui/worldMap.js'
import {mapView} from '../web/ui/map.js'

const near=(actual,expected,epsilon=1e-6)=>assert.ok(Math.abs(actual-expected)<epsilon,actual+' != '+expected)
function checkEyes(root,male){
 const eyes=[]
 root.traverse(mesh=>{
  if(!mesh.material?.uniforms?.irisColor)return
  eyes.push(mesh)
  assert.equal(!!mesh.material.defines.MALE_EYES,male,'Eye style for '+root.name)
  assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
 })
 assert.equal(eyes.length,2)
 return eyes
}
// The outer ear and the adjacent temple share the same base tint and
// lighting material, including when a villager's skin uses fewer triangles.
function checkEars(head){
 const {geometry}=head.getObjectByName('Facial skin')
 const {position:p,color,uv}=geometry.attributes
 const temple=new Color(),ear=new Color()
 const sides=new Set()
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)
  if(Math.abs(x)<.34||Math.abs(p.getY(i)+.115)>.012)continue
  if(uv.getX(i)<3&&Math.abs(p.getZ(i)+.06)<.01)temple.fromBufferAttribute(color,i)
  if(Math.abs(x)<.41)continue
  sides.add(Math.sign(x))
  ear.fromBufferAttribute(color,i)
  for(const channel of ['r','g','b'])near(ear[channel],temple[channel],.11)
  for(const delta of geometry.morphAttributes.position)
   assert.equal(Math.hypot(delta.getX(i),delta.getY(i),delta.getZ(i)),0)
 }
 assert.equal(sides.size,2)
}
function checkHair(root){
 let found=false
 root.traverse(mesh=>{
  if(mesh.material!==hairFinish)return
  found=true
  const {position,uv}=mesh.geometry.attributes
  assert.equal(uv?.count,position.count,'Keep hair texture coordinates after batching')
  assert.ok(uv.array.some(v=>v>.5)&&uv.array.some(v=>v<.5))
 })
 assert.ok(found,'Missing hair on '+root.name)
}
// In the open pose the four fingers are separate past the thumb, but all
// the skin must connect once the palm and wrist are included.
function checkHand(hand){
 const {index,morphAttributes}=hand.geometry
 const open=morphAttributes.position[1]
 const adjacent=Array.from({length:open.count},()=>[])
 for(let j=0;j<index.count;j+=3){
  const a=index.getX(j),b=index.getX(j+1),c=index.getX(j+2)
  adjacent[a].push(b,c)
  adjacent[b].push(a,c)
  adjacent[c].push(a,b)
 }
 function partsBefore(z){
  const seen=new Set()
  let count=0
  for(let i=0;i<open.count;i++){
   if(seen.has(i)||open.getZ(i)>=z)continue
   count++
   const pending=[i]
   while(pending.length){
    const v=pending.pop()
    if(seen.has(v)||open.getZ(v)>=z)continue
    seen.add(v)
    pending.push(...adjacent[v])
   }
  }
  return count
 }
 assert.equal(partsBefore(-.115),4,'Keep four distinct fingertips')
 assert.equal(partsBefore(Infinity),1,'Connect fingers and thumb to the palm')
}
function checkRestingHand(hand){
 near(hand.morphTargetInfluences[0],1)
 const down=new Vector3(0,0,-1).applyQuaternion(hand.getWorldQuaternion(new Quaternion()))
 assert.ok(down.y<-.93,'Empty fingers should point down')
}
function at(point,[x,z],epsilon){
 near(point.x,x,epsilon)
 near(point.z,z,epsilon)
}
function walk(g,seconds,...keys){
 for(const key of keys)g.keys.add(key)
 for(let i=0;i<Math.round(seconds*60);i++)g.tick(1/60)
 for(const key of keys)g.keys.delete(key)
}
function moveTo(g,x,z){
 g.pos.set(x,ground(x,z),z)
 g.pet.copy(g.pos)
}

{
 const quiet=new Game(undefined,[],true)
 walk(quiet,circuit*2)
 assert.equal(quiet.hp,100)
 assert.equal(quiet.warning,false)
 assert.equal(quiet.fire,false)
 assert.equal(quiet.cast(),false)
 quiet.reset()
 assert.equal(quiet.attackAt,Infinity)
}

{
 let speaker=null
 const shop=new Game((type,person)=>{if(type==='talk')speaker=person})
 const fern=shop.neighbors[2]
 assert.equal(shop.potions,0)
 assert.equal(shop.buyPotion(),false)
 moveTo(shop,11,2.77)
 assert.equal(shop.prompt,'')
 shop.interact()
 assert.equal(speaker,null)
 assert.equal(shop.buyPotion(fern),false)
 assert.equal(shop.coins,6)
 moveTo(shop,4.5,3.4)
 assert.equal(shop.prompt,'Talk to Fern')
 assert.equal(shop.buyPotion(),false)
 shop.interact()
 assert.equal(speaker,fern)
 assert.ok(shop.buyPotion(speaker))
 shop.advanceSale(3)
 moveTo(shop,8.84,2.3)
 assert.equal(shop.buyPotion(speaker),false)
 fern.time=41
 shop.tick(0)
 assert.equal(shop.prompt,'Talk to Fern')
 assert.equal(shop.buyPotion(shop.neighbors[3]),false)
 speaker=null
 shop.interact()
 assert.equal(speaker,fern)
 assert.ok(shop.buyPotion(speaker))
 assert.equal(shop.coins,0)
 assert.equal(shop.buyPotion(speaker),false)
 const beforeClose=fern.stock
 shop.finishSale()
 shop.finishSale()
 assert.equal(fern.stock,beforeClose-1)
 assert.equal(fern.sale,null)
 shop.drink()
 assert.equal(shop.potions,2)
 shop.hp=20
 shop.drink()
 shop.drink()
 assert.equal(shop.hp,65)
 assert.equal(shop.potions,1)
 assert.equal(shop.pickups.length,5)
 for(const p of shop.pickups){
  assert.ok(!shop.solid(p.x,p.z,.5)&&room(p.x,p.z)===-1)
  for(const q of shop.pickups)if(p!==q)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>=9)
  moveTo(shop,p.x,p.z)
  walk(shop,.1)
  assert.ok(p.taken)
 }
 shop.resetPosition()
 assert.equal(shop.coins,5)
 assert.ok(shop.pickups.every(p=>p.taken))
 shop.reset()
 assert.equal(shop.coins,2*potionPrice)
 assert.equal(shop.potions,0)
 console.log('Passed coin spacing, one-time collection, shopping and potion use')
}

// Keep the long sleep independent of the residents' timed routes.
{
 const hero=new Game()
 moveTo(hero,...world(4,-1.15,-.41))
 hero.hp=20
 hero.checkIn()
 assert.equal(hero.hp,20)
 assert.equal(hero.prompt,'Lie down')
 hero.interact()
 assert.equal(hero.prompt,'Get up')
 hero.potions=1
 hero.drink()
 assert.equal(hero.potions,1)
 assert.equal(hero.hp,20)
 assert.equal(hero.use(),false)
 assert.equal(hero.cast(),false)
 assert.equal(hero.bomb(),false)
 assert.equal(hero.shield,0)
 assert.equal(hero.burst,null)
 walk(hero,2)
 assert.equal(hero.hp,30)
 hero.interact()
 walk(hero,1)
 assert.equal(hero.hp,30)
 walk(hero,.18,'w')
 assert.ok(!hero.petResting)
 hero.interact()
 assert.ok(hero.sleeping&&hero.petResting)
 walk(hero,15)
 assert.equal(hero.hp,100)
 walk(hero,.18,'w')
 assert.ok(!hero.sleeping&&!hero.petResting)
 assert.equal(hero.hp,100)
 console.log('Passed gradual healing, interrupted sleep and waking with Toto')
}

// Talk before and after opening the temple, then after each of the first three guardians.
{
 const hero=new Game()
 const expected={
  Pip:[[1,2],[12,13],[3,4],[14,15],[16,17]],
  Lio:[[6,7],[19,20],[8,9],[21,22],[23,24]],
  Bram:[[2,1],[12,4],[3,13],[14,15],[16,17]],
  Fern:[[1],[16],[3],[17],[18]],
  Mira:[[1],[1],[7],[8],[9]]
 }
 for(let stage=0;stage<5;stage++){
  if(stage===1)hero.count=3
  if(stage>=2)hero.reaches.bosses[stage-2].hp=0
  for(const [name,rows] of Object.entries(expected)){
   const person=hero.neighbors.find(p=>p.name===name)
   assert.deepEqual(conversation(hero,person),rows[stage].map(n=>lines[name][n-1]),name+' stage '+stage)
  }
  if(stage===2)hero.done=true
 }
}

// Approach each resident from public space and render the conversation pose.
{
 // Lio stands beside the central aisle. Walk straight at him and then
 // back out, keeping the stairs accessible and conversation in range.
 const shopper=new Game(),lio=shopper.neighbors[1]
 moveTo(shopper,...world(2,.7,.15))
 shopper.step(shopper.pos,lio.x-shopper.pos.x,lio.z-shopper.pos.z,.31)
 const gap=()=>Math.hypot(shopper.pos.x-lio.x,shopper.pos.z-lio.z)
 assert.ok(gap()>=1.2&&gap()<1.28)
 assert.equal(shopper.neighbor,lio)
 shopper.step(shopper.pos,0,-.5,.31)
 assert.ok(gap()>=1.7)
}
{
 const chats=[],hero=new Game((type,person)=>{if(type==='talk')chats.push(person)})
 const scene=new Scene(),render=createVillagers(scene),camera=new PerspectiveCamera()
 for(const [i,person] of hero.neighbors.entries()){
  // Talk from the aisle. The former approach is inside the low fruit bough.
  if(i===5)assert.ok(hero.solid(person.x+1.75,person.z+.3))
  const [x,z]=[world(0,0,.6),world(2,0,.6),[4.5,3.4],world(3,0,.88),world(4,-1.15,-.41),[person.x+1.75,person.z-.91]][i]
  moveTo(hero,x,z)
  assert.ok(!hero.solid(x,z))
  assert.equal(hero.prompt,'Talk to '+person.name)
  hero.interact()
  assert.equal(chats.at(-1),person)
  assert.ok(hero.solid(person.x,person.z))
  render(hero,camera,person)
  const resident=scene.getObjectByName(person.name)
  for(const side of ['Left','Right'])checkRestingHand(resident.getObjectByName(side+' hand'))
  if(i===4){
   hero.hp=20
   assert.equal(hero.roomKey,false)
   assert.equal(hero.upstairs,false)
   hero.checkIn()
   assert.ok(hero.roomKey&&hero.upstairs&&hero.petResting)
   assert.equal(hero.room,4)
   assert.equal(hero.atStairs,false)
   assert.ok(!hero.solid(hero.pos.x,hero.pos.z))
   at(hero.pet,world(4,totoBed.u,totoBed.v))
   near(hero.pet.y,ground(hero.pet.x,hero.pet.z)+totoBed.height)
   walk(hero,1.2)
   assert.equal(puppyPose(hero,0).blink,1)
   at(hero.pet,world(4,totoBed.u,totoBed.v))
   assert.equal(hero.hp,20)
   walk(hero,.18,'w')
   assert.ok(!hero.petResting)
   hero.resetPosition()
   assert.ok(hero.roomKey)
  }
  const first=conversation(hero,person)
  hero.done=true
  if(i!==4)assert.notDeepEqual(conversation(hero,person),first)
  hero.done=false
 }
 assert.equal(chats.length,6)
 assert.ok(hero.solid(...world(0,1.37,.6)))
 assert.ok(!hero.solid(destination.x,destination.z))
 const watered=new Set()
 const fern=hero.neighbors[2]
 for(let j=0;j<24*60;j++){
  hero.tick(1/60)
  if(fern.pour>.8)watered.add(fern.x)
  assert.ok(hero.solid(fern.x,fern.z))
 }
 assert.deepEqual([...watered],beds)
 assert.equal(neighbors[2].time,0)
 assert.equal(recipe(26).open,1)
 assert.equal(recipe(30).open,0)
 assert.equal(recipe(37).brown,1)
 assert.deepEqual(recipe(58),recipe(0))
 const irises=new Set()
 for(const t of [0,3,5.5,8,12,15,17.8,21,24,26,32,37,40,42,44]){
  hero.t=t
  render(hero,camera)
  scene.updateMatrixWorld()
  scene.traverse(node=>{
   assert.ok(node.matrixWorld.elements.every(Number.isFinite))
   const eye=node.material?.uniforms?.irisColor
   if(eye)irises.add(eye.value.getHex())
  })
 }
 assert.equal(irises.size,villageCast.length)
 // Compare the actual lock geometry. Recoloring another character still
 // leaves an identical silhouette.
 const styles=[]
 for(const {person} of villageCast){
  const head=scene.getObjectByName(person.name).getObjectByName('Head')
  checkHair(head)
  const hair=head.getObjectByProperty('material',hairFinish)
  const points=hair.geometry.attributes.position.array
  assert.ok(!styles.some(other=>points.length===other.length&&points.every((v,j)=>v===other[j])),
   'Distinct hair for '+person.name)
  styles.push(points)
 }
 // Check the plume against both lens rims in head space through a full pause.
 const lio=scene.getObjectByName('Lio'),head=lio.getObjectByName('Head')
 checkHand(lio.getObjectByName('Left hand'))
 const pen=lio.getObjectByName('Mapmaker quill'),point=new Vector3()
 for(let frame=0;frame<300;frame++){
  hero.t=frame/60
  render(hero,camera)
  for(let j=0;j<7;j++){
   point.set(.16+.026*j,.35+j*.055,0)
   head.worldToLocal(pen.localToWorld(point))
   for(const side of [-1,1]){
    const radius=Math.hypot(point.x-side*.174,point.y+.048)
    assert.ok(radius>.26||point.z<-.54,'Keep feather clear of Lio’s glasses')
   }
  }
 }
 const loaf=scene.getObjectByName('Cooling loaf')
 const cuts=[1,2,3].map(j=>scene.getObjectByName('Score '+j))
 for(const [t,n] of [[19.9,0],[20.6,1],[21.6,2],[22.6,3]]){
  hero.t=t
  render(hero,camera)
  assert.equal(cuts.filter(c=>c.visible&&c.parent.visible).length,n)
 }
 const shelf=scene.getObjectByName('Shelf loaf 1')
 const upper=scene.getObjectByName('Shelf loaf 2')
 const sampleBake=t=>{
  hero.t=t
  hero.tick(0)
  render(hero,camera)
  scene.updateMatrixWorld()
 }
 for(const t of [5,40,41,42,45,48,49.449,50,61,99,107.45,116,160]){
  sampleBake(t)
  assert.equal(loaf.visible,t%58>=41&&t%58<49.45)
  assert.equal(shelf.visible,t>=49.45&&t<157)
  assert.equal(upper.visible,t>=107.45&&t<157)
  if(loaf.visible){
   const baker=hero.neighbors[0]
   const bread=loaf.getWorldPosition(new Vector3())
   assert.ok(Math.hypot(bread.x-baker.x,bread.z-baker.z)<.83)
   if(t===49.449)assert.ok(bread.distanceTo(shelf.getWorldPosition(new Vector3()))<.001)
  }
  at(shelf.getWorldPosition(new Vector3()),world(0,-2.22,-2.52))
 }
 sampleBake(154.5)
 assert.ok(Math.abs(shelf.getWorldPosition(new Vector3()).z-17.22)>.14)
 sampleBake(165.46)
 assert.ok(shelf.visible&&!upper.visible)
 sampleBake(58)
 at(hero.neighbors[0],world(0,2.1,.6))
 const market=new Game()
 const crate=scene.getObjectByName('Fruit crate')
 const stock=scene.getObjectByName('Delivered fruit')
 const grocer=market.neighbors[5]
 const bram=scene.getObjectByName('Bram'),pickingHand=bram.getObjectByName('Right hand')
 const segments=bram.children.filter(m=>m.name==='Upper arm'||m.name==='Forearm')
 assert.equal(segments.length,4)
 // Check the actual branch and the picked model on either side of each pluck.
 const picking=new Game()
 for(let row=0;row<3;row++)for(let j=0;j<6;j++){
  for(const age of [.67,.74,1.1]){
   picking.t=row*harvestCycle+j*1.86+age
   Object.assign(picking.neighbors[5],harvest(picking.t))
   render(picking,camera)
   for(const part of segments)near(part.scale.y,.4)
   const fruit=scene.getObjectByName(age<.72?'Branch '+row+' fruit '+j:'Picked fruit '+j)
   assert.ok(fruit.visible)
   const gap=fruit.getWorldPosition(new Vector3()).distanceTo(pickingHand.getWorldPosition(new Vector3()))
   assert.ok(gap>.1&&gap<.14,'Bram should hold the fruit at its surface')
  }
 }
 const crossings=[]
 let inside=false
 for(let i=0;i<harvestCycle*60;i++){
  market.tick(1/60)
  if(inside!==(grocer.room===5)){
   inside=!inside
   assert.equal(market.open[5],1)
   crossings.push(inside)
  }
  if(i%60===0){
   render(market,camera)
   if(i===12*60){
    for(let j=0;j<6;j++){
     const apple=scene.getObjectByName('Picked fruit '+j)
     assert.ok(apple.position.distanceTo(crate.position)<.4)
    }
   }
   if(i===22*60){
    assert.equal(crate.visible,true)
    assert.equal(stock.visible,false)
    at(crate.getWorldPosition(new Vector3()),produceCounter,.042)
   }
   if(i===51*60){
    const angle=scene.getObjectByName('Produce stand').rotation.y
    assert.ok(angle>0&&angle<Math.PI)
   }
   if(i===53*60)assert.ok(!scene.getObjectByName('Market fruit 0').visible)
   if(i===23*60){
    assert.equal(crate.visible,false)
    assert.equal(stock.visible,true)
    at(stock.getWorldPosition(new Vector3()),produceCounter)
   }
  }
 }
 assert.deepEqual(crossings,[true,false])
 assert.equal(market.open[5],0)
 for(let i=0;i<3;i++){
  for(let j=0;j<6;j++){
   const branch=scene.getObjectByName('Branch '+i+' fruit '+j)
   assert.equal(branch.visible,i!==0)
  }
  for(let dt=53.4;dt<56.7;dt+=.05){
   const t=i*harvestCycle+dt,step=harvest(t),next=harvest(t+.01)
   assert.ok((next.z-step.z)*Math.cos(step.turn)>=0,'Face the next tree')
  }
 }
 walk(market,orchardCycle)
 render(market,camera)
 assert.ok(grocer.idle>0&&grocer.room===5)
 for(let i=0;i<3;i++)assert.ok(!scene.getObjectByName('Branch '+i+' fruit 0').visible)
 moveTo(market,-4,-12)
 walk(market,1)
 render(market,camera)
 assert.ok(scene.getObjectByName('Branch 0 fruit 0').visible)
 market.reset()
 const fernTrip=market.neighbors[2],doors=[]
 const herbalist=scene.getObjectByName('Fern')
 const sleeves=herbalist.children.filter(m=>m.name==='Upper arm'||m.name==='Forearm')
 assert.equal(sleeves.length,4)
 for(let i=0;i<gardenCycle*60;i++){
  const last=fernTrip.room
  market.tick(1/60)
  if((fernTrip.room===1)!==(last===1)){
   assert.equal(market.open[1],1)
   doors.push(fernTrip.room)
  }
  if(i>=23*60&&i<28*60||i>=70*60){
   render(market,camera)
   for(const sleeve of sleeves)near(sleeve.scale.y,.4,.001)
   if(i===72*60-1||i===25.9*60-1){
    assert.ok(herbalist.getObjectByName('Head').position.y<1.6)
    const hand=herbalist.getObjectByName(i>60*60?'Right hand':'Left hand')
    assert.ok(hand.position.y<.32)
   }
  }
  if(i%60!==0)continue
  render(market,camera)
  if(i===28*60){
   assert.ok(scene.getObjectByName('Gathered wildmint').visible)
   assert.ok(!scene.getObjectByName('Wildmint patch').visible)
  }
  if(i===43*60){
   assert.equal(fernTrip.room,1)
   assert.ok(scene.getObjectByName('Pestle').position.y>1.2)
  }
  if(i===48*60)assert.ok(scene.getObjectByName('Potion stream').visible)
  if(i===51*60)assert.ok(scene.getObjectByName('Carried potion').visible)
  if(i===55*60){
   assert.equal(fernTrip.stock,4)
   assert.ok(!scene.getObjectByName('Carried potion').visible)
   const stocked=scene.getObjectByName('Shelf potion 3')
   assert.ok(stocked.visible)
   const {x,z}=potionSlot(3)
   at(stocked.getWorldPosition(new Vector3()),[x,z])
  }
 }
 assert.deepEqual(doors,[1,-1])
 fernTrip.stock=shelfSize-1
 walk(market,57.3)
 render(market,camera)
 assert.equal(fernTrip.stock,shelfSize)
 near(scene.getObjectByName('Wildmint bookcase').rotation.y,0,.05)
 walk(market,1)
 assert.equal(fernTrip.stock,3)
 assert.equal(fernTrip.side,1)
 const spaces=Array.from({length:shelfSize},(_,i)=>potionSlot(i))
 assert.equal(new Set(spaces.map(p=>p.y)).size,3)
 assert.equal(new Set(spaces.map(p=>p.x)).size,2)
 for(const [i,slot] of spaces.entries()){
  for(const other of spaces.slice(i+1)){
   assert.ok(Math.hypot(slot.x-other.x,slot.y-other.y,slot.z-other.z)>.33)
  }
 }
 for(const phase of [43,49.8]){
  market.reset()
  const fern=market.neighbors[2]
  fern.time=phase
  market.tick(0)
  moveTo(market,8.84,2.3)
  assert.ok(market.buyPotion(fern))
  assert.equal(fern.sale.fresh,phase>49)
  assert.equal(fern.stock,3)
  assert.ok(!market.buyPotion(fern))
  assert.ok(market.advanceSale(phase>49?.6:2.51))
  render(market,camera,fern)
  assert.equal(fern.stock,phase>49?3:2)
  const displayed=spaces.filter((_,i)=>scene.getObjectByName('Shelf potion '+i).visible)
  assert.equal(displayed.length,fern.stock)
  assert.ok(scene.getObjectByName('Carried potion').visible)
  assert.equal(fern.time,phase)
  assert.ok(!market.advanceSale(6))
  moveTo(market,0,20)
  walk(market,13)
  assert.equal(fern.stock,3)
 }
 console.log('Passed conversations, inn rest, potion brewing, baking and three fruit deliveries')
}
{
 const hero=new Game()
 for(const [x,z,side] of lampSites){
  for(const radius of [.21,.31]){
   const point=new Vector3(x,0,z+1.5)
   hero.step(point,0,-3,radius)
   assert.ok(point.z>z+.74,'Stop at the solid lamp base')
  }
  moveTo(hero,x+.93*side,z)
  assert.ok(!hero.solid(hero.pos.x,z))
  hero.leap(10)
  for(let j=0;j<45;j++){
   hero.tick(1/60)
   assert.ok(hero.jump<.81,'Keep jumps below hanging lamps')
  }
 }
 console.log('Passed heroine and Toto lamp collision and jump clearance')
}

// Opening the lid exposes the recessed floor across the full interior.
{
 const parts={}
 chest((name,part)=>parts[name]=part,0)
 const ray=new Raycaster(new Vector3(0,2,0),new Vector3(0,-1,0))
 parts.chest0.updateMatrixWorld(true)
 assert.ok(ray.intersectObject(parts.lid0)[0].point.y>1)
 const stone=new Box3().setFromObject(parts.sun0,true)
 assert.ok(stone.min.y>=.14&&stone.max.y<.72)
 assert.ok(stone.min.z>-.33&&stone.max.z<.33)
 poseSunstone(parts.sun0,.56)
 assert.ok(parts.sun0.position.y>1.5)
 near(parts.sun0.rotation.y,Math.PI,.001)
 poseSunstone(parts.sun0,pickupDuration)
 near(parts.sun0.rotation.y,2*Math.PI,.001)
 assert.equal(parts.sun0.scale.x,0)
 parts.chest0.remove(parts.sun0)
 parts.lid0.rotation.x=-1.87
 parts.chest0.updateMatrixWorld(true)
 for(const x of [-.53,0,.53])for(const z of [-.25,0,.25]){
  ray.ray.origin.set(x,2,z)
  const floor=ray.intersectObject(parts.chest0)[0].point.y
  assert.ok(floor>.1&&floor<.2)
 }
}

// A simulation-only walk misses errors in lamp visibility when the camera
// trails behind a player who has just passed a lamp.
const flowers=[]
let lampClearance=Infinity
{
 const g=new Game(),camera=new PerspectiveCamera(),scene=new Scene(),village=createVillage(scene,flowers)
 const bell=scene.getObjectByName('Sunvale bell'),clapper=scene.getObjectByName('Bell clapper')
 const strikes=[],overlay={style:{setProperty(){}}}
 const shot={flowers,story(rehearsal,view){
  assert.ok(view.tower&&rehearsal!==g)
  village(rehearsal,camera)
 }}
 const audio={event:type=>strikes.push(type)}
 const celebration=bellSequence(shot,audio,12,overlay,false)
 let elapsed=0
 for(const [j,at] of tolls.entries()){
  assert.ok(celebration.advance(at-elapsed))
  elapsed=at
  near(bellSwing(at),j===1?-1:1)
  near(bell.rotation.z,bellSwing(at)*.56)
  near(clapper.rotation.z,bellSwing(at)*-.62)
  assert.equal(strikes.length,j+1)
 }
 assert.equal(celebration.advance(2.2),false)
 celebration.close()
 assert.deepEqual(strikes,['toll','toll','toll'])
 const skip=bellSequence(shot,audio,12,overlay,true)
 skip.advance(.55)
 skip.close()
 assert.equal(strikes.length,3)
 assert.equal(g.t,0)
 village(g,camera)
 near(bell.rotation.z,0)
 near(clapper.rotation.z,0)
 const simmer=scene.getObjectByName('Wildmint simmer')
 const brewing=new Game()
 moveTo(brewing,11.36,4.16)
 village(brewing,camera)
 const surface=simmer.geometry.attributes.position
 const before=surface.getY(85)
 brewing.tick(.05)
 village(brewing,camera)
 assert.ok(simmer.parent.visible&&before!==surface.getY(85))
 village(g,camera)
 assert.ok(!simmer.parent.visible)
 // The meadow continues on a gentle grade beyond the side walls.
 for(const side of [-1,1])for(let z=boundary.north;z<=boundary.south;z+=2){
  const edge=side*boundary.side
  assert.ok(ground(edge+side*14,z)-ground(edge,z)<1.5)
 }
 // The village paving stops before the wooden deck.
 const paving=scene.getObjectByName('Sunvale paving').geometry.attributes.position
 const start=trailheads[0]
 for(let j=0;j<paving.count;j++)if(Math.abs(paving.getX(j)-start.x)<1.65){
  assert.ok(paving.getZ(j)>start.z+.22)
 }
 function nearby(points,a,b,radius=.25){
  for(let i=0;i<points.count;i++)if(Math.hypot(points.getX(i)-a,points.getZ(i)-b)<radius)return i
  return -1
 }
 // Both sides of the temple approach stay paved from the columns to the street.
 const lawns=scene.getObjectsByProperty('name','Sunvale meadow').map(patch=>patch.geometry.attributes.position)
 assert.ok(lawns.length>1,'Grass patches can be culled independently')
 const perch=positionAt(touchdown)
 assert.ok(lawns.some(lawn=>nearby(lawn,perch.x,perch.z,.9)>=0),'The dragon lands on grass')
 assert.equal(nearby(paving,perch.x,perch.z,2.25),-1,'Leave the cobblestones clear')
 for(const {x,z} of crates)assert.ok(lawns.some(lawn=>nearby(lawn,x,z,.85)>=0),'Grass under movable crates')
 const halfTemple=sanctuarySize.width/2
 for(const lawn of lawns)for(let i=0;i<lawn.count;i++){
  const z=lawn.getZ(i)
  if(z>=gate.z&&z<=-13)assert.ok(Math.abs(lawn.getX(i)-gate.x)>halfTemple,'Grass on the temple forecourt')
 }
 for(const side of [-1,1])for(const offset of [halfTemple/2,halfTemple-.3]){
  for(const depth of [.6,4,7.1])assert.ok(nearby(paving,gate.x+side*offset,gate.z+depth,.55)>=0)
 }
 // The village remains visible from Firefly Marsh. Check both sides of
 // the gate, including the western hillside that used to bury the trees.
 const soil=scene.getObjectByName('Sunvale ground').geometry.attributes.position
 for(let i=0;i<soil.count;i++){
  if(soil.getZ(i)>start.z-sanctuarySize.depth-2)continue
  assert.ok(soil.getY(i)<start.y-1.46,'Sunvale terrain must stay below the marsh')
 }
 // Break ground and pave the approach together. Earlier saves must
 // restore the meadow across the whole lot and the approach.
 {
  const path=scene.getObjectByName('Cottage paving')
  const meadow=scene.getObjectByName('Cottage meadow')
  const trees=scene.getObjectsByProperty('name','Cottage trees')
  assert.equal(trees.length,2) // Trunks and crowns are batched separately.
  const groundMesh=scene.getObjectByName('Sunvale ground').geometry.attributes
  const [x,z]=lotPoint(1,0,6.2)
  const tufts=meadow.geometry.attributes.position
  assert.ok(nearby(tufts,...lotPoint(1,0,0))>=0)
  assert.ok(nearby(tufts,...lotPoint(1,4,6))>=0)
  assert.ok(nearby(tufts,x,z)>=0)
  assert.equal(nearby(tufts,-laneX,z),-1)
  assert.equal(nearby(paving,x,z),-1)
  assert.ok(nearby(path.geometry.attributes.position,x,z)>=0)
  assert.ok(nearby(paving,-laneX,z)>=0)
  // Keep both sides of every porch green, with a paved walk in the middle.
  const verge=ranchDepth+porchDepth+.85
  for(const lot of [1,2,3]){
   const walk=lot===1?path.geometry.attributes.position:paving
   assert.ok(nearby(walk,...lotPoint(lot,0,verge),.45)>=0)
   for(const side of [-4,4]){
    const [u,v]=lotPoint(lot,side,verge)
    assert.equal(nearby(paving,u,v,.45),-1)
    assert.equal(nearby(walk,u,v,.45),-1)
    assert.ok(lawns.some(lawn=>nearby(lawn,u,v,.45)>=0))
   }
  }
  const vertex=nearby(groundMesh.position,x,z)
  assert.ok(vertex>=0)
  const surface=()=>new Color().fromBufferAttribute(groundMesh.color,vertex)
  const grass=surface()
  assert.ok(meadow.visible&&!path.visible&&grass.g>grass.r)
  assert.ok(trees.every(tree=>tree.visible))
  for(const [a,b] of cottageTrees){
   assert.ok(g.solid(a,b)&&g.solid(a,b,.21)&&g.solid(a,b,.31,true))
  }
  assert.ok(!g.solid(...lotPoint(1,0,0)))
  // The front trunk stands outside the building footprint. Its shadow
  // and collision should disappear even before the porch is built.
  const [a,b]=cottageTrees.find(([x])=>x>lotPoint(1,0,5)[0])
  const trunk=nearby(groundMesh.position,a,b)
  assert.ok(trunk>=0)
  const trunkColor=()=>new Color().fromBufferAttribute(groundMesh.color,trunk)
  const shade=trunkColor()
  const builder=new Game()
  builder.reaches.restoreMoonstone()
  builder.startCottage()
  village(builder,camera)
  assert.ok(!meadow.visible&&path.visible&&surface().r>surface().g)
  assert.ok(trees.every(tree=>!tree.visible))
  assert.ok(!builder.solid(a,b)&&!builder.solid(a,b,.21)&&!builder.solid(a,b,.31,true))
  assert.ok(trunkColor().g>shade.g)
  // Measure the exposed path from the west lane to the front of the deck.
  const deckHeight=builder.groundAt(x,z)
  const approach=new Raycaster(new Vector3(-laneX,deckHeight-.03,z),new Vector3(-1,0,0))
  function front(name){
   const structure=scene.getObjectByName(name)
   assert.ok(structure.visible)
   structure.updateMatrixWorld(true)
   const [edge]=approach.intersectObject(structure)
   assert.ok(edge,'Missing porch edge at '+name)
   return edge.distance
  }
  const pathLength=front('Cottage construction')
  for(const vacant of [g,builder])assert.ok(!vacant.solid(...lotPoint(1,0,-backFence)))
  assert.ok(!builder.solid(x,z)&&deckHeight>g.groundAt(x,z))
  builder.finishCottage()
  village(builder,camera)
  for(const i of [1,2,3]){
   const blocked=(u,v)=>builder.solid(...lotPoint(i,u,v))
   for(let u=-ranchWidth-1;u<=ranchWidth+1;u+=.2)assert.ok(!blocked(u,-6.6),'Side access to garden '+i)
   for(const side of [-1,1])assert.ok(blocked(side*ranchWidth,-10))
   assert.ok(blocked(0,-backFence)&&!blocked(0,-backFence+1))
   for(const [,u,v] of gardens[i])assert.ok(blocked(u,v))
  }
  near(front('Your cottage'),pathLength)
  near(builder.groundAt(x,z),deckHeight)
  assert.ok(!meadow.visible&&path.visible&&surface().r>surface().g)
  assert.ok(trees.every(tree=>!tree.visible))
  village(g,camera)
  assert.ok(meadow.visible&&!path.visible&&surface().equals(grass))
  assert.ok(trees.every(tree=>tree.visible)&&trunkColor().equals(shade))
 }
 const rockers=scene.getObjectsByProperty('name','Porch rocking chair')
 assert.equal(rockers.length,6)
 const resident=new Game()
 resident.home.moved=true
 village(resident,camera)
 const tilts=rockers.map(o=>o.rotation.x)
 resident.t=.8
 village(resident,camera)
 rockers.forEach((o,j)=>{
  assert.notEqual(o.rotation.x,tilts[j])
  const box=new Box3().setFromObject(o,true)
  assert.ok(Math.abs(box.min.y-o.parent.getWorldPosition(new Vector3()).y)<.015,'Runner touches the deck')
 })
 const light=scene.getObjectByName('Interior lamp')
 resident.setClock(new Date(2026,11,20,22).getTime())
 moveTo(resident,...lotPoint(1,4,7))
 village(resident,camera,resident.clock,1)
 assert.ok(light.intensity>0&&laneRoom(light.position.x,light.position.z)===1)
 moveTo(resident,...lotPoint(1,4,2))
 village(resident,camera,resident.clock,0)
 const daylight=light.intensity
 village(resident,camera,resident.clock,1)
 assert.ok(light.intensity>daylight,'Nighttime fill reaches the kitchen')
 moveTo(resident,...lotPoint(2,4,7))
 village(resident,camera,resident.clock,1)
 assert.equal(light.intensity,0,'A sleeping household stays dark')
 village(g,camera)
 const lanterns=scene.getObjectsByProperty('name','Street lantern')
 assert.ok(lampSites.some(([x,z])=>x<0&&z>sites[0][1]+3&&z<sites[5][1]-3))
 assert.equal(lanterns.length,lampSites.length)
 for(const lamp of lanterns){
  const {x,z}=lamp.position
  for(const swing of [-.095,0,.095]){
   lamp.rotation.z=swing
   const bounds=new Box3().setFromObject(lamp,true)
   assert.ok(bounds.max.x< -2||bounds.min.x>2,'Keep swinging lanterns outside the main road')
   const bottom=bounds.min.y
   for(const dz of [-.75,0,.75])lampClearance=Math.min(lampClearance,bottom-ground(x,z+dz))
  }
 }
 // The local clock must still move when the simulation hasn't advanced.
 const hours=scene.getObjectsByProperty('name','Hour hand')
 const minutes=scene.getObjectsByProperty('name','Minute hand')
 const walls=scene.getObjectsByProperty('name','Wall clock')
 assert.deepEqual(walls.map(dial=>dial.parent.name),['Ivy & Kit','Otis'])
 assert.equal(hours.length,4+walls.length)
 assert.equal(minutes.length,4+walls.length)
 for(const dial of walls){
  assert.ok(hours.some(hand=>hand.parent===dial)&&minutes.some(hand=>hand.parent===dial))
 }
 for(const [h,m,s,hourDegrees,minuteDegrees] of [
  [12,0,0,0,0],[15,30,0,105,180],[15,30,30,105.25,183],[21,45,0,292.5,270],[0,0,0,0,0]
 ]){
  village(g,camera,new Date(2026,0,1,h,m,s).getTime())
  for(const hand of hours)near(hand.rotation.z,-hourDegrees*Math.PI/180)
  for(const hand of minutes)near(hand.rotation.z,-minuteDegrees*Math.PI/180)
 }
 // At quarter past, each long hand points right when facing its dial.
 village(g,camera,new Date(2026,0,1,12,15).getTime())
 for(const hand of minutes){
  const outward=hand.getWorldPosition(new Vector3())
  if(walls.includes(hand.parent))outward.set(0,0,Math.sign(outward.x))
  else outward.set(outward.x-clockSite.x,0,outward.z-clockSite.z).normalize()
  const right=new Vector3(0,1,0).cross(outward)
  const pointer=new Vector3(0,1,0).applyQuaternion(hand.getWorldQuaternion(new Quaternion()))
  near(pointer.dot(right),1)
 }
 console.log('Passed local time, hand movement and orientation on the tower and both living-room clocks')
 for(const key of ['w','s']){
  g.keys.add(key)
  for(let frame=0;frame<380;frame++){
   g.tick(1/60)
   camera.position.copy(g.pos)
   camera.position.z+=8
   village(g,camera)
  }
  g.keys.delete(key)
  if(key==='w')assert.ok(g.pos.z< -9,'Walk past the tower square lamps')
 }
 at(g.pos,[0,20])
 console.log('Passed village updates while walking past the lamps and back')
 for(const [i,[side,end]] of stairCorners.entries()){
  const talks=[]
  const walker=new Game((type,person)=>{if(type==='talk')talks.push(person)})
  moveTo(walker,...world(i,0,0))
  function approach(a,b){
   const [x,z]=world(i,a,b)
   walker.yaw=Math.atan2(x-walker.pos.x,walker.pos.z-z)
   walk(walker,Math.hypot(x-walker.pos.x,z-walker.pos.z)/2.8,'w')
   at(walker.pos,[x,z],.04)
  }
  approach(0,end*1.25)
  approach(side*.62,end*1.25)
  if(i===4){
   const before=walker.pos.clone()
   walker.hp=27
   assert.equal(walker.prompt,'Check in with Nell')
   walker.interact()
   assert.equal(talks[0].name,'Nell')
   assert.equal(walker.hp,27)
   assert.ok(!walker.upstairs&&!walker.roomKey)
   assert.deepEqual(walker.pos,before)
   walker.interact()
   assert.equal(talks.length,2)
   walker.checkIn()
   assert.ok(walker.roomKey&&walker.upstairs)
  }else{
   assert.equal(walker.prompt,'Go upstairs',sites[i][3])
   walker.interact()
  }
  village(walker,camera)
  assert.ok(walker.upstairs&&walker.room===i)
  scene.updateMatrixWorld()
  // A ray through the runner should hit successively lower steps in every loft.
  for(let j=0;j<9;j++){
   const [x,z]=world(i,side*(1.075+j*.25),end*2.3)
   const ray=new Raycaster(new Vector3(x,walker.pos.y+.3,z),new Vector3(0,-1,0))
   const upper=scene.children.find(m=>m.visible&&m.position.x===sites[i][0]&&m.position.z===sites[i][1]&&m.isGroup)
   near(ray.intersectObject(upper)[0].point.y,walker.pos.y-(j+1)*.208,.03)
  }
  assert.equal(room(walker.pet.x,walker.pet.z),i)
  assert.equal(scene.getObjectByName('home'+i).visible,false)
  assert.equal(walker.neighbor,null)
  assert.equal(walker.near,undefined)
  assert.ok(walker.solid(...world(i,0,2.8)))
  approach(0,0)
  assert.equal(walker.prompt,i===4?'Lie down':'')
  approach(side*.62,end*1.25)
  assert.equal(walker.prompt,'Go downstairs')
  walker.interact()
  village(walker,camera)
  assert.ok(!walker.upstairs&&walker.room===i)
  assert.equal(scene.getObjectByName('home'+i).visible,true)
  assert.ok(!walker.solid(walker.pos.x,walker.pos.z))
  if(i===4){
   const innkeeper=walker.neighbors[4]
   assert.equal(conversation(walker,innkeeper)[0],'Hope you enjoyed your nap!')
   assert.match(conversation(walker,innkeeper)[1],/Toto/)
   assert.equal(walker.prompt,'Go upstairs')
   walker.interact()
   assert.ok(walker.upstairs&&walker.roomKey)
   assert.equal(talks.length,2)
   walker.interact()
   assert.ok(walker.returnedFromRoom)
   approach(0,0)
   approach(0,2.5)
   walk(walker,.6,'w')
   assert.equal(walker.room,-1)
   walk(walker,.6,'s')
   assert.equal(walker.room,4)
   assert.equal(conversation(walker,innkeeper)[0],innkeeper.later)
   walker.reset()
   assert.ok(!walker.roomKey&&!walker.upstairs&&!walker.petResting)
  }
 }
 console.log('Passed both floors and stair routes in all six shops')
}

// A character is independent of adventure progress. Bad or unavailable
// storage must leave the opening screen playable with safe defaults.
{
 const data=new Map()
 const store={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)}
 const choice={...defaultCharacter,gender:1,cut:4,style:2,color:6,skin:5,eyes:6,hair:1,pet:1,collar:4,glove:2,gear:8,
  dogPattern:1,catPattern:0,dogCoat:6,dogMarks:7,catCoat:3,catMarks:5}
 assert.deepEqual(loadCharacter(store),defaultCharacter)
 assert.ok(saveCharacter(choice,store))
 assert.deepEqual(loadCharacter(store),choice)
 data.set('moonstone.character',JSON.stringify({gender:1,style:2,cut:2}))
 assert.deepEqual(loadCharacter(store),{...defaultCharacter,gender:1,style:2,cut:2})
 data.set('moonstone.character','{')
 assert.deepEqual(loadCharacter(store),defaultCharacter)
 data.set('moonstone.character',JSON.stringify({cut:5,hair:-1,skin:2.4,pet:1,eyes:'1',gender:8,gear:9,glove:-1,dogCoat:12,catPattern:-1}))
 assert.deepEqual(loadCharacter(store),{...defaultCharacter,pet:1})
 const blocked={getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}}
 assert.deepEqual(loadCharacter(blocked),defaultCharacter)
 assert.equal(saveCharacter(choice,blocked),false)
 console.log('Passed character persistence, validation and storage fallback')
}

// Scrubbing renders a single pose with no previous frame to interpolate from.
// Exercise the real joints, eyelids and mouth buffers as well as the pose curves.
{
 const g=new Game(undefined,flowers),scene=new Scene(),cast=createCast(scene)
 checkHair(head)
 const sleeper=new Game()
 moveTo(sleeper,...world(4,-1.15,-.41))
 sleeper.checkIn()
 sleeper.interact()
 function sleepingPose(){
  cast(sleeper,1/60,false)
  scene.updateMatrixWorld()
  return head.children.filter(c=>c.isGroup).map(c=>c.matrixWorld.toArray())
 }
 const still=sleepingPose()
 assert.equal(acting(sleeper).face.part,0)
 walk(sleeper,1.6)
 assert.ok(acting(sleeper).face.part>.3)
 assert.equal(acting(sleeper).face.shut,1)
 assert.deepEqual(sleepingPose(),still)
 walk(sleeper,2.4)
 assert.equal(acting(sleeper).face.part,0)
 assert.equal(acting(sleeper).face.shut,1)
 assert.deepEqual(sleepingPose(),still)
 assert.ok(new Box3().setFromObject(head,true).min.y>sleeper.pos.y+.783)
 const fabrics=body.children.filter(m=>m.isMesh).map(m=>m.geometry.attributes.color.array)
 const original=fabrics.map(a=>a.slice())
 // Both high loops of the chest bow should take the selected dye, up to the seam.
 cast.customize({...defaultCharacter,color:3})
 cast(g,0,false)
 const loops=[0,0]
 for(const [k,m] of body.children.filter(m=>m.isMesh).entries()){
  const {position,color}=m.geometry.attributes
  for(let i=0;i<position.count;i++){
   if(position.getY(i)<1.52||position.getZ(i)>-.2)continue
   const [r,green,b]=original[k].subarray(3*i,3*i+3)
   if(b>green*3&&b>r){
    loops[Number(position.getX(i)>0)]++
    assert.ok(color.getX(i)>color.getZ(i),'Marigold reaches the top edge of the bow')
   }
  }
 }
 assert.ok(loops.every(count=>count>10))
 cast.customize(defaultCharacter)
 cast(g,0,false)
 assert.deepEqual(fabrics,original)
 for(const id of [1,2,3]){
  g.outfit=id
  g.match=true
  cast(g,0,false)
  assert.ok(scene.getObjectByName('Dress trim '+id).visible)
  const cape=scene.getObjectByName('Toto cape '+id)
  assert.ok(cape.visible)
  assert.ok(fabrics.some((a,i)=>a.some((value,j)=>value!==original[i][j])))
  g.match=false
  cast(g,0,false)
  assert.equal(cape.visible,false)
  g.totoOutfit=id%3+1
  cast(g,0,false)
  assert.ok(scene.getObjectByName('Toto cape '+g.totoOutfit).visible)
  assert.ok(scene.getObjectByName('Dress trim '+id).visible)
  assert.equal(cape.visible,false)
  g.totoOutfit=0
 }
 g.reset()
 cast(g,0,false)
 assert.deepEqual(fabrics,original)
 const walker=new Game()
 walker.keys.add('w')
 for(let frame=0;frame<60;frame++){
  walker.tick(1/60)
  cast(walker,1/60,false)
  scene.updateMatrixWorld()
  const crown=new Box3().setFromObject(head,true).max.y-walker.pos.y
  assert.ok(crown+.15<lampClearance,'Walking hair must clear every swinging lantern')
 }
 function render(){
  cast(g,0,false)
  // Customizing the traveler replaces the eyes and mouth meshes.
  const eyes=[]
  let lips
  head.traverse(mesh=>{
   if(mesh.material?.uniforms?.gaze)eyes.push(mesh)
   if(mesh.material?.uniforms?.open)lips=mesh.geometry.attributes.position
  })
  assert.equal(eyes.length,2)
  scene.updateMatrixWorld()
  scene.traverse(node=>{
   assert.ok(node.matrixWorld.elements.every(Number.isFinite),'Finite joint transforms')
   if(!node.isMesh)return
   assert.ok(node.geometry.attributes.position.array.every(Number.isFinite),'Finite vertices')
   if(node.morphTargetInfluences)assert.ok(node.morphTargetInfluences.every(Number.isFinite))
  })
  return {pose:acting(g),head:head.matrixWorld.toArray(),open:eyes.filter(e=>e.visible).length,lips:lips.array.slice()}
 }
 function seek(index,t){
  assert.ok(t<=takes[index][1],takes[index][0])
  sample(g,index,t)
  return render()
 }
 const start=render()
 assert.equal(start.pose.draw,0,'Sword starts stowed')
 assert.equal(seek(0,1.39).open,0,'Blink')
 const stance=()=>paws.map(p=>[p.position.x,p.position.z,p.rotation.x])
 seek(1,.65)
 const standing=stance()
 assert.ok(paws[1].position.z-paws[0].position.z>.4,'Stand on all fours before greeting')
 seek(1,1.65)
 assert.ok(paws[1].rotation.x>1&&paws[1].position.x<paws[0].position.x,'Sit with back paw pads forward')
 seek(1,3.6)
 assert.deepEqual(stance(),standing,'Stand back up after greeting')
 const glance=seek(1,3.07)
 assert.equal(glance.open,2,'Both eyes stay open when looking at Toto')
 assert.ok(glance.pose.face.lookY<0)
 const smile=seek(2,1.01)
 assert.ok(smile.pose.joy>.9&&smile.pose.face.part>.5)
 assert.notDeepEqual(smile.lips,glance.lips)
 const roar=seek(3,.9)
 assert.ok(roar.pose.alarm>.9&&roar.pose.face.lookY>0)
 assert.ok(seek(4,1).pose.protect>.9)
 assert.ok(seek(5,.42).pose.run>.9)
 assert.ok(legs[0].rotation.x*legs[1].rotation.x<0,'Opposing strides')
 assert.ok(seek(6,.95).pose.air>.9)
 assert.ok(seek(6,1.4).pose.landing>.9)
 const wince=seek(7,.82)
 assert.equal(wince.open,0,'Squeeze both eyes shut on impact')
 assert.ok(wince.pose.hurt>.9&&wince.pose.face.part>.4&&wince.pose.face.smile<-.9)
 assert.equal(seek(7,1.68).pose.hurt,0)
 assert.deepEqual(seek(7,.82),wince)
 const wand=scene.getObjectByName('Frostblade'),sheath=scene.getObjectByName('Frostblade sheath')
 const hand=scene.getObjectByName('Right glove'),other=scene.getObjectByName('Left glove')
 checkHand(hand)
 seek(1,3.07)
 for(const glove of [hand,other]){
  checkRestingHand(glove)
  const shoulder=glove.parent.parent
  const wrist=shoulder.parent.worldToLocal(glove.getWorldPosition(new Vector3()))
  assert.ok(shoulder.position.y-wrist.y>.69&&Math.abs(wrist.z)<.22,'Glove rests alongside skirt')
  const point=new Vector3()
  for(let i=0;i<glove.geometry.attributes.position.count;i++){
   glove.getVertexPosition(i,point)
   if(point.y<.1)continue
   body.worldToLocal(glove.localToWorld(point))
   assert.ok(Math.abs(point.x)>.6,'Thumb clears the gold overskirt')
  }
 }
 const gait=new Game()
 gait.keys.add('w')
 for(let i=0;i<90;i++){
  gait.tick(1/60)
  cast(gait,1/60,false)
  for(const glove of [hand,other]){
   const wrist=body.worldToLocal(glove.getWorldPosition(new Vector3()))
   assert.ok(wrist.y<.75,'Relaxed walking arms stay low')
  }
 }
 const grip=new Vector3(),hilt=new Vector3()
 for(const index of [4,8]){
  const previous=[new Quaternion(),new Quaternion()]
  let raised=false,returned=false
  for(let i=0;i<takes[index][1]*60;i++){
   sample(g,index,i/60)
   cast(g,0,false)
   const {draw}=acting(g)
   if(draw===1)raised=true
   if(raised&&draw===0)returned=true
   assert.ok(sheath.visible&&wand.visible)
   near(wand.scale.y,1)
   if(draw<=.63){
    const relative=sheath.worldToLocal(wand.getWorldPosition(hilt))
    near(relative.x,0)
    near(relative.z,0)
    near(wand.quaternion.angleTo(sheath.quaternion),0)
    if(!draw)near(relative.y,-.187)
   }
   if(draw>=.24)near(hand.getWorldPosition(grip).distanceTo(wand.getWorldPosition(hilt)),0)
   for(const [j,glove] of [hand,other].entries()){
    const pose=glove.getWorldQuaternion(new Quaternion())
    if(i)assert.ok(previous[j].angleTo(pose)<.28,'Continuous wrist rotation')
    previous[j].copy(pose)
   }
  }
  assert.ok(raised&&returned,'Complete draw and return in '+takes[index][0])
 }
 // Sample the initial draw and the follow-up spin at gameplay speed.
 function checkSwing(){
  const wand=scene.getObjectByName('Frostblade')
  const hand=scene.getObjectByName('Right glove'),other=scene.getObjectByName('Left glove')
  g.reset()
  g.keys.add('f')
  let minTip=Infinity,maxTip=-Infinity
  for(let i=0;i<108;i++){
   g.tick(1/60)
   cast(g,1/60,false)
   if(acting(g).draw<.24)continue
   near(hand.getWorldPosition(grip).distanceTo(wand.getWorldPosition(hilt)),0)
   if(acting(g).support===1){
    const lower=wand.localToWorld(new Vector3(0,-.216,0))
    near(other.getWorldPosition(grip).distanceTo(lower),0)
   }
   if(i>=36)continue
   const tip=heroine.worldToLocal(wand.localToWorld(new Vector3(0,1,0)))
   minTip=Math.min(minTip,tip.x)
   maxTip=Math.max(maxTip,tip.x)
  }
  assert.ok(maxTip-minTip>1.8,'Broad swing across the body')
 }
 checkSwing()
 function noseAt(time){
  seek(9,time)
  return muzzle.localToWorld(new Vector3(0,-.06,-.445))
 }
 const low=noseAt(1.13)
 // The trail slopes down ahead of Toto. Check the bow relative to his
 // paws and the final sniff against the actual meadow blossoms.
 assert.ok(g.petRunning&&low.y-g.pet.y>.14&&low.y-g.pet.y<.24,'Follow the scent above paw level')
 assert.ok(muzzle.position.y>.54&&muzzle.rotation.x>-.38,'Limit the neck dip on the downhill approach')
 const sniff=noseAt(2.25)
 assert.ok(g.sniff>.9&&flowers.some(f=>sniff.distanceTo(f)<.07),'Reach a blossom without overextending')
 const recall=noseAt(3.87)
 assert.ok(recall.y-ground(recall.x,recall.z)>.44&&!g.roaming,'Lift head for recall')
 near(noseAt(1.13).distanceTo(low),0)
 seek(1,.65)
 assert.deepEqual(stance(),standing,'Seeking back from a sniff restores the standing pose')
 assert.deepEqual(seek(1,3.07),glance,'Scrubbing back restores the glance')
 // Carry the sheathed blade home, then leave it on the wall at move-in.
 g.reset()
 g.reaches.restoreMoonstone()
 cast(g,0,false)
 assert.ok(wand.visible&&sheath.visible&&!g.use())
 g.startCottage()
 g.setClock(g.home.readyAt-1)
 g.tick(1/60)
 cast(g,0,false)
 assert.ok(wand.visible&&sheath.visible,'Keep the sword through construction')
 g.setClock(g.home.readyAt)
 g.tick(1/60)
 cast(g,0,false)
 assert.ok(g.home.moved&&!wand.visible&&!sheath.visible,'The finished cottage takes the sword')
 g.reset()
 assert.deepEqual(render(),start,'Restart restores the initial pose')
 assert.ok(wand.visible&&sheath.visible)
 console.log('Passed all studio clips, face, draw, wrist, sheath, tracking, scrubbing and pose reset')

 // The lips sit at different heights on each face. Their width and
 // curvature should follow the same expressions throughout each clip.
 const idleSmile=seek(0,.24)
 checkEars(head)
 const span=joints=>joints[1].position.x-joints[0].position.x
 const shoulders=span(arms),hips=span(legs)
 cast.customize({...defaultCharacter,gender:1})
 checkEars(head)
 checkSwing()
 for(const [index,time,reference] of [[0,.24,idleSmile],[1,3.07,glance],[2,1.01,smile],[3,.9,roar],[7,.82,wince]]){
  const {lips,open}=seek(index,time)
  assert.equal(open,reference.open)
  for(let i=0;i<lips.length;i+=3){
   near(lips[i],reference.lips[i])
   near(lips[i+1]-lips[1],reference.lips[i+1]-reference.lips[1])
  }
 }
 const count=scene.children.length
 for(const pet of [0,1]){
  const solid={...defaultCharacter,pet,dogPattern:0,catPattern:0,dogCoat:0,catCoat:0,dogMarks:4,catMarks:4}
  cast.customize(solid)
  const {color,position}=muzzle.getObjectByProperty('material',furFinish).geometry.attributes
  const back=companionBody.children.find(m=>m.material===furFinish).geometry.attributes.color
  const plain=color.array.slice(),plainBack=back.array.slice()
  cast.customize({...solid,dogMarks:7,catMarks:7})
  assert.deepEqual(color.array,plain,'Markings are hidden on a solid coat')
  const two={...solid,dogPattern:1,catPattern:1}
  cast.customize(two)
  const marked=color.array.slice()
  assert.notDeepEqual(marked,plain)
  if(!pet){
   assert.deepEqual(back.array,plainBack,'The dog’s back keeps its main color')
   for(let i=0;i<position.count;i++){
    if(plain[i*3]!==marked[i*3])assert.ok(position.getY(i)>.16,'The spot stays on the crown')
   }
  }
  cast.customize({...two,collar:3})
  assert.deepEqual(color.array,marked)
  for(const change of [{catCoat:5,dogCoat:5},{catMarks:7,dogMarks:7}]){
   cast.customize({...two,...change})
   assert.notDeepEqual(color.array,marked)
  }
  cast.customize(solid)
  assert.deepEqual(color.array,plain,'Dye changes are reversible on the same rig')
 }
 assert.equal(costumes.length,2)
 for(const gender of [0,1]){
  const shapes=new Set()
  assert.equal(costumes[gender].length,5)
  for(const cut of costumes[gender].keys()){
   const style=cut%hairstyles[gender].length
   const design={...defaultCharacter,gender,cut,style,hair:cut+1,skin:cut+1,pet:cut%2,glove:cut%3}
   cast.customize(design)
   seek(5,.47)
   checkHair(head)
   checkEars(head)
   shapes.add(body.children.filter(m=>m.isMesh).map(m=>m.geometry.attributes.position.count).join())
   const selected={...design,eyes:3,color:2,collar:4,gear:cut?8:0}
   const blade=scene.getObjectByName('Frostblade')
   cast.customize(selected)
   seek(0,.2)
   if(gender){
    assert.ok(span(arms)>shoulders*1.2&&span(legs)>hips*1.1,'Broad shoulders and stance in each jacket')
    for(const side of ['Left','Right']){
     const glove=scene.getObjectByName(side+' glove')
     checkRestingHand(glove)
     const wrist=body.worldToLocal(glove.getWorldPosition(new Vector3()))
     assert.ok(Math.abs(wrist.x)<span(arms)/2+.22,'Relaxed hands stay close to the jacket')
    }
   }else{
    near(span(arms),shoulders)
    near(span(legs),hips)
   }
   assert.equal(scene.getObjectByName('Frostblade'),blade,'Swatches preserve the rig')
   assert.equal(scene.children.length,count,'No duplicate shadows or sword trails')
   const sheath=scene.getObjectByName('Frostblade sheath')
   const cuff=scene.getObjectByName('Right glove').parent
   for(const part of [blade,sheath,cuff,...legs]){
    assert.ok(part.children.some(m=>m.material===gearFinish),'Gear uses the selected dye')
   }
   assert.equal(gearFinish.color.getHex(),pigment(selected,selected.gear?'gear':'color'))
   g.outfit=1
   cast(g,0,false)
   assert.equal(gearFinish.color.getHex(),selected.gear?pigment(selected,'gear'):outfits[1].color)
   g.outfit=0
   const irises=checkEyes(head,!!gender)
   for(const eye of irises)assert.equal(eye.material.uniforms.irisColor.value.getHex(),pigment(selected,'eyes'))
   seek(0,1.39)
   assert.ok(irises.every(eye=>!eye.visible),'Close both eyes on a blink')
   seek(0,1.7)
   assert.ok(irises.every(eye=>eye.visible),'Reopen both eyes after a blink')
  }
  assert.equal(shapes.size,5,'Each outfit has its own geometry')
 }
 cast.customize(defaultCharacter)
 g.reset()
 render()
 console.log('Passed traveler styles, both companions, ten outfits, gloves and gear dyes')
}

{
 const g=new Game(undefined,studioFlowers())
 assert.deepEqual(g.flowers,flowers,'Sniff uses the same flower positions without building the village')
 const labels=actor=>studioClips(actor).map(([name])=>name)
 assert.deepEqual(labels('hero'),labels('heroine'),'Both travelers can preview the same poses')
 for(const actor of ['heroine','hero']){
  studioSample(g,{actor,index:6,time:.85,detail:'pair'})
  assert.ok(g.jump>0&&g.pet.x>g.pos.x+1,'Leave room beside the traveler for Toto')
  near(g.pet.y,g.pos.y-g.jump)
 }
 assert.ok(labels('toto').includes('Sniff')&&!labels('heroine').includes('Sniff'))
 assert.ok(labels('heroine').includes('Ouch!')&&!labels('toto').includes('Ouch!'))
 assert.ok(labels('dragon').includes('Land')&&!labels('toto').includes('Land'))
 const breath=labels('dragon').indexOf('Fire Breath')
 assert.ok(breath>=0&&breath!==labels('dragon').indexOf('Angry'))
 const seek=time=>studioSample(g,{actor:'dragon',index:breath,time})
 seek(.4)
 assert.ok(g.warning&&!g.fire)
 seek(warningLead+.5)
 assert.ok(g.fire&&!g.warning)
 const attackTime=g.t
 seek(warningLead+breathLength+.2)
 assert.ok(!g.fire&&!g.warning)
 seek(warningLead+.5)
 assert.equal(g.t,attackTime)
 assert.ok(g.fire,'Scrubbing back restores the flame')
 studioSample(g,{actor:'dragon',index:labels('dragon').indexOf('Angry'),time:.5})
 assert.ok(!g.fire,'Angry stays a separate expression')
 const cast=new Scene(),perform=createShopPreview(cast)
 assert.deepEqual(shopkeepers.map(p=>p.name),[...neighbors,...locals,nightClerk].map(p=>p.name))
 const lodge=shopkeepers.filter(p=>p.group==='Innkeeper')
 assert.deepEqual(lodge.map(p=>p.name),['Nell','June'])
 assert.ok(lodge.every(p=>p.clips.some(([name])=>name==='Check in')))
 for(const [shop,person] of shopkeepers.entries()){
  function pose(index,time){
   const shot=studioSample(g,{actor:'shopkeepers',shop,index,time})
   assert.ok(Number.isFinite(perform(g,shot)))
   cast.updateMatrixWorld()
   const actors=[]
   cast.traverseVisible(m=>{
    if(shopkeepers.some(n=>n.name===m.name))actors.push(m.name)
    assert.ok(m.matrixWorld.elements.every(Number.isFinite),person.name)
   })
   assert.deepEqual(actors,[person.name])
   return cast.getObjectByName(person.name).getObjectByName('Head').matrixWorld.toArray()
  }
  const idle=pose(0,.5)
  const head=cast.getObjectByName(person.name).getObjectByName('Head')
  checkEyes(head,['Bram','Lio','Otis','Rowan'].includes(person.name))
  checkHair(head)
  checkEars(head)
  pose(1,.85)
  const member=villageCast[shop]
  const speaker=member.local===undefined?g.neighbors[member.shop]:g.locals[member.local]
  assert.equal(speaker.name,person.name)
  assert.ok(speaker.mouth>0)
  for(const [index,[,duration]] of studioClips('shopkeepers',shop).entries()){
   if(index>=2)pose(index,duration*.5)
  }
  assert.deepEqual(pose(0,.5),idle,'Reset work pose for '+person.name)
 }
 const scene=new Scene(),animate=createMonsters(scene)
 assert.equal(monsters.length,13)
 for(const [monster,entry] of monsters.entries()){
  function pose(index,time){
   const shot=studioSample(g,{actor:'monsters',monster,index,time})
   animate(g)
   scene.updateMatrixWorld()
   const active=scene.children.filter(m=>m.visible&&m.isGroup)
   assert.equal(active.length,entry.id==='flick-flare'?2:1,entry.name)
   scene.traverseVisible(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite),entry.name))
   return [shot,...active.map(m=>m.matrixWorld.toArray())]
  }
  const idle=pose(0,.6)
  if(entry.clips.some(([,,action])=>action==='angry')){
   const model=scene.children.find(m=>m.visible&&m.isGroup)
   const mouth=model.getObjectByName('Resting mouth')
   const coat=model.getObjectByName('Breathing coat')
   for(const index of [0,1,2,3]){
    pose(index,.8)
    assert.ok(mouth.visible)
    assert.equal(mouth.scale.y,index===3?-1:1,entry.name+' flips its smile only when angry')
    if(coat)assert.equal(coat.morphTargetInfluences[0],0)
   }
   if(entry.id==='splasher'||entry.id==='ember'){
    const puff=time=>{
     pose(4,time)
     return coat.morphTargetInfluences[0]
    }
    assert.equal(puff(0),0)
    assert.ok(mouth.visible)
    assert.equal(mouth.scale.y,-1,entry.name+' starts the attack already angry')
    assert.equal(model.getObjectByName('Left eye').scale.y,1,'No blink on the first attack frame')
    assert.ok(puff(1.48)>.98)
    assert.equal(mouth.visible,false)
    assert.ok(puff(1.6)>0)
    assert.equal(puff(2.25),0)
    assert.ok(mouth.visible)
    assert.ok(puff(1.48)>.98)
    pose(0,.6)
    assert.equal(coat.morphTargetInfluences[0],0)
    assert.equal(mouth.scale.y,1)
   }
  }
  if(entry.room||entry.id==='wisp'){
   const models=scene.children.filter(m=>m.visible&&m.isGroup)
   assert.equal(models.map(m=>m.name).join(' & '),entry.name)
   const box=new Box3().setFromObject(models[0],true)
   const size=box.max.y-box.min.y
   if(entry.room===2){
    assert.ok(size>5.8,'Guardians tower over the party')
    const camera=new PerspectiveCamera(55,16/9)
    g.pos.set(shrine,0,9)
    trailCamera(camera,g,false,Infinity,0,0)
    camera.updateMatrixWorld()
    assert.ok(new Vector3(shrine,box.max.y,0).project(camera).y<.85,'Leave headroom for '+entry.name)
    assert.ok(g.pos.clone().project(camera).y>-.85,'Keep the heroine’s feet visible')
    g.pos.z=5
    trailCamera(camera,g,false,Infinity,0,0)
    camera.updateMatrixWorld()
    assert.ok(g.pos.clone().project(camera).y>-.52,'Keep the party clear of the battle prompt')
   }else assert.ok(size<4.4,'Rivals stay smaller than the guardian')
  }
  for(const [index,[label,duration,action]] of studioClips('monsters',monster).entries()){
   const time=label==='Somersault'?3.7:Math.min(1.16,duration)
   const frame=pose(index,time)
   const f=g.reaches.foes.find(f=>f.hp>0)
   if(typeof action==='number'){
    if(f.flying)assert.ok(f.drop)
    else if(f.roller)assert.ok(f.roll.angle>0)
    else if(f.route)assert.ok(f.jet)
    else assert.equal(g.reaches.strike.kind,label.toLowerCase())
   }
   pose(index,duration)
   assert.deepEqual(pose(index,time),frame,entry.name+' · '+label)
  }
  assert.deepEqual(pose(0,.6),idle)
 }
 console.log('Passed character-specific clips, shopkeeper poses, monster attacks and studio seeking')
}

// Find routes from the actual spawn, with closed doors and extra clearance.
// A check starting at each doorstep would miss a shop cut off by a tree.
function routes(){
 const g=new Game(),width=251,step=.2
 const start=225*width+125
 const xy=k=>[(k%width-125)*step,(Math.floor(k/width)-125)*step]
 at(g.pos,xy(start))
 const previous=new Int32Array(width*320).fill(-1)
 previous[start]=start
 const queue=[start],paths=[]
 const targets=sites.map((_,i)=>world(i,0,5.7)).concat(coinSites.flat())
 for(let head=0;head<queue.length;head++){
  const u=queue[head],[x,z]=xy(u)
  targets.forEach(([a,b],i)=>{
   if(paths[i]||Math.hypot(a-x,b-z)>=.18)return
   const path=[]
   for(let k=u;k!==start;k=previous[k])path.push(xy(k))
   paths[i]=path.reverse()
  })
  if(paths.filter(Boolean).length===targets.length)break
  for(const offset of [1,-1,width,-width]){
   const next=u+offset
   if(previous[next]>=0||g.solid(...xy(next),.39))continue
   previous[next]=u
   queue.push(next)
  }
 }
 return paths
}
const paths=routes()
for(const [i,pair] of coinSites.entries()){
 for(const [j,[x,z]] of pair.entries()){
  assert.ok(paths[sites.length+i*2+j],'Every possible coin must be reachable')
  for(const [a,b] of coinSites.slice(i+1).flat())assert.ok(Math.hypot(a-x,b-z)>=9)
 }
}
for(let i=0;i<sites.length;i++){
 const g=new Game(),name=sites[i][3]
 assert.ok(paths[i],name+' must be reachable from the gate')
 g.keys.add('w')
 for(const [x,z] of paths[i]){
  g.yaw=Math.atan2(x-g.pos.x,g.pos.z-z)
  for(let j=0;j<4;j++)g.tick(.05/4.9)
  at(g.pos,[x,z],.005)
 }
 g.yaw=-sites[i][2]
 walk(g,2.16)
 assert.equal(g.room,i,name)
 assert.ok(!g.solid(...world(i,0,0)),name)
}
console.log('Passed gate-to-shop walking routes for all '+sites.length+' cottages')

// Walk from spawn with arrows alone. Allow a little timing error at
// each junction and on the quarter turn, in either direction.
for(const [i,[x,z,,name]] of sites.entries()){
 for(const miss of [-1,1]){
  const hero=new Game()
  walk(hero,(Math.abs(20-z)+miss)/4.9,z>20?'arrowdown':'arrowup')
  walk(hero,.75+miss*.06,x>0?'arrowright':'arrowleft')
  walk(hero,3.3,'arrowup')
  assert.equal(hero.room,i,name)
  assert.equal(hero.objective,null)
  walk(hero,2.6,'arrowdown')
  assert.equal(hero.room,-1)
  assert.equal(room(hero.pet.x,hero.pet.z),-1)
 }
}
{
 const hero=new Game()
 walk(hero,.06,'arrowright')
 walk(hero,.05)
 assert.ok(hero.yaw>0&&hero.yaw<.17,'Keep small steering taps')
}
console.log('Passed arrow-only trips to every cottage and back')

const events=[]
const g=new Game((...args)=>events.push(args))
assert.equal(g.room,-1)
assert.ok(!g.fire&&!g.warning)
assert.equal(g.objective,null)
for(const [x,z] of [...grove,...fruitTrees]){
 for(const step of [-1,1]){
  assert.ok(g.solid(x+step*1.18,z)&&g.solid(x,z+step*1.18),'Tree clearance at '+[x,z])
 }
}
for(const [x,z] of fruitBushes)assert.ok(g.solid(x,z))
for(const [x,z] of [...grove,...lampSites,[clockSite.x,clockSite.z],[boundary.side+1,0],[0,boundary.south+1],[0,-25]])assert.ok(g.solid(x,z))
for(let i=0;i<sites.length;i++){
 const [,,yaw,name]=sites[i]
 const door=world(i,0,3)
 if(i===5)walk(g,7) // Let Bram finish his grocery delivery.
 moveTo(g,...world(i,0,5.7))
 g.yaw=-yaw
 assert.equal(g.room,-1)
 assert.ok(!g.solid(g.pos.x,g.pos.z))
 assert.ok(g.solid(...door),'Closed door at '+name)
 walk(g,2.24,'w')
 assert.equal(g.room,i)
 assert.equal(g.cast(),false,'No outdoor magic in a cottage')
 assert.equal(room(g.pet.x,g.pet.z),i)
 assert.equal(g.solid(...world(i,0,-2.21)),i===5)
 assert.equal(g.open[i],1)
 assert.ok(!g.solid(...door))
 assert.ok(g.solid(...door,.16,true),'Camera threshold at '+name)
 for(const [x,z] of [[2.4,.7],[-2.5,.5],[1.7,3],[-.89,2]])assert.ok(g.solid(...world(i,x,z)))
 assert.ok(events.some(([type,msg])=>type==='door'&&msg===name))
 assert.ok(events.some(([type,msg])=>type==='info'&&msg===name))
 near(g.pos.y,ground(g.pos.x,g.pos.z))
 near(g.pet.y,g.pos.y)
 assert.equal(g.objective,null)
 assert.ok(!g.prompt||g.neighbor)
 assert.equal(g.leap(),false)
 assert.equal(g.use(),false)
 assert.equal(g.bomb(),false)
 g.target.copy(g.pos)
 g.attackAt=g.t+.08
 g.hurt=false
 g.hp=100
 walk(g,.2)
 assert.ok(!g.fire,'The dragon cannot aim into '+name)
 assert.equal(g.hp,100,'Fire must not hurt a player inside '+name)
 walk(g,2.55,'s')
 assert.equal(g.room,-1)
 assert.equal(room(g.pet.x,g.pet.z),-1)
 walk(g,1.5)
 assert.equal(g.open[i],0)
}
assert.equal(g.potions,0)
console.log('Passed all door round trips, Toto following, furniture collisions and shelter')

// The perimeter has no bypass, including during a sprint or a leap.
{
 const hero=new Game()
 for(let x=-23;x<=23;x+=.1){
  assert.ok(hero.solid(x,boundary.north))
  assert.ok(hero.solid(x,boundary.south))
 }
 for(let z=-22;z<=boundary.south;z+=.1)for(const side of [-1,1])assert.ok(hero.solid(side*boundary.side,z))
 moveTo(hero,gate.x,gate.z+2)
 hero.leap(10)
 walk(hero,.7,'w','shift')
 assert.ok(!hero.reaches.active&&hero.pos.z>gate.z+.69)
 hero.count=3
 assert.ok(hero.solid(gate.x+1.3,gate.z))
 walk(hero,.25,'w')
 assert.equal(hero.reaches.chamber,0)
 go(hero,door)
 assert.ok(!hero.reaches.active&&!hero.done)
 hero.yaw=0
 walk(hero,.63,'w')
 assert.equal(hero.reaches.chamber,0)
 hero.reaches.travel(hero,1)
 assert.ok(hero.solid(origin,entrance.z))
 hero.reaches.lit=3
 assert.ok(!hero.solid(origin,entrance.z))
}

function backtrack(hero){
 for(const room of [2,1,0]){
  assert.equal(hero.reaches.chamber,room)
  assert.equal(hero.objective,door)
  go(hero,door)
 }
 assert.ok(!hero.reaches.temple)
}

function faceTarget(hero,target){
 hero.face=Math.atan2(hero.pos.x-target.x,hero.pos.z-target.z)
}
assert.equal(new Set(puzzles.flat().map(p=>p.kind)).size,8,'Every wing has a unique puzzle')
function solveWings(hero){
 const r=hero.reaches
 assert.ok(r.cleared&&!r.onward)
 for(const room of r.area%2?[4,3]:[3,4]){
  assert.ok(!r.onward)
  const west=room===3
  function checkArrival(){
   for(const p of [hero.pos,hero.pet]){
    assert.ok(!hero.solid(p.x,p.z),r.chamberName+' doorway must clear the puzzle')
   }
  }
  function cross(left){
   hero.yaw=0
   moveTo(hero,shrine+(left?-7.3:7.3),0)
   walk(hero,.42,left?'a':'d')
   checkArrival()
  }
  cross(west)
  if(!west){
   assert.equal(r.chamber,6)
   assert.ok(!r.onward)
   solveMixed(hero,false)
   r.crossDoor(hero,0)
   checkArrival()
  }
  assert.equal(r.chamber,room)
  const p=r.wing
  if(p.kind==='path'){
   const route=[6,3,0,1,4,7,8,5,2]
   for(const i of [p.start,p.end,...route]){
    const v=p.pads[i]
    moveTo(hero,v.x,v.z)
    hero.tick(1/60)
   }
  }else if(p.kind==='echo'){
   go(hero,p.pads[3])
   walk(hero,p.song.length*.74+.1)
   for(const j of p.song)go(hero,p.pads[j])
  }else if(p.kind==='pairs'){
   go(hero,p.pads[0])
   go(hero,p.pads[1])
   walk(hero,1.4)
   assert.equal(p.first,null)
   assert.ok(!p.turns.some(Boolean))
   for(const j of [0,6,1,4,2,7,3,5])go(hero,p.pads[j])
  }else if(p.kind==='balance'){
   for(const j of [1,4])go(hero,p.pads[j])
  }else if(p.kind==='ice'){
   for(const j of [0,1,2,1,2,3,0]){
    go(hero,p.pads[j])
    walk(hero,.62)
   }
  }else if(p.kind==='wind'){
   moveTo(hero,shrine,-5.3)
   hero.tick(.01)
   assert.ok(!p.solved,'Walking around the rails does not count')
   moveTo(hero,shrine,5.5)
   hero.tick(.01)
   while(!blowing(hero.t+.02,0))hero.tick(.01)
   moveTo(hero,shrine,3)
   walk(hero,.62)
   assert.ok(hero.pos.z>5)
   for(let j=0;j<3;j++){
    while(blowing(hero.t,j)||blowing(hero.t+.81,j))hero.tick(.01)
    walk(hero,(hero.pos.z-gusts[j]+1.22)/4.9,'w')
   }
   walk(hero,.34,'w')
  }else{
   const goal=[2,1,2,0,0,0,0,3,0]
   const taps=p.kind==='dial'?[1,3,0]:goal.map((n,j)=>(n-p.turns[j]+4)%4)
   taps.forEach((n,j)=>{for(let k=0;k<n;k++)go(hero,p.pads[j])})
  }
  assert.ok(p.solved,p.name)
  assert.equal(r.onward,west)
  if(west){
   r.crossDoor(hero,0)
   assert.equal(r.chamber,5)
   checkArrival()
   solveMixed(hero,true)
  }
  r.crossDoor(hero,2)
  checkArrival()
  assert.equal(r.chamber,west?3:6)
  cross(!west)
  assert.equal(r.chamber,0)
 }
 assert.equal(r.sealCount,3)
}
function trials(hero){
 const r=hero.reaches,plates=r.plates
 assert.equal(r.chamber,0)
 go(hero,innerGate)
 assert.equal(r.chamber,0)
 const step=v=>{moveTo(hero,v.x,v.z);hero.tick(1/60)}
 if(r.area===0){
  step(plates[2])
  assert.ok(!r.trial.lights.some(Boolean))
  for(const v of plates)step(v)
 }else if(r.area===1){
  go(hero,plates[0])
  assert.deepEqual(r.trial.lights,[true,false,false])
  go(hero,plates[2])
 }else if(r.area===2){
  go(hero,plates[0])
  assert.ok(!r.onward)
  for(const j of [1,2,1,0])go(hero,plates[j])
 }else{
  for(const v of plates){
   step(v)
   assert.ok(!r.onward)
   assert.ok(hero.leap())
   walk(hero,.86)
  }
 }
 solveWings(hero)
 assert.ok(r.onward)
 moveTo(hero,shrine,-7)
 walk(hero,.46,'w')
 assert.equal(r.chamber,1)
 go(hero,innerGate)
 assert.equal(r.chamber,1)
 assert.deepEqual(r.foes.map(f=>f.hp),[[1,1],[2],[2],[3]][r.area])
 const attacks=new Set()
 for(let j=0;j<1200&&!r.onward;j++){
  // Space out hits so the rival has time to demonstrate each attack.
  if(hero.t>=hero.swing+5){
   const target=r.nearest(hero.pos)
   if(hero.pos.distanceTo(target.pos)>10)moveTo(hero,target.pos.x,target.pos.z+1)
   faceTarget(hero,target.pos)
   assert.ok(hero.use())
  }
  if(r.strike){
   attacks.add(r.strike.kind)
   if(r.strike.at-hero.t<.43)hero.leap()
  }
  hero.tick(1/60)
 }
 assert.ok(r.onward)
 assert.ok(attacks.has(['circle','cross','ring','cross'][r.area]))
 if(r.area===3)assert.ok(attacks.has('ring'))
 go(hero,innerGate)
 assert.equal(r.chamber,2)
}

function victory(hero){
 const r=hero.reaches
 if(!r.chamber)trials(hero)
 assert.ok(r.chamber===2&&r.boss.hp)
 const patterns=new Set()
 for(let i=0;i<r.boss.max*330&&r.boss.hp;i++){
  if(hero.t>=hero.swing+5&&hero.objective.distanceTo(hero.pos)<10){
   faceTarget(hero,r.boss.pos)
   hero.use()
  }
  const s=r.strike
  hero.keys.clear()
  if(s){
   patterns.add(s.kind)
   if(s.at-hero.t<.45)hero.leap()
  }
  hero.tick(1/60)
 }
 assert.equal(r.boss.hp,0)
 assert.ok(patterns.has(['circle','ring','cross','ring'][r.area]))
 hero.keys.clear()
}
function go(hero,v){
 moveTo(hero,v.x,v.z)
 hero.interact()
}
function besideAwning(box){
 const gap=box.z-box.d/2-(awning.z+awning.d/2)
 assert.ok(gap>=0&&gap<.14,'The load should stop just short of the awning')
}
function collect(hero,i){
 const c=chests[i]
 if(i!==roof)assert.equal(room(c.x,c.z),-1)
 if(i===roof){
  const [bottom,top,step]=hero.crates
  assert.equal(hero.crates.length,3)
  for(const box of hero.crates)assert.deepEqual([box.w,box.d,box.h],[bottom.w,bottom.d,bottom.h])
  moveTo(hero,bottom.x,bottom.z+2.25)
  hero.yaw=0
  walk(hero,.65,'w')
  assert.equal(hero.near,undefined)
  for(const box of hero.crates){
   const original=box.z
   assert.equal(hero.prompt,'Lift crate')
   hero.interact()
   assert.equal(hero.leap(),false)
   assert.equal(hero.use(),false)
   assert.match(hero.prompt,/Place crate/)
   walk(hero,.4,'w')
   assert.ok(hero.crateGrip.lift>0&&hero.crateGrip.lift<.46)
   assert.equal(box.z,original,'Lift before carrying')
   walk(hero,.6,'w')
   if(box!==bottom)walk(hero,.715,'a')
   assert.equal(hero.crateGrip.lift,.46)
   const midway=box.z
   assert.ok(midway>yard.north&&midway<original)
   assert.ok(hero.solid(box.x,box.z))
   walk(hero,.4)
   assert.equal(box.z,midway,'No movement while holding still')
   walk(hero,.28,'s')
   assert.ok(box.z>midway&&box.z<original)
   hero.interact()
   const stopped=box.z
   walk(hero,.15)
   assert.ok(hero.crateGrip.lift>0&&hero.crateGrip.lift<.46)
   walk(hero,.45)
   assert.equal(box.z,stopped)
   assert.equal(hero.crateGrip,null)
   hero.interact()
   walk(hero,2.6,'arrowup')
   if(box===top){
    assert.equal(hero.prompt,'Stack crate')
    hero.interact()
    walk(hero,.4)
    assert.ok(top.y+hero.crateGrip.lift>bottom.y+top.h)
    walk(hero,.75)
    assert.equal(hero.prompt,'Lift top crate')
    assert.equal(top.base,bottom)
    near(top.y,bottom.y+top.h)
    assert.equal(stepAt(bottom.x,bottom.z,0,hero.crates),top)
   }else{
    assert.match(hero.prompt,/Place crate/)
    hero.interact()
    walk(hero,.6)
    assert.equal(hero.prompt,'Lift crate')
   }
   assert.equal(hero.crateGrip,null)
   besideAwning(box)
   assert.ok(!hero.solid(box.x,original),'The box vacated its old footprint')
   assert.equal(hero.near,undefined)
   if(box!==step){
    walk(hero,.92,'s')
    walk(hero,box===bottom?.4:.79,'d')
   }
  }
  for(const [next,key,time] of [[step,'w',.58],[top,'a',.40],[awning,'w',.63],[tiles,'a',.62]]){
   assert.ok(hero.leap())
   walk(hero,time,key)
   walk(hero,.5)
   assert.equal(stepAt(hero.pos.x,hero.pos.z,0,hero.crates),next)
   assert.equal(hero.pos.y,next===tiles?tileHeight(hero.pos.x,hero.pos.z):next.y)
   assert.equal(hero.room,-1)
  }
  walk(hero,1.2,'a')
 }else if(i===vault){
  moveTo(hero,court.x-1.5,court.z)
  hero.yaw=Math.PI/2
  assert.equal(hero.prompt,'Move obelisk')
  assert.equal(hero.near,undefined)
  hero.interact()
  walk(hero,slideSeconds/2)
  assert.ok(Math.abs(statueSlide(hero)-.5)<.01)
  assert.ok(hero.solid(court.x+.3,court.z))
  hero.interact()
  assert.equal(hero.opened[i],false)
  walk(hero,slideSeconds/2+.05)
  assert.ok(hero.solid(c.x,c.z+court.width/2))
  assert.ok(hero.solid(court.x+court.length,c.z))
  walk(hero,.6,'w')
  assert.ok(hero.pos.y<court.y&&hero.pos.y>c.y)
  assert.equal(hero.near,undefined)
  walk(hero,.43,'w')
  assert.equal(hero.pos.y,c.y)
  assert.ok(hero.pet.y<court.y)
 }else moveTo(hero,c.x,c.z+1.42)
 assert.equal(hero.prompt,'Open chest')
 hero.interact()
 hero.interact()
 assert.equal(hero.count,i)
 walk(hero,.35)
 assert.equal(hero.lid[i],1)
 assert.equal(hero.collected[i],true)
 assert.ok(hero.t-hero.collectedAt[i]<.065)
 hero.interact()
 assert.equal(hero.count,i+1)
 assert.equal(hero.near,undefined)
 if(i===vault){
  walk(hero,1.12,'s')
  assert.ok(hero.pos.x<court.x&&hero.pet.x<court.x)
  assert.equal(hero.pos.y,ground(hero.pos.x,hero.pos.z))
  assert.equal(hero.prompt,'')
  assert.equal(statueSlide(hero),1)
 }
}
{
 // Exercise every exposed face in the center of the yard, even when the
 // camera is turned. A nearby crate must block a lift through its boards.
 for(const i of [0,1,2])for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const g=new Game(undefined,[],true)
  const box=g.crates[i]
  box.x=17.7
  box.z=-6.9
  g.crates.filter(b=>b!==box).forEach((b,k)=>{b.x=yard.left+4*k;b.z=0})
  moveTo(g,box.x+nx*1.8,box.z+nz*1.8)
  g.yaw=Math.PI/2
  assert.equal(g.prompt,'Lift crate')
  g.interact()
  assert.deepEqual([g.crateGrip.nx,g.crateGrip.nz],[nx,nz])
  walk(g,.6)
  const x=box.x
  walk(g,.18,'w')
  assert.ok(box.x>x)
  near(g.pos.x-box.x,nx*(box.w/2+.84))
  near(g.pos.z-box.z,nz*(box.d/2+.84))
  g.interact()
  walk(g,.65)
  assert.equal(g.crateGrip,null)
  assert.equal(g.prompt,'Lift crate')
 }
 // Turn each load through a full circle, releasing and lifting at each stop.
 for(const i of [0,1,2]){
  const g=new Game(undefined,[],true),box=g.crates[i]
  const x=17.45,z=-5.28,offset=box.d/2+.84
  g.crates.filter(b=>b!==box).forEach((b,k)=>{b.x=15.5+4*k;b.z=0})
  Object.assign(box,{x,z:z-offset})
  moveTo(g,x,z)
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
   assert.equal(g.prompt,'Lift crate')
   g.interact()
   walk(g,.6)
   assert.ok(turnDelivery(g))
   walk(g,.21)
   assert.ok(g.crateGrip.turn)
   assert.ok(!g.solid(x,z))
   g.interact() // Put it down as soon as the turn finishes.
   walk(g,.86)
   assert.equal(g.crateGrip,null)
   near(g.pos.x,x)
   near(g.pos.z,z)
   near(box.x,x+dx*offset)
   near(box.z,z+dz*offset)
   assert.ok(g.solid(box.x+dx*.96,box.z+dz*.96))
   assert.ok(!g.solid(box.x+dz*.96,box.z+dx*.96,0))
  }
 }
 {
  const notices=[]
  const g=new Game((...event)=>notices.push(event),[],true),[tall,,low]=g.crates
  moveTo(g,tall.x,tall.z+1.82)
  g.interact()
  walk(g,.6)
  assert.ok(!turnDelivery(g),'The neighboring load and shop block both arcs')
  assert.equal(notices.at(-1)[2],'crate')
  assert.deepEqual(g.crates,crates)
  g.interact()
  walk(g,.6)
  moveTo(g,low.x,low.z+1.82)
  g.interact()
  walk(g,1,'s')
  assert.ok(low.z>crates[1].z,'A newly lifted crate can move back from its starting spot')
  walk(g,(low.z+14.25)/2.7,'w')
  walk(g,1.2,'a')
  g.interact()
  walk(g,.6)
  near(low.z,-14.25,.03)
  assert.ok(Math.abs(low.x-awning.x)<.5&&low.z+low.d/2<awning.z-awning.d/2)
  assert.equal(g.prompt,'Lift crate','The far side of the awning can be used too')
  assert.ok(g.solid(low.x,low.z))
 }
 // A stack can be undone from any open side, then rebuilt without
 // moving the bottom crate. The last crate stays a separate step.
 for(const [nx,nz] of [[0,1],[1,0],[0,-1],[-1,0]]){
  const g=new Game(undefined,[],true),[top,base,last]=g.crates
  Object.assign(base,{x:0,z:14,y:ground(0,14)+base.h})
  Object.assign(top,{x:nx*2,z:14+nz*2,y:ground(nx*2,14+nz*2)+top.h})
  moveTo(g,3.75*nx,14+3.75*nz)
  g.interact()
  walk(g,.6)
  assert.equal(g.prompt,'Stack crate')
  g.interact()
  walk(g,1.2)
  assert.equal(g.prompt,'Lift top crate')
  assert.equal(top.base,base)
  assert.equal(stepAt(0,14,0,g.crates),top)
  g.interact()
  walk(g,1.2)
  assert.equal(g.crateGrip.box,top)
  assert.equal(top.base,null)
  assert.equal(stepAt(0,14,0,g.crates),base)
  assert.equal(g.prompt,'Stack crate')
  g.interact()
  walk(g,1.2)
  Object.assign(last,{x:nx*2,z:14+nz*2})
  moveTo(g,3.75*nx,14+3.75*nz)
  g.interact()
  walk(g,.6)
  assert.match(g.prompt,/Place crate/)
  g.interact()
  walk(g,.6)
  assert.equal(last.base,null)
 }
 // The lane bends and slopes beyond the old yard. A crate can travel
 // along it, stop there, and be picked up again from another side.
 {
  const g=new Game(undefined,[],true),box=g.crates[2]
  moveTo(g,box.x,box.z+1.82)
  g.interact()
  walk(g,.6)
  walk(g,(laneX-box.x)/2.7,'d')
  near(box.x,laneX,.03)
  walk(g,3,'s')
  assert.ok(box.z>yard.south+3)
  g.interact()
  walk(g,.6)
  assert.ok(g.solid(box.x,box.z))
  assert.equal(g.prompt,'Lift crate')
  moveTo(g,box.x-1.72,box.z)
  g.interact()
  walk(g,1.2,'w')
  assert.ok(g.crateGrip)
  assert.ok(turnDelivery(g))
  walk(g,.5)
  g.interact()
  walk(g,.6)
  assert.ok(g.solid(box.x,box.z))
  assert.equal(g.prompt,'Lift crate')
  // Stop at a real obstruction without losing the ability to lift it again.
  g.interact()
  walk(g,3,'a')
  assert.ok(!g.solid(g.pos.x,g.pos.z))
  g.interact()
  walk(g,.6)
  assert.ok(g.solid(box.x,box.z))
  assert.equal(g.prompt,'Lift crate')
 }
 {
  const g=new Game(undefined,[],true),box=g.crates[0]
  Object.assign(box,{x:0,z:14,y:ground(0,14)+box.h})
  moveTo(g,0,15.82)
  g.interact()
  walk(g,.6)
  assert.ok(turnDelivery(g))
  walk(g,.15)
  g.reaches.visited[1]=true
  assert.ok(g.fastTravel(1)&&g.fastTravel(0))
  assert.equal(g.crateGrip,null)
  near(box.yaw,-Math.PI/2)
  assert.ok(g.solid(box.x,box.z))
 }
 const daytime=new Game(undefined,[],true)
 daytime.setClock(new Date().setHours(12,0,0,0))
 const grass=chests[0]
 for(const dx of [-.64,.64])for(const dz of [-.43,.43]){
  assert.equal(ground(grass.x+dx,grass.z+dz),grass.y,'Level ground under the grove chest')
 }
 assert.equal(gate.x,clockSite.x)
 assert.ok(gate.x-trailheads[0].x>=10)
 const [first,middle,last]=daytime.crates
 moveTo(daytime,7.5,-1.5)
 daytime.yaw=0
 walk(daytime,1.7,'d')
 assert.equal(daytime.prompt,'Lift crate')
 assert.ok(Math.abs(daytime.pos.x-first.x)<.2)
 walk(daytime,.79,'d')
 assert.ok(Math.abs(daytime.pos.x-last.x)<.2)
 assert.equal(daytime.prompt,'Lift crate')
 const x=last.x
 daytime.interact()
 walk(daytime,1,'arrowright')
 assert.ok(last.x>x+.7)
 walk(daytime,.47,'a')
 assert.ok(Math.abs(last.x-x)<.08)
 walk(daytime,.9,'arrowleft')
 assert.ok(last.x-middle.x>(last.w+middle.w)/2,'Crates never overlap')
 walk(daytime,2,'w')
 walk(daytime,.72,'a')
 const wait=daytime.pet.clone()
 assert.ok(wait.distanceTo(daytime.pos)>4.6)
 for(let i=0;i<300;i++){
  daytime.tick(1/60)
  assert.ok(wait.distanceTo(daytime.pet)<.01,'Toto waits outside the yard without snapping back')
 }
 assert.equal(daytime.petRunning,false)
 daytime.interact()
 walk(daytime,.6)
 assert.ok(daytime.pet.distanceTo(wait)<.01)
 walk(daytime,.4,'d') // Leave through the space vacated by the last crate.
 walk(daytime,2,'s')
 assert.equal(daytime.watchSpot,null)
 assert.ok(daytime.pet.distanceTo(daytime.pos)<4.6)
 for(let z=-13;z<=11;z+=.25)assert.ok(!daytime.solid(laneX,z),'Clear residential lane at '+z)
 const ledge=chests[roof]
 moveTo(daytime,ledge.x,ledge.z+.7)
 assert.equal(daytime.room,3)
 assert.equal(daytime.supportAt(daytime.pos.x,daytime.pos.z),undefined)
 assert.equal(daytime.near,undefined,'Chest cannot be opened from the shop below')
 const afterHours=new Game(undefined,[],true)
 afterHours.setClock(new Date().setHours(22,0,0,0))
 assert.ok(afterHours.closed)
 moveTo(afterHours,ledge.x,ledge.z-1.3)
 assert.equal(afterHours.near,undefined)
 assert.equal(afterHours.solid(ledge.x,ledge.z),true)
 for(let i=0;i<chests.length;i++)collect(afterHours,i)
 assert.equal(afterHours.count,3)
 // Walking back down must clear the awning and the stacked crates.
 walk(afterHours,.84,'d')
 walk(afterHours,2.2,'s')
 assert.ok(afterHours.pos.z>crates[0].z+1)
 assert.equal(afterHours.jump,0)
 assert.equal(afterHours.pos.y,ground(afterHours.pos.x,afterHours.pos.z))
 assert.ok(!stepAt(afterHours.pet.x,afterHours.pet.z,0,afterHours.crates))
 afterHours.reset()
 assert.deepEqual(afterHours.crates,crates)
 for(const box of afterHours.crates.slice(0,2).reverse()){
  moveTo(afterHours,box.x,box.z+2.2)
  afterHours.interact()
  walk(afterHours,2.4,'arrowup')
  afterHours.interact()
  walk(afterHours,.6)
  besideAwning(box)
  assert.equal(afterHours.prompt,'Lift crate')
  afterHours.interact()
  walk(afterHours,4,'arrowdown')
  assert.ok(box.z>yard.south,'A parked crate can be carried past the loading yard')
  walk(afterHours,4,'w')
  afterHours.interact()
  walk(afterHours,.6)
  besideAwning(box)
 }
 assert.equal(afterHours.solid(keeps[0].x,keeps[0].z),false)
 console.log('Passed nighttime sunstones, obelisk stairs, rooftop access and descent')
}
// Jump straight off either exposed roof edge without using the awning.
for(const [offset,key] of [[1.3,'w'],[-2.8,'a']]){
 const hero=new Game(undefined,[],true)
 moveTo(hero,tiles.x+offset,tiles.z)
 hero.pos.y=tileHeight(hero.pos.x,hero.pos.z)
 hero.yaw=0
 hero.leap()
 walk(hero,.54,key)
 walk(hero,1.2)
 assert.ok(key==='w'?hero.pos.z<tiles.z-tiles.d/2-.31:hero.pos.x<tiles.x-tiles.w/2-.31)
 assert.equal(hero.jump,0)
 near(hero.pos.y,hero.groundAt(hero.pos.x,hero.pos.z))
 assert.equal(hero.room,-1)
}
function walkToTrail(hero){
 const r=hero.reaches,v=r.trailhead
 assert.ok(!r.temple&&!r.road&&r.trailOpen)
 assert.equal(hero.objective,v)
 assert.equal(hero.pos.x,r.area?entrance.x:gate.x)
 assert.equal(r.crossed[r.area],false)
 assert.equal(hero.fastTravel(r.area+1),false)
 hero.yaw=0
 const dx=v.x-hero.pos.x
 walk(hero,Math.abs(dx)/4.9,dx<0?'a':'d')
 assert.ok(Math.abs(hero.pos.x-v.x)<.15)
 walk(hero,.64,'w')
 assert.equal(r.road,crossings[r.area])
 assert.ok(hero.pos.z>landing.z-.7)
 const position=hero.pos.clone()
 hero.interact()
 assert.deepEqual(hero.pos,position)
 assert.equal(hero.yaw,0)
}
function quest(run){
 for(let i=0;i<3;i++){
  assert.ok(!chests.includes(run.objective))
  collect(run,i)
 }
 moveTo(run,0,20)
 assert.equal(run.count,3)
 assert.equal(run.objective,gate)
 go(run,destination)
 assert.equal(run.prompt,'')
 assert.ok(!run.done)
 go(run,gate)
 const startingHealth=run.hp
 victory(run)
 assert.equal(run.objective,door)
 assert.equal(run.ring,run.t)
 moveTo(run,door.x,door.z-1)
 run.yaw=Math.PI
 assert.equal(run.prompt,'Flick & Flare')
 walk(run,.21,'arrowup')
 assert.equal(run.reaches.chamber,1)
 assert.equal(run.objective,door)
 go(run,door)
 assert.equal(run.reaches.chamber,0)
 go(run,door)
 walkToTrail(run)
 assert.equal(run.reaches.road,crossings[0])
 assert.equal(run.objective,farBank)
 assert.ok(run.done&&!run.fire&&!run.warning)
 assert.ok(run.opened.every(Boolean))
 assert.ok(run.lid.every(n=>n===1))
 assert.equal(run.hp,startingHealth,'A clean victory and the bell preserve current hearts')
}
const run=new Game()
moveTo(run,destination.x,destination.z)
assert.equal(run.prompt,'')
run.interact()
assert.ok(!run.done)
run.reset()
quest(run)
assert.equal(run.potions,0)
assert.equal(g.count,0,'Chests belong to their own game')
assert.equal(run.objective,farBank)
walk(run,.15,'s')
assert.equal(run.objective,trailheads[0])
const rang=run.ring
walk(run,8)
go(run,destination)
assert.equal(run.prompt,'')
assert.equal(run.ring,rang)
assert.ok(!run.warning&&!run.fire&&run.hp===100)

// A full restart must also clear the companion, pickups, timers and controls.
g.resetPosition()
quest(g)
assert.equal(events.filter(([type])=>type==='bell').length,1)
assert.equal(g.objective,farBank)
walk(g,.15,'s')
assert.equal(g.objective,trailheads[0])
g.journal=true
g.keys.add('w')
g.touchF=.3
g.touchR=.9
g.reset()
assert.ok(g.pickups.every(p=>!p.taken))
assert.deepEqual({...g,coinGroups:null},{...new Game(g.event),coinGroups:null})
console.log('Passed chest progression, bell, post-quest exploration, independent games and full restart')

// Verify a continuous walking route to each discovery while the gate and
// shortcut are still closed. Sample positions with extra shoulder clearance.
for(let area=0;area<4;area++){
 const hero=new Game(),r=hero.reaches
 if(area){
  r.travel(hero,area)
  assert.ok(!r.discovered(entrance)&&r.discovered(exit))
  assert.ok(r.trail.filter(Boolean).length<300)
 }
 if(r.trailhead){
  const v=r.trailhead
  assert.ok(hero.solid(v.x,v.z))
  moveTo(hero,v.x,v.z+1)
  assert.match(hero.prompt,/Defeat/)
  hero.interact()
  walk(hero,.4,'w')
  assert.ok(!r.road&&!r.temple&&hero.pos.z>v.z)
  assert.equal(r.crossed[area],false)
  if(area)r.travel(hero,area)
  else hero.resetPosition()
 }
 const targets=[[keeps[0]],blooms,r.wisps.map(f=>f.pos),beacons][area]
 const coins=area?coinRoutes[area].flat().map(([x,z])=>({x:origin+x,z})):[]
 const pending=new Set([...targets,keeps[area],...coins])
 const queue=[[hero.pos.x,hero.pos.z]],seen=new Set()
 for(let k=0;k<queue.length&&pending.size;k++){
  const [x,z]=queue[k]
  for(const v of pending)if(v.x===x&&v.z===z)pending.delete(v)
  for(const [a,b] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){
   const key=a+','+b
   if(seen.has(key)||hero.solid(a,b,.42)||hero.solid((a+x)/2,(b+z)/2,.42))continue
   seen.add(key)
   queue.push([a,b])
  }
 }
 assert.equal(pending.size,0,r.title+' must have routes to all discoveries')
 const star=keeps[area],stock=hero.potions
 moveTo(hero,star.x,star.z)
 walk(hero,.1)
 assert.ok(r.found[area])
 assert.equal(hero.potions,stock)
 assert.equal(hero.passage,null)
 if(!area)continue
 const [x,z]=islands[area].at(-1)
 assert.ok(hero.solid(origin+x,z))
 moveTo(hero,origin,-20)
 hero.interact()
 walk(hero,.6,'w')
 assert.ok(!r.temple&&hero.pos.z>entrance.z)
 for(const v of targets){
  assert.equal(hero.passage,null)
  moveTo(hero,v.x,v.z)
  if(area===2){
   assert.ok(hero.cast())
   walk(hero,5.1)
  }else hero.interact()
 }
 assert.ok(r.ready&&!hero.solid(origin+x,z))
 assert.deepEqual(hero.passage,{area,temple:true})
}
console.log('Passed regional routes, hidden stars, locked entrances and return shortcuts')

// Cross the actual bridge decks with normal movement, including a detour
// to the resting spring. Walk the reverse route after claiming the Moonstone.
const itineraries=[
 [[0,18],[0,6],[-12,6],[-12,-6],[-12,6],[0,6],[12,6],[12,-6],[0,-6],[0,-18]],
 [[0,18],[-12,18],[-12,6],[-12,-6],[0,-6],[0,6],[12,6],[0,6],[0,-6],[12,-6],[12,-18],[0,-18]],
 [[0,18],[-12,18],[-12,6],[0,6],[0,-6],[12,-6],[12,-18],[0,-18]]
]
function crossRoad(hero,index,back=false){
 const r=hero.reaches
 const departureTrack=back?index+2:index+1
 assert.equal(r.musicTrack,departureTrack)
 assert.equal(r.road,crossings[index])
 assert.equal(hero.passage,null)
 assert.equal(hero.objective,back?landing:farBank)
 assert.equal(r.discovered(farBank),back)
 assert.ok(r.discovered(landing))
 if(index===1)assert.equal(hero.solid(origin+6,-18),!back)
 assert.equal(r.crossed[index],true)
 assert.equal(r.visited[index+1],back)
 assert.equal(worldChart(hero).match(/You are here/g).length,1)
 assert.ok(hero.solid(origin+6,0))
 const path=itineraries[index].slice()
 if(back)path.reverse()
 hero.yaw=0
 for(const [x,z] of path){
  const dx=origin+x-hero.pos.x,dz=z-hero.pos.z
  walk(hero,Math.hypot(dx,dz)/4.9,Math.abs(dx)>1?dx>0?'d':'a':dz>0?'s':'w')
  at(hero.pos,[origin+x,z],.1)
  if(index===1&&!back&&x===-12&&z===-6){
   assert.deepEqual(r.sprouted,[true,false])
   assert.ok(hero.solid(origin+6,-18))
  }
  assert.equal(r.road,crossings[index])
  assert.equal(r.musicTrack,departureTrack,`${r.title} at ${x},${z}`)
 }
 assert.ok(r.rested[index])
 assert.ok(r.discovered(farBank)&&r.discovered(landing))
 if(index===1)assert.ok(!hero.solid(origin+6,-18))
 walk(hero,back?(landing.z-18)/4.9+.12:.65,back?'s':'w')
 assert.ok(!r.road&&!r.temple)
 assert.equal(r.area,back?index:index+1)
 assert.equal(r.musicTrack,r.area+1)
 assert.ok(r.visited[index+1])
}

// Starting on a crossing and turning back to the same bank keeps its theme.
for(const index of crossings.keys())for(const north of [false,true]){
 const hero=new Game(),r=hero.reaches
 r.travel(hero,index,{road:true,north})
 const from=north?index+1:index
 assert.equal(r.musicTrack,from+1)
 hero.yaw=0
 walk(hero,north?.65:(landing.z-18)/4.9+.12,north?'w':'s')
 assert.ok(!r.road)
 assert.equal(r.area,from)
 assert.equal(r.musicTrack,from+1)
}

// The initial approach, temple exit and returning bridge stay quiet through
// complete patrols, even once shortcuts are open.
for(const area of [1,2,3]){
 const g=new Game(),r=g.reaches
 r.travel(g,area)
 const entries=[g.pos.clone(),entrance.clone()]
 entries[1].z=-19
 if(r.trailhead)entries.push(r.trailhead)
 for(const point of entries){
  g.pos.copy(point)
  for(let tick=0;tick<900;tick++){
   g.tick(1/30)
   for(const f of r.foes){
    assert.ok(!r.nearArrival(f.pos.x,f.pos.z,8.2))
    assert.ok(!f.alert&&!f.jet&&!f.drop)
   }
  }
  assert.equal(g.hp,100)
 }
}
{
 const g=new Game(),r=g.reaches
 r.travel(g,1)
 const f=r.flyers[0]
 f.yaw=0
 f.next=3
 moveTo(g,f.pos.x,f.pos.z+6)
 walk(g,1)
 near(f.pos.z-f.home.z,2,.04)
}
{
 const g=new Game(),r=g.reaches
 r.travel(g,1)
 const f=r.flyers[0],model=mistwing(new Scene(),()=>{})
 moveTo(g,f.pos.x,f.pos.z+6)
 walk(g,.1)
 assert.ok(f.drop)
 const location=f.drop.pos.clone()
 near(location.z,g.pos.z)
 const sample=(name,age)=>{
  model.position.copy(f.pos)
  model.userData.pose(f,{t:f.drop.at+age})
  return model.getObjectByName(name).getWorldPosition(new Vector3())
 }
 f.yaw=f.drop.yaw
 const held=sample('Held night bomb',releaseTime-.001)
 const released=sample('Falling night bomb',releaseTime)
 assert.ok(held.distanceTo(released)<.01)
 at(sample('Falling night bomb',releaseTime+.8),[location.x,location.z])
 moveTo(g,g.pos.x+3,g.pos.z)
 walk(g,dropDelay)
 assert.deepEqual(f.drop.pos,location)
 assert.equal(g.hp,100)
}
console.log('Passed clear regional arrivals and low flight pursuit speed')
// The low flyers share sword and bomb targeting. Drop locations stay fixed
// even while the flyer follows a sidestep.
for(const action of ['sword','bomb','dodge','wait','leave']){
 const g=new Game(),r=g.reaches
 r.travel(g,1)
 assert.equal(r.flyers.length,2)
 const f=r.flyers[0]
 moveTo(g,f.pos.x,f.pos.z+1.5)
 faceTarget(g,f.pos)
 walk(g,.12)
 assert.ok(f.drop)
 const point=f.drop.pos.clone()
 if(action==='sword'||action==='bomb'){
  assert.ok(action==='sword'?g.use():g.bomb())
  walk(g,.65)
  assert.equal(f.hp,0)
  assert.equal(f.drop,null)
 }else if(action==='leave'){
  r.travel(g,0)
  assert.equal(f.drop,null)
 }else{
  if(action==='dodge')moveTo(g,point.x+3,point.z)
  walk(g,dropDelay)
  assert.deepEqual(f.drop.pos,point)
  assert.equal(g.hp,action==='wait'?90:100)
  walk(g,.4)
  assert.equal(f.drop,null)
  assert.equal(g.hp,action==='wait'?90:100)
 }
}
console.log('Passed Gloamwood flight encounters, dodging, travel and both attacks')
// A single sprint into a guarding foe triggers contact through the game loop.
{
 const g=new Game(),r=g.reaches
 r.travel(g,1)
 const f=r.rollers[0]
 moveTo(g,f.pos.x-3,f.pos.z)
 g.yaw=Math.PI/2
 walk(g,.42,'w','shift')
 assert.equal(g.hp,90)
 assert.ok(f.pos.x-g.pos.x>1.5)
 walk(g,.33,'s')
 assert.equal(g.hp,90)
 assert.ok(f.pos.x-g.pos.x>2.7)
}
// A sprint cannot tunnel through living enemies. Backing away and
// crossing the same ground after a defeat must both remain possible.
for(const area of [0,1,2,3]){
 const g=new Game(),r=g.reaches
 r.travel(g,area,{temple:area===0})
 if(!area)r.trial.room=2
 const f=[r.boss,r.rollers[0],r.splashers[0],r.embers[0]][area]
 const {x,z}=f.pos
 moveTo(g,x-3,z)
 g.step(g.pos,4,0,.31)
 const gap=x-g.pos.x
 if(f.boss)assert.ok(gap>=2.4&&gap<2.6,'Guardian contact must leave the inner ring reachable')
 else assert.ok(gap>1.25&&gap<2.25)
 g.shield=1
 r.contact(g)
 assert.equal(g.hp,100)
 g.shield=0
 r.contact(g)
 assert.equal(g.hp,90)
 g.t+=.5
 r.contact(g)
 assert.equal(g.hp,90)
 g.t+=.5
 r.contact(g)
 assert.equal(g.hp,80)
 g.step(g.pos,-.5,0,.31)
 near(x-g.pos.x,gap+.5)
 g.t+=1
 r.contact(g)
 assert.equal(g.hp,80)
 f.hp=0
 g.step(g.pos,gap+1,0,.31)
 near(g.pos.x,x+.5)
 r.contact(g)
 assert.equal(g.hp,80)
}
{
 const g=new Game(),r=g.reaches
 r.travel(g,3,{temple:true})
 r.trial.room=1
 const guard=r.foes[0]
 moveTo(g,shrine,0)
 guard.pos.set(shrine,0,-4)
 r.strike={kind:'cross',center:g.pos.clone(),at:g.t+.3}
 walk(g,.4)
 assert.ok(guard.pos.z< -1.3)
}
console.log('Passed monster collision, contact damage, immunity, retreat, post-defeat passage and charge contact')
// A Bramblecap shows its face, walks, locks its aim, then flips once.
for(const action of ['wait','dodge','sword','bomb','leave']){
 const g=new Game(),r=g.reaches
 r.travel(g,1)
 const f=r.rollers[0]
 walk(g,.25)
 assert.equal(f.roll,null)
 moveTo(g,f.pos.x-6,f.pos.z)
 faceTarget(g,f.pos)
 walk(g,.25)
 assert.equal(f.roll.phase,'open')
 walk(g,1)
 assert.equal(f.roll.phase,'walk')
 assert.ok(f.pos.x<f.home.x)
 walk(g,1)
 assert.equal(f.roll.phase,'windup')
 const start=f.pos.clone()
 if(action==='leave'){
  r.travel(g,0)
  assert.equal(f.roll,null)
  continue
 }
 if(action==='dodge')moveTo(g,g.pos.x,g.pos.z+2)
 if(action==='sword'||action==='bomb'){
  assert.ok(action==='sword'?g.use():g.bomb())
  walk(g,.68)
  assert.equal(f.hp,0)
  continue
 }
 walk(g,.8)
 assert.equal(f.roll.phase,'charge')
 near(f.pos.z,start.z)
 near(f.pos.distanceTo(start),shellRadius*f.roll.angle)
 walk(g,1.12)
 assert.equal(f.roll.phase,'rest')
 near(f.roll.angle,2*Math.PI)
 if(action==='wait')assert.ok(f.pos.distanceTo(g.pos)>1.5)
 else near(f.pos.distanceTo(start),2*Math.PI*shellRadius)
 assert.equal(g.hp,action==='wait'?90:100)
}
console.log('Passed Bramblecap wake, flip distance, dodge, combat and travel')
// Every patrol can finish its loop with the shortcut closed.
{
 const hero=new Game(),r=hero.reaches
 r.travel(hero,2)
 const visited=r.splashers.map(()=>new Set())
 for(let j=0;j<1800;j++){
  hero.tick(1/60)
  for(const f of r.splashers){
   assert.ok(!r.blocked(f.pos.x,f.pos.z,.77))
   assert.equal(f.jet,null)
   visited[f.index].add(f.waypoint)
  }
 }
 for(const f of r.splashers)assert.equal(visited[f.index].size,f.route.length)
 const f=r.splashers[0]
 moveTo(hero,f.pos.x-5.8,f.pos.z)
 walk(hero,.1)
 assert.equal(f.jet,null)
 moveTo(hero,f.pos.x-4,f.pos.z)
 const aim=f.pos.clone()
 walk(hero,.25)
 moveTo(hero,aim.x-6.5,aim.z)
 walk(hero,1.25)
 assert.equal(f.jet.front,5.5)
 assert.equal(hero.hp,100)
 assert.ok(f.pos.equals(aim))
 walk(hero,1.5)
 assert.ok(f.pos.distanceTo(aim)>.1)
 console.log('Passed rainforest patrols, short spray range and stationary aim')
}

// Beyond initial detection, pursue a retreating player and investigate the
// last visible position briefly without firing through cover.
for(const area of [2,3]){
 const hero=new Game(),r=hero.reaches
 r.travel(hero,area)
 const f=area===2?r.splashers[0]:r.embers[0]
 // Keep this pursuit along the open eastern lane, away from the entry.
 f.pos.x=origin+19
 f.yaw=-Math.PI/2
 f.next=10
 moveTo(hero,f.pos.x-7,f.pos.z)
 walk(hero,.2)
 assert.ok(f.alert)
 moveTo(hero,f.pos.x-12,f.pos.z)
 const x=f.pos.x
 walk(hero,.3)
 assert.ok(f.alert&&f.pos.x<x-1)
 const last=f.lastSeen.clone()
 r.visibleFrom=()=>false
 moveTo(hero,f.pos.x+3,f.pos.z)
 f.next=0
 walk(hero,.6)
 assert.ok(f.alert&&!f.jet&&f.pos.x<x-2)
 assert.ok(f.lastSeen.equals(last))
 walk(hero,1.5)
 assert.ok(!f.alert&&!f.jet)
}
// Leaving the pursuit radius cancels the windup and sends them home.
for(const area of [2,3]){
 const hero=new Game(),r=hero.reaches
 r.travel(hero,area)
 const f=area===2?r.splashers[0]:r.embers[0]
 f.yaw=Math.PI/2
 moveTo(hero,f.pos.x+7,f.pos.z)
 walk(hero,.95)
 assert.ok(f.alert&&f.jet)
 assert.ok(f.pos.x>f.home.x+1)
 moveTo(hero,origin-10,18)
 walk(hero,.1)
 assert.ok(!f.alert&&!f.jet)
 walk(hero,2.5)
 assert.equal(f.anchor,null)
 assert.ok(f.stride>10)
}
{
 const hero=new Game(),r=hero.reaches
 r.travel(hero,3)
 const f=r.embers[0]
 const visited=r.embers.map(()=>new Set())
 for(let j=0;j<1800;j++){
  hero.tick(1/60)
  for(const m of r.embers){
   assert.ok(!r.blocked(m.pos.x,m.pos.z,.77))
   assert.equal(m.pos.y,hero.groundAt(m.pos.x,m.pos.z))
   assert.ok(!m.alert&&!m.jet)
   visited[m.index].add(m.waypoint)
  }
 }
 for(const m of r.embers)assert.equal(visited[m.index].size,m.route.length)
 const approach=()=>{
  r.travel(hero,3)
  f.pos.copy(f.home)
  moveTo(hero,f.home.x-5.4,15)
 }
 approach()
 walk(hero,1.15)
 assert.ok(f.jet.front>1&&f.jet.front<4)
 assert.equal(hero.hp,100)
 walk(hero,1)
 assert.equal(hero.hp,90)
 approach()
 walk(hero,.4)
 moveTo(hero,f.home.x-5.4,17)
 walk(hero,1.9)
 assert.equal(hero.hp,90)
 approach()
 walk(hero,.4)
 hero.shield=hero.t+3
 walk(hero,1.9)
 assert.equal(hero.hp,90)
 assert.ok(hero.bomb())
 assert.equal(f.hp,0)
 assert.ok(!r.ready)
 assert.deepEqual(r.fires,[false,false])
 console.log('Passed sight, pursuit, disengagement, mountain patrols and fireball encounters')
}

// Rainforest sprays have a fixed aim, one hit per jet and no quest credit.
{
 const hero=new Game(),r=hero.reaches
 const f=r.splashers[0],x=f.pos.x-4,z=f.pos.z
 const approach=()=>{
  r.travel(hero,2)
  moveTo(hero,x,z)
 }
 approach()
 for(const m of r.splashers)assert.ok(!hero.solid(m.pos.x,m.pos.z,.48))
 walk(hero,1)
 assert.ok(f.jet)
 assert.equal(hero.hp,100)
 assert.equal(r.strike,null)
 walk(hero,1.6)
 assert.equal(hero.hp,90)
 assert.equal(f.jet,null)
 approach()
 walk(hero,.5)
 moveTo(hero,x,z+1.4)
 walk(hero,2)
 assert.equal(hero.hp,90)
 approach()
 hero.shield=hero.t+3
 walk(hero,2.5)
 assert.equal(hero.hp,90)
 approach()
 moveTo(hero,origin+7,6.5)
 walk(hero,.25)
 assert.ok(r.splashers[2].jet)
 r.travel(hero,2)
 assert.ok(r.splashers.every(m=>!m.jet))
 // The southern ledge is between the hero and the first splasher.
 f.pos.set(origin,0,16.45)
 moveTo(hero,origin,11.55)
 walk(hero,.4)
 assert.equal(f.jet,null)
 f.pos.copy(f.home)
 approach()
 hero.hp=10
 walk(hero,1.8)
 assert.equal(hero.hp,100)
 at(hero.pos,[origin,20],.01)
 approach()
 walk(hero,.25)
 assert.ok(hero.bomb())
 assert.equal(f.hp,0)
 assert.equal(f.jet,null)
 assert.ok(!r.ready)
 assert.equal(r.wisps.filter(w=>w.hp).length,2)
 for(const w of r.wisps)r.hit(hero,w)
 assert.ok(r.ready)
 console.log('Passed water spray timing, dodge, protection, revival and wisp progression')
}

// Face the target, then keep swinging without renewing protection.
{
 const hero=new Game(),r=hero.reaches
 r.travel(hero,1,{temple:true,room:2})
 moveTo(hero,shrine,0)
 hero.face=Math.PI
 assert.ok(hero.use())
 assert.equal(r.shot,null)
 const shield=hero.shield
 walk(hero,.61)
 assert.equal(r.boss.hp,r.boss.max)
 walk(hero,.05,'arrowright')
 assert.equal(hero.face,-hero.yaw)
 assert.ok(hero.use())
 walk(hero,.61)
 assert.ok(hero.use())
 walk(hero,.59)
 assert.equal(r.boss.hp,r.boss.max-2)
 assert.equal(hero.shield,shield)
 assert.ok(acting(hero).draw>.99)
 walk(hero,1.4)
 assert.equal(r.boss.hp,r.boss.max-2)
 assert.ok(hero.shield<hero.t)
}
{
 const hero=new Game(),r=hero.reaches
 r.travel(hero,0,{temple:true,room:1})
 moveTo(hero,shrine-2,-2)
 hero.face=-Math.PI/2
 assert.ok(hero.use())
 assert.equal(r.shot,r.foes[1],'ignore a closer foe behind the heroine')
}
// A hold turns the second strike into one complete sweep, even if
// released halfway through. It cannot repeatedly damage the same foe.
{
 const hero=new Game(),r=hero.reaches
 r.travel(hero,0,{temple:true,room:1})
 moveTo(hero,shrine,0)
 for(const [i,foe] of r.foes.entries()){
  foe.pos.set(shrine+(i?2:-2),0,0)
  foe.hp=foe.max=3
 }
 walk(hero,.55,'f')
 assert.ok(!hero.spin&&!r.shot)
 walk(hero,.42,'f')
 assert.ok(hero.spin)
 assert.equal(r.foes[0].hp,2)
 assert.equal(r.foes[1].hp,3)
 walk(hero,.52)
 assert.equal(hero.spin,null)
 assert.deepEqual(r.foes.map(f=>f.hp),[2,2])
 near(hero.face,0)
 near(hero.yaw,0)
 assert.ok(acting(hero).draw<1)
 walk(hero,.4)
 assert.equal(acting(hero).draw,0)
}
// Sword and bomb share the same progression and can hit the same target safely.
{
 const hero=new Game(),r=hero.reaches
 r.travel(hero,0,{temple:true,room:1})
 r.trial.lights.fill(true)
 for(const wing of r.trial.wings)wing.solved=true
 for(const p of r.trial.challenges)p.solved=true
 assert.equal(hero.bomb(),false)
 moveTo(hero,shrine,-2)
 faceTarget(hero,r.foes[0].pos)
 assert.ok(hero.use())
 assert.equal(r.shot,r.foes[0])
 assert.ok(hero.shield>hero.t)
 assert.ok(hero.bomb())
 assert.ok(!hero.bomb())
 assert.ok(r.onward)
 walk(hero,1.1)
 assert.equal(hero.burst,null)
 assert.ok(r.foes.every(f=>f.hp===0))
 r.advance(hero)
 moveTo(hero,shrine,0)
 assert.equal(hero.bomb(),false)
 faceTarget(hero,r.boss.pos)
 assert.ok(hero.use())
 assert.equal(hero.use(),false)
 walk(hero,pulseTravel+.1)
 assert.equal(r.boss.hp,r.boss.max-1)
 console.log('Passed sword, Star Bomb, shared targets and recharge')
}

// Both sides of each crossing represent the same point on the world map.
{
 const hero=new Game(),r=hero.reaches
 assert.equal(sheets.length,7)
 for(const sheet of sheets)assert.equal(placeAt(sheet.x,sheet.z),sheet)
 assert.equal(placeAt(70,0),undefined)
 for(const head of trailheads){
  for(const bank of [head,farBank]){
   hero.pos.copy(bank)
   const [x,z]=worldPosition(hero)
   r.crossBank(hero,true)
   const next=worldPosition(hero)
   near(next[0],x);near(next[1],z)
  }
 }
 for(const [w,h] of [[1440,900],[390,844],[680,320],[320,565]]){
  const {screen,wide}=worldView(w,h,0,0,1)
  assert.equal(wide,w>h)
  let previous=screen(0,38)
  for(const {x,z} of sheets){
   const [a,b]=screen(x,z)
   assert.ok(a>0&&b>0&&a<w&&b<h)
   assert.ok(wide?a>previous[0]:b<previous[1])
   previous=[a,b]
   const detail=worldView(w,h,x,z,3)
   assert.deepEqual(detail.screen(x,z),[w/2,h/2])
   const north=detail.screen(x,z-1)
   near(north[0],w/2+(wide?detail.scale:0))
   near(north[1],h/2-(wide?0:detail.scale))
  }
 }
 r.travel(hero,3,{temple:true})
 const last=sheets.at(-1)
 assert.deepEqual(worldPosition(hero),[last.x,last.z+entrance.z])
 const chart=worldChart(hero)
 assert.equal(chart.match(/data-trail=/g).length,6)
 for(const trail of r.trails)trail.fill(1)
 assert.doesNotMatch(worldChart(hero),/data-trail=/)
}

// Zooming in reveals only surveyed landmarks. A missing objective never
// highlights the bell, and a discovered region keeps its own lock state.
{
 const hero=new Game(),r=hero.reaches
 const labels=()=>worldLandmarks(hero)
 const active=()=>labels().filter(p=>p.active).map(p=>p.short)
 assert.deepEqual(active(),[])
 for(const [, , ,name] of sites)assert.ok(labels().some(p=>p.name===name))
 assert.ok(!labels().some(p=>p.short==='Cottage'||p.icon==='taken'))
 hero.count=3
 hero.collected.fill(true)
 assert.equal(labels().filter(p=>p.icon==='taken').length,3)
 assert.deepEqual(active(),['Temple of Dawn'])
 r.bosses[0].hp=0
 hero.done=true
 assert.deepEqual(active(),['Firefly Marsh'])
 r.travel(hero,0,{road:true})
 assert.ok(!labels().some(p=>p.short==='Spring'))
 r.trails[0].fill(1)
 assert.ok(labels().some(p=>p.short==='Spring'))
 r.travel(hero,1)
 assert.ok(!labels().some(p=>p.short==='Flower'))
 r.trails[3].fill(1)
 assert.equal(labels().filter(p=>p.short==='Flower').length,3)
 assert.ok(labels().some(p=>p.name==='Lantern Crypt · Locked'))
 r.lit=3
 assert.deepEqual(active(),['Lantern Crypt'])
 r.travel(hero,2)
 assert.ok(labels().some(p=>p.name==='Lantern Crypt'))
 assert.ok(!labels().some(p=>p.short==='Return'||p.icon==='back'))
 assert.ok(!labels().some(p=>p.name.includes('Sky Temple')))
 r.travel(hero,0,{temple:true,room:2})
 assert.deepEqual(worldPosition(hero),[sheets[0].x,sheets[0].z+gate.z])
 assert.deepEqual(active(),[])
 console.log('Passed continuous map, landmark discovery and bell objectives')
}
// World map destinations always land outdoors, including from a boss room.
{
 const hero=new Game(),r=hero.reaches
 assert.equal(hero.fastTravel(2),false)
 assert.equal(hero.fastTravel(-1),false)
 assert.doesNotMatch(worldChart(hero),/data-area=|Travel here/)
 hero.hp=46
 hero.roomKey=true
 hero.coins=9
 r.lit=2
 r.visited.fill(true)
 assert.equal(worldChart(hero).match(/data-area=/g).length,3)
 r.travel(hero,0,{road:true})
 assert.equal(worldChart(hero).match(/data-area=/g).length,4)
 for(const index of [1,2,3,0]){
  r.travel(hero,3,{temple:true})
  r.strike={kind:'circle'}
  assert.ok(hero.fastTravel(index))
  assert.equal(r.area,index)
  const chart=worldChart(hero)
  assert.doesNotMatch(chart,new RegExp('data-area="'+index+'"'))
  assert.equal(chart.match(/Travel here/g).length,3)
  assert.ok(!r.temple&&!r.road&&!r.strike)
  at(hero.pos,[index?origin:0,20])
  assert.ok(!hero.solid(hero.pos.x,hero.pos.z))
  assert.ok(hero.pet.distanceTo(hero.pos)<2.1)
  assert.equal(hero.hp,46)
  assert.equal(hero.coins,9)
  assert.ok(hero.roomKey)
  assert.equal(r.lit,2)
 }
 hero.reset()
 assert.equal(hero.fastTravel(3),false)
 console.log('Passed world map travel to discovered town entrances')
}

function approachAltar(hero){
 moveTo(hero,altar.x,altar.z+4)
 hero.yaw=0
 walk(hero,1,'w')
 const gap=hero.pos.z-altar.z
 assert.ok(gap>1.3&&gap<2.3,'Stop at the pedestal within interaction range')
 hero.interact()
}

// The last puzzle accepts any pad order and only answers once. A revisit
// keeps the discovery without revealing the altar before the guardian falls.
{
 const cues=[]
 const hero=new Game((...event)=>cues.push(event))
 const r=hero.reaches
 for(const [i,match] of [/first note/,/second note/,/third note/].entries()){
  assert.doesNotMatch(r.journalEntry,/Cloudspire|Sky Temple/)
  r.bosses[i].hp=0
  assert.match(r.journalEntry,match)
 }
 r.travel(hero,3,{temple:true})
 for(const j of [2,2,0,1,0]){
  const v=r.plates[j]
  moveTo(hero,v.x,v.z)
  assert.ok(hero.leap())
  walk(hero,.86)
  assert.equal(r.songAnswered,r.cleared)
  if(!r.cleared)assert.doesNotMatch(r.journalEntry,/Cloudspire|Sky Temple/)
 }
 assert.deepEqual(cues.filter(([type])=>type==='note').map(c=>c[2]),[0,1])
 assert.equal(cues.filter(([type])=>type==='answer').length,1)
 assert.ok(r.songAnswered&&!r.won&&r.boss.hp)
 const audio=[],caption={hidden:true}
 const clip=moonstoneAnswer({story(vision){
  assert.notEqual(vision,hero)
  assert.equal(vision.reaches.chamber,2)
  assert.ok(vision.storyStone.size>0)
 }},{
  event:(...cue)=>audio.push(cue),speak:(...line)=>audio.push(line),stopSpeech(){}
 },hero.t,{querySelector:()=>caption,style:{setProperty(){}}},false)
 for(let i=0;i<63;i++)assert.ok(clip.advance(.1))
 assert.deepEqual(audio,[['note',2],['answer',0],['answer',1],['answer',2],['Traveler',answerLine]])
 assert.equal(caption.textContent,answerLine)
 assert.equal(clip.advance(.6),false)
 clip.close()
 assert.ok(caption.hidden&&r.chamber===0&&r.boss.hp===r.boss.max)
 r.travel(hero,0)
 assert.match(r.journalEntry,/Cloudspire/)
 hero.reset()
 assert.ok(!hero.reaches.songAnswered)
 assert.doesNotMatch(hero.reaches.journalEntry,/Cloudspire/)
 console.log('Passed the three notes, shuffled chimes, one-time discovery and reset')
}

// Every temple seals its region until its own guardian falls.
{
 const hero=new Game()
 go(hero,gate)
 assert.ok(!hero.reaches.active)
 hero.reset()
 quest(hero)
 const r=hero.reaches
 walk(hero,.15,'s')
 near(hero.pos.x,trailheads[0].x,.1)
 go(hero,gate)
 assert.ok(r.temple&&!r.road)
 go(hero,door)
 assert.ok(!r.temple&&!r.road)
 hero.yaw=0
 walk(hero,11/4.9,'a')
 walk(hero,.65,'w')
 crossRoad(hero,0)
 assert.equal(r.area,1)
 go(hero,entrance)
 assert.ok(!r.temple)
 go(hero,blooms[1])
 assert.equal(r.lit,0)
 for(const b of blooms)go(hero,b)
 assert.equal(r.lit,3)
 go(hero,entrance)
 trials(hero)
 hero.hp=1
 walk(hero,3.5)
 assert.equal(hero.hp,100)
 assert.equal(hero.pos.z,5)
 assert.equal(r.lit,3)
 victory(hero)
 assert.equal(hero.objective,door)
 approachAltar(hero)
 assert.ok(!r.won,'The stolen Moonstone must be absent from the Lantern Crypt')
 backtrack(hero)
 walkToTrail(hero)
 crossRoad(hero,1)
 assert.equal(r.area,2)
 go(hero,entrance)
 assert.ok(!r.temple)
 for(const f of r.wisps){
  moveTo(hero,f.pos.x,f.pos.z)
  assert.ok(hero.cast())
  assert.ok(!hero.cast())
  walk(hero,5.1)
 }
 assert.ok(r.ready)
 go(hero,entrance)
 victory(hero)
 backtrack(hero)
 walkToTrail(hero)
 crossRoad(hero,2)
 assert.equal(r.area,3)
 go(hero,entrance)
 assert.ok(!r.temple)
 for(const v of beacons)go(hero,v)
 assert.ok(r.ready)
 moveTo(hero,origin,-17)
 walk(hero,.59,'arrowup')
 assert.ok(hero.pos.y>13&&hero.pos.z< -19)
 hero.interact()
 victory(hero)
 assert.equal(hero.objective,altar)
 approachAltar(hero)
 assert.ok(r.won)
 backtrack(hero)
 for(let i=3;i>0;i--){
  assert.equal(r.area,i)
  moveTo(hero,origin,exit.z-1)
  hero.yaw=Math.PI
  assert.equal(hero.prompt,'')
  walk(hero,.78,'arrowup')
  assert.equal(hero.yaw,Math.PI)
  crossRoad(hero,i-1,true)
 }
 assert.ok(!r.active&&hero.done)
 assert.ok(r.visited.every(Boolean)&&r.crossed.every(Boolean))
 assert.doesNotMatch(worldChart(hero),/unknown/)
 assert.equal(hero.objective,null)
 hero.reset()
 assert.deepEqual(hero.reaches,new Game().reaches)
 assert.equal(worldChart(hero).match(/unknown/g).length,6)
 assert.deepEqual(hero.reaches.visited,[true,false,false,false])
 assert.match(worldChart(hero),/You are here<\/b>Sunvale/)
 console.log('Passed world map discovery, backtracking and restart')
 console.log('Passed all three crossings both ways, four temples, revival and return')
}

// A hidden traveler cannot be acquired. Stepping out mid-pass must not
// start a new attack without another warning.
{
 const pass=(x,z)=>{
  const hero=new Game()
  moveTo(hero,x,z)
  hero.t=circuit-warningLead
  hero.target.copy(hero.pos)
  hero.target.y+=.17
  hero.tick(1/60)
  return hero
 }
 for(const [x,z] of [[16,4],[-16,4],[11,15],lotPoint(2,0,1),lotPoint(3,0,1)]){
  const hero=pass(x,z)
  assert.ok(!hero.warning)
  assert.equal(hero.attackAt,2*circuit)
  moveTo(hero,0,12)
  walk(hero,warningLead+.2)
  assert.ok(!hero.fire)
  assert.equal(hero.hp,100)
 }
 // The ring is still in the open, but the shop corner shields the
 // traveler just 1.8 metres away. The same distance in the lane hurts.
 for(const [key,expected] of [['d',100],['a',70]]){
  const hero=pass(7.8,9)
  assert.ok(hero.warning)
  walk(hero,1.15)
  walk(hero,22/60,key)
  walk(hero,.35)
  assert.ok(hero.fire)
  assert.equal(hero.inCover,key==='d')
  near(hero.target.x,7.8)
  walk(hero,breathLength)
  assert.equal(hero.hp,expected)
 }
 // Entering Furniture after the roar leaves the flame on the street.
 const hero=pass(7.3,15)
 moveTo(hero,8.6,15)
 walk(hero,warningLead+.1)
 assert.equal(hero.laneRoom,0)
 assert.ok(hero.fire&&hero.inCover)
 assert.equal(hero.hp,100)
 // A sliding obelisk can no longer shield its old position.
 const plaza=pass(7,31)
 assert.ok(!plaza.warning)
 plaza.statueAt=0
 plaza.attackAt=circuit
 plaza.tick(1/60)
 assert.ok(plaza.warning)
}

// Put the attack in progress for individual damage and recovery checks.
g.attackAt=g.t
g.target.copy(g.pos)
g.tick(.01)
assert.equal(g.hp,70)
assert.equal(events.at(-1)[0],'damage')
walk(g,.2)
assert.equal(g.hp,70,'One hit per attack')
g.potions=1
g.drink()
assert.equal(g.hp,100)
assert.equal(g.potions,0)
g.use()
const shield=g.shield
g.hurt=false
g.tick(.01)
assert.equal(g.hp,100)
g.use()
assert.equal(g.shield,shield,'Ward cooldown')
walk(g,.1,'w','shift')
near(g.pos.z,19.2)
assert.ok(g.leap())
walk(g,.34)
assert.ok(g.jump>1&&!g.leap())
near(g.pos.y,ground(g.pos.x,g.pos.z)+g.jump)
assert.ok(g.fastTravel(0))
at(g.pos,[0,20])
at(g.pet,[1.65,18.9])
assert.equal(g.jump,0)
g.journal=true
const freeze=g.t
walk(g,1,'w')
assert.equal(g.t,freeze)
at(g.pos,[0,20])
g.journal=false
g.attackAt=g.t+5
walk(g,3.7,'w')
assert.ok(g.warning&&!g.fire)
const locked=g.target.clone()
walk(g,2,'s')
assert.ok(!g.warning&&g.fire)
assert.ok(locked.equals(g.target))
assert.equal(g.hp,100,'Dodging the locked target')
g.reset()
for(let j=0;j<14;j++){
 assert.ok(g.leap(),'Grounded jumps are always available')
 assert.ok(!g.leap(),'No double jumps')
 walk(g,.93)
}
g.reset()
assert.ok(g.leap())
walk(g,.32)
assert.ok(g.jump>1.16)
g.attackAt=g.t
g.target.copy(g.pos)
g.tick(.01)
assert.equal(g.hp,100,'A high jump clears the fire')
walk(g,.45)
assert.equal(g.hp,70)
g.reset()
collect(g,0)
moveTo(g,0,20)
g.hp=30
g.attackAt=g.t
g.target.copy(g.pos)
g.tick(.01)
assert.equal(g.hp,100)
at(g.pos,[0,20])
at(g.pet,[1.65,18.9])
assert.equal(g.count,1,'Revival keeps quest progress')
assert.equal(g.objective,null)
g.reset()
g.touchF=g.touchR=.8
walk(g,.2)
near(Math.hypot(g.pos.x,20-g.pos.z),.98)
assert.ok(g.petRunning&&g.moving)
console.log('Passed dragon timing, dodging, revival, movement, sword, potions and journal pause')

{
 const game=new Game()
 const smile=expression(26,0,0,0)
 const angry=expression(1.4,1,0,0)
 const sad=expression(9,0,0,0)
 const laugh=expression(3.48,0,0,0)
 assert.ok(smile.joy>.9&&smile.open<.15)
 assert.ok(angry.focus>.9&&angry.joy<.1)
 assert.ok(sad.sad>.9&&sad.open<.1)
 assert.ok(laugh.blink>.95&&laugh.open>.9)
 assert.ok(expression(3.69,0,0,0).open<.4)
 const lead=expression(3.14,0,0,0)
 assert.ok(lead.joy>.8&&lead.blink<.6,'The smile leads the laugh')
 const second=expression(3.9,0,0,0),third=expression(4.42,0,0,0)
 assert.ok(laugh.open>second.open&&second.open>third.open&&third.open>.5,'Three softening chuckles')
 assert.equal(expression(1.4,0,0,0).focus,0,'A quiet pass keeps a relaxed face')
 assert.ok(expression(1.4,.1,0,0).focus>.9,'Brows stay knitted as the roar fades')
 assert.deepEqual(expression(3.48,0,0,0),laugh)
 const flight=createFlight(new Scene())
 function poseAt(t){
  sample(game,-1,t)
  flight(game,0)
  return new Vector3(0,1,0).applyQuaternion(dragon.quaternion)
 }
 poseAt(1.4)
 const roarOrigin=breathOrigin.clone()
 poseAt(9)
 assert.ok(roarOrigin.y<breathOrigin.y,'Flame follows the lower jaw during the roar')
 poseAt(1.4)
 near(breathOrigin.distanceTo(roarOrigin),0)
 assert.ok(poseAt(6.3).y<-.8)
 assert.ok(poseAt(14).y<-.9)
 assert.ok(positionAt(14).y-positionAt(12).y>10)
 assert.ok(poseAt(16).y>.75)
 const feet=dragon.children.filter(part=>part.userData.sole)
 const arms=dragon.children.filter(part=>part.name==='Dragon forearm')
 assert.equal(feet.length,2)
 assert.equal(arms.length,2)
 const perch=positionAt(touchdown)
 assert.ok(positionAt(touchdown-1).y>perch.y+2)
 assert.ok(positionAt(liftoff+1).y>perch.y+2)
 const point=new Vector3()
 const tailSkin=dragon.children.find(part=>part.isSkinnedMesh)
 assert.ok(tailSkin,'Tail follows the curved spine')
 function clearsSlope(part,minimum,label){
  part.traverse(mesh=>{
   if(!mesh.isMesh)return
   for(let j=0;j<mesh.geometry.attributes.position.count;j+=8){
    mesh.getVertexPosition(j,point).applyMatrix4(mesh.matrixWorld)
    assert.ok(point.y>ground(point.x,point.z)+minimum,label)
   }
  })
 }
 for(let frame=-12;frame<=72;frame++){
  const time=touchdown+frame/20
  poseAt(time)
  if(time>=touchdown&&time<=liftoff){
   near(positionAt(time).distanceTo(perch),0)
   for(const foot of feet){
    point.copy(foot.userData.sole).applyMatrix4(foot.matrixWorld)
    near(point.y,ground(point.x,point.z),.001)
   }
  }
  for(const arm of arms)clearsSlope(arm,.54,'Forearms stay tucked above the slope')
  for(const wing of wings)clearsSlope(wing,0,'Wing clears the landing slope')
  clearsSlope(tailSkin,0,'Curled tail clears the slope even during takeoff')
 }
 console.log('Passed dragon landing, planted feet, raised arms, tail and wing clearance and takeoff')
 const up=poseAt(13)
 poseAt(34.2)
 near(poseAt(13).distanceTo(up),0)
 game.reset()
 const origin=positionAt(0)
 assert.ok(positionAt(12).x<sites[2][0],'Loop over the western shops')
 at(positionAt(circuit),[origin.x,origin.z])
 let prev=origin,shots=0,fired=false
 for(let i=0;i<60*(2*circuit+2);i++){
  const cur=positionAt(game.t)
  assert.ok(cur.distanceTo(prev)<.25,'Continuous patrol')
  assert.ok(Math.hypot(cur.x,cur.z)<22,'Keep the dragon close to the village')
  assert.ok(cur.z>boundary.north+2.5&&cur.z<boundary.south-2.5,'Stay inside the gates')
  prev=cur
  game.tick(1/60)
  if(game.fire&&!fired)shots++
  if(game.t<circuit-warningLead)assert.ok(!game.warning&&!game.fire)
  fired=game.fire
 }
 assert.equal(shots,2)
 game.reset()
 walk(game,circuit-warningLead+.1)
 assert.ok(game.warning)
 assert.ok(game.cast())
 assert.ok(!game.cast(),'Recharge prevents repeated pulses')
 walk(game,pulseTravel+.02)
 assert.ok(!game.warning&&!game.fire&&game.attackAt===2*circuit)
 walk(game,warningLead+breathLength)
 assert.ok(!game.fire&&game.hp===100)
 game.reset()
 assert.equal(game.recharge,0)
 assert.ok(!game.pulsePending)
 game.done=true
 assert.ok(!game.cast())
 for(const [w,h] of [[390,844],[1280,800],[844,390]]){
  const view=mapView(w,h,0,2.5,1)
  for(const [a,b] of [...sites,[-23,-24],[23,29]]){
   const [x,y]=view.screen(a,b)
   assert.ok(x>=0&&x<=w&&y>=0&&y<=h)
  }
  assert.deepEqual(view.screen(0,2.5),[w/2,h/2])
 }
 console.log('Passed patrol range and frequency, Frost Pulse interruption and map framing')
}

// Render every arrangement and check for broken bars, clipping, silence
// and discontinuities at the boundary between loops.
assert.equal(tracks.length,5)
for(const [id,track] of tracks.entries())for(const restored of [false,true]){
 const bars=track.tune.split(/\s+/)
 assert.equal(bars.length,track.chords.replaceAll(' ','').length)
 assert.ok(bars.every(b=>b.length===track.pulse),track.title)
 const {notes,seconds}=score(id,restored)
 if(restored){
  if(!id){assert.deepEqual(score(id),{notes,seconds});continue}
  assert.ok(seconds<score(id).seconds)
 }
 assert.ok(notes.every(n=>Number.isFinite(n.midi)&&n.time>=0&&n.time<seconds))
 const {left,right,rate}=await renderTrack(id,undefined,restored)
 assert.equal(left.length,Math.round(seconds*rate))
 for(const channel of [left,right]){
  let peak=0,sum=0
  for(const v of channel){peak=Math.max(peak,Math.abs(v));sum+=v*v}
  assert.ok(peak<.88&&sum/channel.length>.0004,track.title)
  assert.ok(Math.abs(channel[0]-channel.at(-1))<.045,track.title)
 }
}
console.log('Passed five stereo scores and four reprises, phrase lengths, audio levels and loop joins')
const clips=samples()
for(const [name,data] of Object.entries(clips)){
 let peak=0
 for(const sample of data)peak=Math.max(peak,Math.abs(sample))
 assert.ok(peak>.04&&peak<=1,name+' peak '+peak)
}
// Record the samples scheduled through Web Audio, without needing speakers.
const played=[]
const names=Object.keys(clips)
let next=0
globalThis.window=globalThis
globalThis.AudioContext=class {
 currentTime=0
 createGain(){return {gain:{setTargetAtTime(){}},connect(){}}}
 createBuffer(){return {name:names[next++],copyToChannel(){}}}
 createBufferSource(){return {playbackRate:{},connect(){},stop(){},start(){played.push(this.buffer.name)}}}
}
const appearance={...defaultCharacter}
const sounds=soundscape(appearance)
sounds.ready()
// Attack cues are emitted on simulation transitions, never once per frame.
for(const [area,kind,expected,seconds] of [
 [1,'flyers',['trill','fuse','boom'],2.5],
 [1,'rollers',['sprout','tumble','thud'],4],
 [2,'splashers',['gulp','spray'],1.6],
 [3,'embers',['snarl','flare'],1.6]
]){
 const g=new Game((type,name,point)=>{
  if(type==='monster')sounds.monster(g,name,point)
 })
 const r=g.reaches
 r.travel(g,area)
 const f=r[kind][0]
 moveTo(g,f.pos.x,f.pos.z+2)
 const first=played.length
 walk(g,seconds)
 assert.deepEqual(played.slice(first),expected)
}
{
 const g=new Game((type,name,point)=>{
  if(type==='monster')sounds.monster(g,name,point)
 })
 const r=g.reaches
 r.travel(g,2)
 const f=r.splashers[0]
 moveTo(g,f.pos.x-4,f.pos.z)
 const first=played.length
 walk(g,.2)
 r.hit(g,f)
 walk(g,1)
 sounds.monster(g,'spray',new Vector3(0,0,0))
 sounds.toggle()
 sounds.monster(g,'spray',g.pos)
 sounds.toggle()
 assert.deepEqual(played.slice(first),['gulp','vanish'])
}
console.log('Passed monster attack cues, interrupted attacks, range and mute')
{
 const g=new Game(undefined,[],true)
 function jumpCues(){
  const first=played.length
  for(let i=0;i<60;i++){
   g.tick(1/60)
   sounds.tick(g,false)
  }
  return played.slice(first).filter(n=>n==='jump'||n==='landing')
 }
 g.leap()
 assert.deepEqual(jumpCues(),['jump','landing'])
 g.jump=1.2
 assert.deepEqual(jumpCues(),['landing'],'Walking off a ledge has no takeoff')
 g.reaches.travel(g,1)
 g.leap()
 assert.deepEqual(jumpCues(),['jump','landing'])
 sounds.reset()
 played.length=0
}

const state={t:4.1,attackAt:6,stride:0,jump:0}
sounds.tick(state,false)
assert.ok(!played.includes('roar'))
state.t=4.3
sounds.tick(state,false)
sounds.tick(state,false)
assert.equal(played.filter(n=>n==='roar').length,1)
state.t=6
sounds.tick(state,true)
assert.equal(played.filter(n=>n==='fire').length,1)
assert.ok(played.indexOf('fire')>played.indexOf('roar'))
sounds.event('loot',8)
assert.equal(played.filter(n=>n==='bark').length,2)
const phrase=played.length
sounds.event('note',1)
sounds.event('answer',2)
assert.deepEqual(played.slice(phrase),['glass','glass','glass'])
const idle=new Game()
for(let i=0;i<200;i++){
 idle.tick(1/60)
 sounds.puppy(idle)
}
assert.equal(played.filter(n=>n==='woof').length,2,'One quiet greeting with two syllables')
for(let i=0;i<120;i++){
 idle.tick(1/60)
 sounds.puppy(idle)
}
assert.ok(played.includes('sniff'),'Sniffs follow the nose motion')
assert.ok(played.filter(n=>n==='sniff').length<=2,'Space out audible sniffs')
for(let i=0;i<290;i++){
 sample(idle,4,i/60)
 sounds.costume(idle)
}
assert.equal(played.filter(n=>n==='clasp').length,1,'One sound when the sword settles')
sounds.toggle()
const total=played.length
sounds.event('bell')
assert.equal(played.length,total)
sounds.toggle()
sounds.event('bell')
assert.equal(played.filter(n=>n==='bell').length,3)
sounds.event('toll')
assert.equal(played.filter(n=>n==='bell').length,4)
appearance.pet=1
const catCalls=played.length
sounds.event('loot',8)
sounds.event('bell')
sounds.puppy({...idle,t:2.43,lastStep:0})
assert.deepEqual(played.slice(catCalls).filter(name=>['mew','woof','bark'].includes(name)),Array(4).fill('mew'))
console.log('Passed sample levels, roar and fire timing, companion calls and mute')

// A normal shoulder offset can aim Toto straight into the meadow chest.
for(const sign of [1,-1]){
 const g=new Game(undefined,flowers,true),c=chests[0]
 moveTo(g,c.x-1.4*sign,c.z+sign)
 g.pet.set(c.x,c.y,c.z+2.14*sign)
 g.yaw=sign===1?0:Math.PI
 const check=frames=>{
  for(let i=0;i<frames;i++){
   g.tick(1/60)
   const dx=Math.max(0,Math.abs(g.pet.x-c.x)-.59)
   const dz=Math.max(0,c.z-.86-g.pet.z,g.pet.z-c.z-.45)
   assert.ok(Math.hypot(dx,dz)>1,'Room for the muzzle on every side of the open lid')
  }
 }
 check(72)
 assert.ok(!g.petRunning&&g.pet.distanceTo(g.pos)<2.2)
 assert.equal(g.prompt,'Open chest')
 g.interact()
 check(30)
 assert.equal(g.count,1)
 check(360)
 // Even a recall to her last step must leave space behind the hinge.
 g.pet.x+=9
 check(1)
 assert.ok(g.pet.distanceTo(g.pos)<2.2)
}

// Only the player may cross and collect an unclaimed coin.
{
 const g=new Game()
 const [coin]=g.pickups
 coin.set(.32,ground(.32,18.9),18.9)
 const gap=()=>Math.hypot(g.pet.x-coin.x,g.pet.z-coin.z)
 g.pet.set(-1.12,ground(-1.12,18.9),18.9)
 for(let i=0;i<120;i++){
  g.tick(1/60)
  assert.ok(gap()>=coinSpace-.001)
 }
 assert.ok(!coin.taken&&g.pet.x>coin.x+coinSpace,'Pass around the coin')
 g.pos.copy(coin)
 g.tick(1/60)
 assert.ok(coin.taken)
 g.pet.x=coin.x-1.2
 g.pet.z=coin.z
 g.step(g.pet,2.4,0,.21)
 assert.ok(g.pet.x>coin.x+coinSpace,'Collected coin leaves no obstruction')
}

// Toto follows the same flower coordinates as the visible meadow.
{
 const g=new Game(undefined,flowers)
 walk(g,3.2)
 at(g.pet,[1.65,18.9])
 assert.ok(!g.roaming&&!g.tracking,'Wait for the initial greeting')
 walk(g,.88)
 assert.ok(g.roaming&&g.petRunning&&g.tracking>.95&&g.petStride>0)
 const locate=()=>{
  const x=g.pet.x-.92*Math.sin(g.petYaw),z=g.pet.z-.92*Math.cos(g.petYaw)
  return flowers.find(p=>Math.hypot(p.x-x,p.z-z,p.y-g.pet.y-g.sniffHeight)<.015)
 }
 walk(g,1.4)
 const first=locate()
 assert.ok(first&&g.sniff>.96&&!g.petRunning,'Stop facing a blossom')
 g.journal=true
 const frozen=g.pet.clone()
 walk(g,2)
 assert.ok(g.pet.equals(frozen))
 g.journal=false
 for(let i=0;i<360&&(!locate()||locate()===first||g.sniff<.96);i++)g.tick(1/60)
 assert.ok(locate()&&locate()!==first&&g.sniff>.96,'Find another scent')
 walk(g,.25,'w')
 assert.ok(!g.roaming&&g.petRunning&&g.sniff<.02&&g.tracking<.02)
 walk(g,.35,'w')
 assert.ok(g.pet.distanceTo(g.pos)<2.3,'Return promptly')
 walk(g,1.5)
 assert.ok(!g.roaming,'Wait a moment after stopping')
 walk(g,.9)
 assert.ok(g.roaming)
 g.reset()
 assert.ok(!g.roaming&&!g.petStride&&!g.sniff&&!g.tracking)
 // Recall around a trunk, with the player sprinting directly away.
 const [x,z]=grove.find(([x,z])=>x>20&&z>26)
 moveTo(g,x,z-1.5)
 g.pet.set(x,ground(x,z+1.5),z+1.5)
 for(let i=0;i<40;i++){
  const previous=g.pet.clone()
  walk(g,1/60,'w','shift')
  assert.ok(!g.solid(g.pet.x,g.pet.z,.21)&&g.pet.distanceTo(previous)<.25)
 }
 assert.ok(g.pet.distanceTo(g.pos)<2)
 for(let i=0;i<sites.length;i++){
  moveTo(g,...world(i,0,0))
  walk(g,5)
  assert.ok(!g.roaming&&room(g.pet.x,g.pet.z)===i,'Stay with her indoors')
 }
 console.log('Passed Toto’s flower visits, tracking, recall, pause, restart and indoor behavior')
}


// The square floor is walkable into each corner, up to the masonry.
{
 const g=new Game()
 for(let area=0;area<4;area++){
  g.reaches.travel(g,area,{temple:true})
  for(const x of [-1,1])for(const z of [-1,1]){
   assert.ok(!g.reaches.blocked(shrine+x*8.6,z*8.6,.31))
   assert.ok(g.reaches.blocked(shrine+x*9,z*8.6,.31))
   assert.ok(g.reaches.blocked(shrine+x*8.6,z*9,.31))
  }
 }
}

// The thin rugs and inlays are underfoot. Offerings, statues and pillars
// must stay behind the same boundary as the walls, even in closed bays.
{
 const bounds=new Box3(),ray=new Raycaster()
 for(const room of [0,4,2]){
  const floor=new Scene(),walls=chamber(floor,0,room)
  assert.ok(bounds.setFromObject(floor,true).max.y<.03)
  assert.equal(walls.length,4)
  for(const wall of walls){
   // Inspect each wall in its own north-facing coordinates.
   wall.rotation.y=0
   wall.updateMatrixWorld(true)
   if(room===0)for(const name of ['Dawn hanging','Dawn urn']){
    const ornaments=wall.getObjectsByProperty('name',name)
    const pairs=ornaments.map(obj=>{
     assert.ok(obj.children.length>0,'Build the ornament inside its positioned group')
     const {x,y,z}=obj.getWorldPosition(new Vector3())
     const size=bounds.setFromObject(obj,true).getSize(new Vector3())
     const colors=obj.children.map(part=>part.material.color.getHex())
     return {x,y,z,size,colors}
    }).sort((a,b)=>a.x-b.x)
    assert.ok(pairs.length>=2&&pairs.length%2===0)
    for(let j=0;j<pairs.length/2;j++){
     const a=pairs[j],b=pairs.at(-1-j)
     near(a.x,-b.x)
     near(a.y,b.y)
     near(a.z,b.z)
     near(a.size.distanceTo(b.size),0)
     assert.deepEqual(a.colors,b.colors)
    }
   }
   wall.traverse(part=>{
    if(!part.isMesh)return
    const {min,max}=bounds.setFromObject(part,true)
    if(max.y<=.03||min.y>=3.3)return
    if(wall.userData.threshold&&min.x>=-2.62&&max.x<=2.62)return
    assert.ok(max.z<=-9.16,'Keep Dawn room '+room+' clear at walking height')
   })
   if(wall.userData.threshold)for(const x of [-1,0,1]){
    ray.set(new Vector3(x,1.96,0),new Vector3(0,0,-1))
    assert.equal(ray.intersectObject(wall).length,0)
   }
  }
 }
 console.log('Passed Dawn decoration, floor and passage clearance')
}

// Both openings must be clear at eye height. The stairs climb away from
// the collision boundary, leaving the walkable floor level.
{
 const [north,,south]=chamber(new Scene(),0,0)
 const ray=new Raycaster()
 for(const wall of [north,south]){
  wall.updateMatrixWorld(true)
  ray.set(new Vector3(0,1.96,0),new Vector3(0,0,wall===north?-1:1))
  assert.equal(ray.intersectObject(wall).length,0)
 }
 let y=0
 for(let j=0;j<7;j++){
  ray.set(new Vector3(0,3,innerGate.z-.19-.384*j),new Vector3(0,-1,0))
  const hit=ray.intersectObject(north)[0]
  assert.ok(hit.point.y>y+.12)
  y=hit.point.y
 }
 near(y,north.userData.threshold.y,.005)
 console.log('Passed doorway clearance and stair tread heights')
}

// The Orchid Wilds entrance puts a rock directly behind the front camera.
// Exercise the eased orbit, including contact with that rock and walking away.
{
 const g=new Game(),camera=new PerspectiveCamera(55,16/9,.065,230)
 let front=0,boom=Infinity
 function orbit(yaw,close=false){
  g.yaw=yaw
  front=frontOrbit(g,front,1/60)
  boom=trailCamera(camera,g,close,boom,front,1/60)
  return camera.position.y-g.pos.y
 }
 for(const area of [1,2,3]){
  g.reaches.travel(g,area)
  const followHeight=area===3?4.775:5.1 // Cloudspire starts halfway up the slope.
  for(let i=0;i<90;i++)orbit(0)
  near(orbit(0),followHeight,.01)
  near(orbit(Math.PI/2),followHeight,.01)
  for(let i=0;i<90;i++)orbit(Math.PI/2+i*Math.PI/180)
  for(let i=0;i<60;i++)orbit(Math.PI)
  near(orbit(Math.PI),1.96,.01)
  if(area===2){
   assert.ok(camera.position.z>16,'Stay on the near side of the ridge')
   assert.ok(camera.fov>55,'Widen the view to fit the traveler')
  }
  for(let i=0;i<60;i++)orbit(Math.PI,true)
  near(orbit(Math.PI,true),1.96,.01)
  g.moving=true
  for(let i=0;i<90;i++)orbit(0)
  near(orbit(0),followHeight,.01)
 }
}

// Rotate against Cloudspire's central snowbank, including shallow angles.
for(let degree=0;degree<360;degree++){
 const yaw=degree*Math.PI/180
 const reach=trailClearance(3,false,0,12.55,yaw,6.2)
 assert.ok(reach>0&&reach<=6.2)
 for(let t=0;t<=reach;t+=.05){
  const x=-t*Math.sin(yaw),z=12.55+t*Math.cos(yaw)
  for(const [cx,cz,w,d] of islands[3]){
   assert.ok(Math.abs(x-cx)>w/2||Math.abs(z-cz)>d/2)
  }
 }
}
assert.equal(trailClearance(3,false,0,20,0,6.2),6.2)
assert.equal(trailClearance(3,true,0,12.55,Math.PI,5),5)
assert.ok(trailClearance(3,false,-17,-8,1.65,6.2)<5)
console.log('Passed ridge camera rotation, shoreline opening and unlocked shortcut')
