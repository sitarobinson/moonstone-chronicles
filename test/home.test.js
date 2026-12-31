import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Game,chests} from '../game.js'
import {gateShrubs,crossings} from '../web/gameplay/crossings.js'
import {origin,altar,gate,landing,entrance,keeps,blooms,beacons} from '../web/gameplay/reaches.js'
import {coinRoutes} from '../web/gameplay/coins.js'
import {tendGarden,canStoredAt} from '../web/gameplay/neighbors.js'
import {chairs,seatSide,teaTable,porchAt} from '../web/gameplay/porch.js'
import {clockSite,lane,laneX,lotPoint,sites,world,ranchDepth} from '../web/gameplay/sites.js'
import {loadHome,saveHome,settleWorld,layout,kitBed,passages,garden,favors,furniture} from '../web/gameplay/lane.js'
import {hudState} from '../web/ui/hud.js'
import {conversation} from '../web/gameplay/neighbors.js'
import {previewRegion,previewVillage} from '../web/studio/previews.js'
import {welcome,homecoming} from '../web/story/homecoming.js'

function tick(game,frames=60){
 for(let i=0;i<frames;i++)game.tick(1/60)
}
function stand(g,x,z){
 g.pos.set(x,g.groundAt(x,z),z)
 g.pet.copy(g.pos)
 g.pet.z+=.75
}
function hour(h){
 return new Date(2026,11,18,h,0).getTime()
}

for(const house of ['ivy','otis']){
 const g=new Game()
 previewRegion(g,new URLSearchParams('house='+house+'&room=living'))
 assert.equal(g.previewOffset,0,'Home previews keep local time')
}

for(const building of [false,true]){
 const g=new Game()
 const params=new URLSearchParams('shop=5&upstairs&sleep')
 previewRegion(g,params)
 previewVillage(g,params,{frame(){}},()=>{})
 g.setClock(hour(22))
 if(building){
  settleWorld(g)
  g.startCottage()
 }
 g.hp=45
 assert.ok(g.sleeping)
 assert.equal(g.prompt,'Get up')
 tick(g)
 g.setClock(hour(22)+1000)
 g.interact()
 assert.ok(!g.sleeping&&g.closed)
 assert.equal(g.clock,hour(22)+1000)
 assert.equal(g.neighbors[4].name,'June')
 assert.equal(g.hp,building?45:50)
 assert.equal(g.home.readyAt,building?hour(31):0)
 assert.ok(!g.home.moved)
}

for(const upstairs of [true,false]){
 const g=new Game()
 const params=new URLSearchParams('building&shop=5&upstairs&sleep')
 previewRegion(g,params)
 previewVillage(g,params,{frame(){}},()=>{})
 const stairs=()=>stand(g,...world(4,.62,-1.27))
 assert.ok(g.sleeping&&g.roomKey)
 if(!upstairs){
  g.interact()
  stairs()
  g.changeFloor()
  assert.ok(!g.upstairs&&g.roomKey)
 }
 const dawn=g.home.readyAt
 g.setClock(dawn)
 tick(g,1)
 assert.ok(g.home.moved&&g.roomKey)
 assert.equal(g.sleeping,upstairs)
 if(upstairs){
  assert.ok(g.upstairs&&g.petResting)
  g.interact()
  assert.equal(g.prompt,'Lie down')
  stairs()
  assert.equal(g.prompt,'Go downstairs')
  g.interact()
 }
 assert.ok(!g.upstairs&&g.roomKey)
 assert.equal(g.prompt,'Go upstairs')
 g.interact()
 assert.ok(g.upstairs,'The existing key still opens the room after move-in')
}

for(const time of [hour(12),hour(22)]){
 const events=[],g=new Game((type,person)=>events.push([type,person]))
 settleWorld(g)
 g.home.moved=true
 g.setClock(time)
 const host=g.neighbors[4]
 assert.equal(host.name,g.closed?'June':'Nell')
 stand(g,...world(4,.62,-1.27))
 assert.equal(g.prompt,'Check in with '+host.name)
 g.interact()
 assert.deepEqual(events.at(-1),['talk',host])
 assert.ok(!g.roomKey&&!g.upstairs)
 stand(g,...world(4,-1.15,-.41))
 assert.equal(g.neighbor,host)
 assert.equal(conversation(g,host)[0],host.hello)
 g.checkIn()
 assert.ok(g.upstairs&&g.roomKey&&g.petResting)
 g.interact()
 assert.ok(g.sleeping)
 tick(g)
 g.interact()
 assert.equal(g.clock,time)
 stand(g,...world(4,.62,-1.27))
 g.changeFloor()
 assert.ok(g.roomKey&&!g.upstairs)
 assert.match(conversation(g,host)[0],/enjoyed your nap/)
 stand(g,0,12)
 tick(g,1)
 assert.equal(conversation(g,host)[0],host.later)
}
console.log('Passed repeat lodge stays after move-in with both clerks')

for(let area=0;area<4;area++){
 const events=[],g=new Game(type=>events.push(type)),r=g.reaches
 if(area)previewRegion(g,new URLSearchParams('region='+(area+1)))
 assert.equal(g.passage,null)
 if(!area){
  for(const [j,chest] of chests.entries()){
   g.pos.copy(chest)
   g.opened[j]=true
   g.lid[j]=1
   g.interact()
  }
  assert.ok(!events.includes('unseal'))
  tick(g,91)
 }else if(area===2){
  for(const f of r.wisps)while(f.hp)r.hit(g,f)
 }else for(const target of area===1?blooms:beacons){
  g.pos.copy(target)
  g.interact()
  g.interact()
 }
 assert.equal(events.filter(e=>e==='unseal').length,1)
 assert.equal(g.passage.area,area)
 const front=area?entrance:gate
 assert.ok(g.solid(front.x+3,front.z))
 assert.ok(!g.solid(front.x,front.z))
 if(area===3)continue
 r.travel(g,area,{road:true})
 const rear=origin+front.x-r.trailhead.x
 assert.ok(g.solid(rear,landing.z-4))
 assert.ok(!g.solid(origin,landing.z-4))
 for(const {x,z} of gateShrubs)assert.ok(g.solid(origin+x,landing.z+z))
 for(const {x,z} of crossings[area].plants)assert.ok(g.solid(origin+x,z))
}
console.log('Passed four one-time temple openings, solid walls and all three crossing borders')

{
 const events=[],g=new Game(type=>events.push(type)),r=g.reaches
 previewRegion(g,new URLSearchParams('victory=4'))
 r.hit(g,r.boss)
 assert.equal(r.won,false)
 g.pos.copy(altar)
 g.interact()
 assert.ok(r.won)
 for(const area of [3,2,1]){
  r.travel(g,area)
  assert.ok(r.ready&&r.creatures.length&&!r.foes.length)
  for(const f of r.creatures){
   assert.equal(f.mood,'happy')
   r.hit(g,f)
   assert.equal(f.hp,f.max)
  }
  g.pos.copy(r.creatures[0].pos)
  tick(g,120)
  assert.equal(g.hp,100)
  assert.ok(!r.strike)
 }
 assert.equal(events.includes('homecoming'),false)
 assert.ok(!g.locals.some(n=>n.name==='Poppy'))
 assert.ok(g.fastTravel(0))
 tick(g,4)
 assert.ok(!g.home.moved&&g.home.readyAt)
 assert.ok(g.fastTravel(2)&&g.fastTravel(0))
 tick(g,2)
 assert.equal(events.filter(e=>e==='homecoming').length,1)
 const voices=JSON.parse(readFileSync(new URL('../web/voices/lines.json',import.meta.url)))
 const caption={dataset:{}},overlay={querySelector:()=>caption}
 let seating=0,meeting=0,exchange=0
 const stage={releaseStory(){},story(scene,view){
  assert.notEqual(scene,g)
  assert.ok(view.width>0&&view.height>0)
  const crowd=[...scene.neighbors,...scene.locals,scene.june]
  assert.ok(!crowd.some(n=>n.name==='Poppy'),'Poppy arrives after the feast')
  if(scene.feasting){
   seating++
   assert.ok(crowd.every(n=>n.seated))
  }else if(scene.gift)exchange++
  else{
   meeting++
   assert.ok(crowd.every(n=>n.celebrate))
  }
 }}
 const audio={mouth:()=>0,stopSpeech(){},speak(speaker,line){assert.ok(voices[speaker].includes(line),line)}}
 const clip=homecoming(stage,audio,g,overlay,true)
 for(const [actor,text] of welcome){
  assert.ok(clip.advance(.1))
  assert.equal(caption.dataset.speaker,actor)
  assert.equal(caption.textContent,text)
  clip.next()
 }
 assert.ok(meeting&&exchange&&seating)
 assert.equal(clip.advance(0),false)
 clip.close()
 const poppy=g.locals.find(n=>n.name==='Poppy')
 assert.ok(poppy)
 g.setClock(hour(12))
 stand(g,poppy.x+1.38,poppy.z)
 assert.equal(g.neighbor,poppy)
 assert.equal(voices.Poppy[0],'I’m staying with my grandpa Otis for a little while.')
 assert.deepEqual(conversation(g,poppy),[voices.Poppy[0]])
 g.setClock(hour(21))
 assert.equal(g.neighbor,null)
 g.finishCottage()
 assert.deepEqual(conversation(g,poppy),[voices.Poppy[1]])
 g.reset()
 assert.ok(!g.locals.some(n=>n.name==='Poppy'))
}
console.log('Passed friendly wildlife, first return, voiced map exchange and feast')

{
 const g=new Game()
 for(const [i] of sites.entries()){
  g.setClock(hour(20))
  const [x,z]=world(i,0,4)
  stand(g,x,z)
  tick(g,17)
  assert.ok(g.open[i]>.9)
  g.setClock(hour(21))
  tick(g,40)
  assert.equal(g.open[i],i===4?1:0)
  assert.equal(g.lockedShop,i!==4)
  assert.equal(g.neighbors[4].name,'June')
 }
 g.setClock(hour(6))
 assert.equal(g.neighbors[4].name,'June')
 g.setClock(hour(7))
 assert.equal(g.neighbors[4].name,'Nell')
 g.setClock(hour(21))
 assert.equal(g.neighbors[4].name,'June')
 g.setClock(hour(31))
 assert.equal(g.closed,false)
 assert.ok(g.solid(clockSite.x,clockSite.z))
 for(const [x,z] of lane.slice(1))assert.ok(Math.abs(x)-Math.abs(sites[0][0])>=15)
 for(const sign of [-1,1])for(let z=-12;z<=21;z+=.25){
  assert.ok(!g.solid(sign*laneX,z),'Clear residential lane at '+[sign*laneX,z])
 }
}
{
 const g=new Game()
 g.setClock(hour(12))
 stand(g,5.9,lane[0][1])
 g.yaw=Math.PI/2
 g.keys.add('arrowup')
 tick(g,84)
 g.keys.clear()
 const rowan=g.locals[0]
 assert.equal(g.neighbor,rowan)
 const item=g.stock[0]
 g.coins=12
 assert.equal(g.buyFurniture(item),false)
 assert.match(conversation(g,rowan)[1],/Moonstone/)
 settleWorld(g)
 tick(g,2)
 assert.ok(g.buyFurniture(item))
 assert.equal(g.buyFurniture(item),false)
 assert.equal(g.coins,12-furniture[item].price)
 g.setClock(hour(22))
 assert.equal(g.neighbor,null)
 g.keys.add('s')
 tick(g,72)
 g.keys.clear()
 assert.ok(g.pos.x<7,'Can leave after closing')
 assert.equal(g.laneRoom,-1)
 g.setClock(hour(31))
 tick(g,1)
 assert.ok(g.home.moved)
 for(const task of favors){
  assert.equal(g.favor,task)
  assert.ok(g.fastTravel(task.area))
  g.pos.copy(g.reaches.creatures[0].pos)
  g.interact()
  assert.ok(g.home.gift)
  assert.ok(g.fastTravel(0))
  const person=g.neighbors.find(n=>n.name===task.name)
  stand(g,person.x,person.z)
  const coins=g.coins
  assert.ok(g.deliver(person),task.name)
  assert.equal(g.coins,coins+4)
  assert.ok(!g.deliver(person))
 }
 stand(g,garden.x+1.4,garden.z)
 g.interact()
 g.interact()
 assert.ok(g.home.planted>g.t)
 const storage=new Map()
 assert.ok(saveHome(g,{setItem:storage.set.bind(storage)}))
 const next=new Game()
 assert.ok(loadHome(next,{getItem:storage.get.bind(storage)}))
 assert.equal(next.home.completed,favors.length)
 assert.ok(next.reaches.won&&next.home.moved&&next.home.owned[item])
 assert.ok(next.home.planted<=35.01)
 next.t+=36
 stand(next,garden.x+1.4,garden.z)
 next.interact()
 assert.equal(next.coins,g.coins+2)
 assert.equal(next.home.planted,0)
}
console.log('Passed housing lanes, lodge shifts, closing time, purchases, favors, garden and save round trip')

{
 const g=new Game()
 g.setClock(hour(12))
 settleWorld(g)
 tick(g)
 assert.equal(g.home.readyAt,hour(31))
 assert.equal(g.home.moved,false)
 assert.ok(g.solid(...lotPoint(1,0,4.97)))
 const storage=new Map()
 saveHome(g,{setItem:storage.set.bind(storage)})
 const saved=JSON.parse([...storage.values()][0])
 assert.ok(!('offset' in saved))
 const next=new Game()
 // Ignore any time jump saved by an earlier version.
 saved.offset=9*3600000
 assert.ok(loadHome(next,{getItem:()=>JSON.stringify(saved)}))
 next.setClock(hour(31)-1)
 tick(next)
 assert.ok(!next.home.moved)
 next.setClock(hour(31))
 tick(next)
 assert.ok(next.home.moved&&!next.home.readyAt)
 assert.ok(!next.solid(...lotPoint(1,0,2)))
 const old={owned:[true,false,false,true],completed:0,coins:8,planted:0}
 assert.ok(loadHome(g,{getItem:()=>JSON.stringify(old)}))
 assert.deepEqual(g.home.owned,old.owned.concat(Array(furniture.length-4).fill(false)))
 assert.ok(g.home.moved)
}
{
 const g=new Game()
 assert.equal(hudState(g).hp,100)
 previewRegion(g,new URLSearchParams('home'))
 g.setClock(hour(11))
 g.hp=65
 g.potions=2
 const hud=hudState(g)
 assert.equal(hud.hp,null)
 assert.equal(hud.potions,0)
 assert.ok(!hud.canDrink&&!g.use()&&!g.bomb())
 g.drink()
 assert.equal(g.potions,2)
 stand(g,keeps[0].x,keeps[0].z)
 tick(g,2)
 assert.equal(g.reaches.found[0],false)
 g.reaches.damage(g,20)
 g.sleeping=true
 tick(g)
 assert.equal(g.hp,65)
 g.reset()
 assert.equal(hudState(g).hp,100)
}
for(const i of [1,2,3]){
 const g=new Game()
 previewRegion(g,new URLSearchParams('home'))
 g.setClock(hour(12))
 const point=(u,v)=>lotPoint(i,u,v)
 assert.equal(porchAt(...point(0,7)),i)
 assert.equal(g.groundAt(...point(0,7)),g.groundAt(...point(0,2)))
 for(const [x,z] of [...chairs,teaTable]){
  assert.ok(g.solid(...point(x*seatSide(i),ranchDepth+z)),'Solid porch furniture')
 }
 assert.ok(!g.solid(...point(0,7)),'Open approach to the door')
 stand(g,...point(0,7))
 g.yaw=-lane[i][2]
 g.keys.add('w')
 tick(g,75)
 g.keys.clear()
 tick(g,30)
 assert.equal(g.laneRoom,i,'Walk into '+lane[i][3])
 assert.equal(g.residence,'Living room')
 for(const u of passages)assert.ok(!g.solid(...point(u,-.5)),'Clear bedroom or service door')
 assert.ok(g.solid(...point(0,-.5)))
 for(const [x,z] of layout)assert.equal(g.solid(...point(x,z)),i!==1,'Furniture at '+[i,x,z])
 assert.equal(g.solid(...point(kitBed[0],kitBed[1])),i===2)
 g.setClock(hour(22))
 g.keys.add('s')
 tick(g,96)
 g.keys.clear()
 assert.equal(g.laneRoom,-1,'Walk out after closing')
 stand(g,...point(0,7))
 tick(g)
 assert.equal(g.laneDoors[i],i===1?1:0)
}
console.log('Passed construction, save migration, peaceful HUD, ranch doorways, rooms and furnishings')


for(const i of [1,2,3])for(const [index,[u]] of chairs.entries()){
 const g=new Game()
 g.setClock(hour(12))
 stand(g,...lotPoint(i,u*seatSide(i),8.16))
 if(i===1){
  assert.notEqual(g.prompt,'Sit and rock')
  settleWorld(g)
  g.home.moved=true
 }
 assert.equal(g.prompt,'Sit and rock')
 const before=g.pos.clone()
 g.interact()
 tick(g,90)
 assert.equal(g.porchSeat.seat.index,index)
 assert.equal(g.porchSeat.other.index,1-index)
 assert.equal(g.porchSeat.seat.house,i)
 assert.equal(g.prompt,'Stand up')
 assert.ok(!g.leap()&&!g.use()&&!g.bomb())
 assert.ok(!g.roaming&&!g.petRunning&&!g.moving)
 if(index)g.keys.add('s')
 else g.interact()
 tick(g,45)
 assert.ok(!g.porchSeat)
 if(!index)assert.deepEqual(g.pos,before)
 assert.ok(!g.solid(g.pos.x,g.pos.z))
 g.keys.clear()
 stand(g,...lotPoint(i,u*seatSide(i),8.16))
 g.interact()
 g.reaches.travel(g,1)
 assert.ok(!g.porchSeat)
}
console.log('Passed all six rocking chairs, opposite seats, standing, walking and travel')

for(const phase of [0,23,26,46,54,69]){
 const g=new Game(),fern=g.neighbors[2]
 Object.assign(fern,tendGarden(phase))
 g.setClock(hour(21)-65000)
 let carried=false
 for(let n=0;n<65*60;n++){
  tick(g,1)
  if(fern.packing>0&&fern.x>8&&fern.packing<canStoredAt)carried=true
 }
 assert.ok(carried&&fern.packing>=canStoredAt&&fern.room===1,'Bring the can inside from phase '+phase)
 g.setClock(hour(21))
 assert.ok(g.closed&&fern.room===1)
 g.setClock(hour(31))
 tick(g,1)
 assert.ok(fern.packing===undefined&&fern.room===-1)
}
console.log('Passed Fern’s last watering round, evening pickup and morning return')

for(const area of [0,1,2,3]){
 const g=new Game(),r=g.reaches
 settleWorld(g)
 g.home.moved=true
 r.travel(g,area,{temple:true})
 assert.equal(r.chamber,0)
 assert.ok(r.onward)
 g.keys.add('w')
 for(const room of [1,2,1,0,-1]){
  if(r.chamber===2)g.yaw=Math.PI
  for(let i=0;i<240&&r.chamber!==room;i++)tick(g,1)
  assert.equal(r.chamber,room,'Walk the cleared temple in area '+area)
  assert.ok(!r.defended)
  assert.equal(r.boss.hp,0)
 }
 assert.equal(r.temple,false)
 assert.equal(r.area,area)
 r.travel(g,area,{temple:true})
 assert.equal(r.chamber,0)
}
console.log('Passed all four cleared temples, both directions and repeat entry')

{
 const g=new Game(),r=g.reaches
 settleWorld(g)
 g.home.moved=true
 for(const area of [1,2,3]){
  r.travel(g,area)
  const coins=g.pickups
  assert.equal(coins.length,4)
  for(const [j,options] of coinRoutes[area].entries())for(const [x,z] of options){
   assert.ok(!g.solid(origin+x,z),'Accessible coin in area '+area+' at '+[x,z])
   for(const other of coinRoutes[area].slice(j+1))for(const [a,b] of other)
    assert.ok(Math.hypot(a-x,b-z)>=9,'Keep regional coins sparse')
  }
  const first=coins[0],before=g.coins
  stand(g,first.x,first.z)
  tick(g,2)
  assert.ok(first.taken)
  assert.equal(g.coins,before+1)
  r.travel(g,area,{temple:true})
  assert.equal(g.pickups.length,0)
  r.travel(g,area-1,{road:true})
  assert.equal(g.pickups.length,0)
  r.travel(g,area)
  assert.ok(g.pickups[0].taken)
 }
 let saved
 const storage={getItem:()=>saved,setItem:(_,value)=>{saved=value}}
 const next=new Game()
 assert.ok(saveHome(g,storage)&&loadHome(next,storage))
 assert.deepEqual(next.coinGroups,g.coinGroups)
 const legacy=JSON.parse(saved)
 delete legacy.coinChoices
 legacy.pickups=[true,false,true,false,false]
 saved=JSON.stringify(legacy)
 assert.ok(loadHome(next,storage))
 assert.deepEqual(next.pickups.map(c=>c.taken),legacy.pickups)
 assert.ok(!next.coinGroups.slice(1).flat().some(c=>c.taken))
}
console.log('Passed sparse regional coin placement, travel, saving and older saves')
