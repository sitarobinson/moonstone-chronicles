import {returnSequence} from '../web/story/return.js'
import {rescueSequence} from '../web/story/rescue.js'
import assert from 'node:assert/strict'
import {FogExp2,PerspectiveCamera,Scene} from 'three'
import {Game} from '../game.js'
import {scene} from '../world.js'
import {crossings} from '../web/gameplay/crossings.js'
import {createIslands} from '../web/scenes/islands.js'
import {victorySequence} from '../web/story/victory.js'
import {previewRegion} from '../web/studio/previews.js'

const world=new Scene(),camera=new PerspectiveCamera()
world.fog=new FogExp2(0xffffff,.012)
const update=createIslands(world)
const title={style:{}},overlay={style:{setProperty(){}},querySelector:()=>title}

for(let area=0;area<4;area++){
 const events=[],game=new Game(type=>events.push(type)),r=game.reaches
 previewRegion(game,new URLSearchParams('victory='+(area+1)))
 assert.equal(r.trailOpen,false)
 r.hit(game,r.boss)
 r.hit(game,r.boss)
 const triggers=events.filter(type=>type==='bell'||type==='gate')
 if(area===3){
  assert.deepEqual(triggers,[])
  assert.equal(r.task,'Claim the Moonstone')
  continue
 }
 assert.deepEqual(triggers,[area?'gate':'bell'])
 assert.ok(r.trailOpen)
 const pos=game.pos.clone(),t=game.t,sounds=[],angles=[]
 const audio={event:(...cue)=>sounds.push(cue)}
 const stage={flowers:[],story(outside,view){
  assert.notEqual(outside,game)
  if(view.tower){
   assert.equal(area,0)
   assert.equal(angles.length,0)
   return
  }
  assert.equal(sounds.filter(([name])=>name==='toll').length,area?0:3)
  camera.position.copy(view.eye)
  camera.lookAt(view.target)
  update(outside,camera,view)
  assert.ok(outside.pos.equals(r.trailhead))
  assert.ok(world.getObjectByName('trail:'+area)?.visible)
  const gate=world.getObjectByName(crossings[area].name+' gate')
  const [left,right]=gate.children.filter(child=>child.isGroup)
  assert.equal(-left.rotation.y,right.rotation.y)
  angles.push(right.rotation.y)
 }}
 const initial=scene.children.length
 const clip=victorySequence(stage,audio,t,overlay,false,area)
 for(let n=0;clip.advance(.1);n++)assert.ok(n<110)
 assert.equal(title.textContent,crossings[area].name)
 assert.equal(angles[0],0)
 assert.ok(angles.some(a=>a>0&&a<Math.PI/2))
 assert.ok(angles.at(-1)>Math.PI/2)
 assert.deepEqual(sounds.filter(([name])=>name==='note'),[['note',area]])
 clip.close()
 assert.ok(title.hidden&&game.pos.equals(pos)&&game.t===t&&r.temple&&r.trailOpen)
 assert.equal(scene.children.length,initial)

 // Skip before the latch releases. The journal note still plays once.
 sounds.length=0
 const skip=victorySequence({flowers:[],story(){}},audio,t,overlay,true,area)
 skip.advance(.62)
 skip.close()
 assert.deepEqual(sounds,[['note',area]])
 assert.equal(scene.children.length,initial)
 assert.ok(r.trailOpen)
 game.reset()
 assert.equal(game.reaches.bosses[area].hp,game.reaches.bosses[area].max)
}
update.clear()
console.log('Passed victory shots, gate motion, trail views, journal notes, skips and final altar')

// Defeating rivals and guardians, ringing the bell, and taking the
// optional exit must all preserve the exact number of remaining hearts.
for(let area=0;area<4;area++)for(const skip of [false,true]){
 const events=[],game=new Game(type=>events.push(type)),r=game.reaches
 previewRegion(game,new URLSearchParams('victory='+(area+1)))
 const health=35
 game.hp=health
 assert.equal(r.returnSpot,null)
 r.travel(game,area,{temple:true,room:1})
 for(const guard of r.trial.guards){
  guard.hp=1
  r.hit(game,guard)
 }
 assert.equal(r.returnSpot,null)
 assert.equal(game.hp,health)
 r.travel(game,area,{temple:true,room:2})
 r.hit(game,r.boss)
 assert.equal(game.hp,health)
 assert.ok(r.returnSpot)
 game.pos.copy(r.returnSpot)
 for(let j=0;j<80;j++)game.tick(1/60)
 const prompts=()=>events.filter(type=>type==='offerReturn').length
 assert.equal(prompts(),1)
 assert.equal(r.canClaimMoonstone,area===3)
 assert.equal(r.won,false)
 game.pos.z+=2
 game.tick(.01)
 game.pos.copy(r.returnSpot)
 game.tick(.01)
 assert.equal(prompts(),2)
 const before=scene.children.length
 const bells=()=>events.filter(type=>type==='bell').length
 const previous=bells()
 let rising=false,empty=false,landed=false,pickup=false
 const stage={story(actor,view){
  assert.notEqual(actor,game)
  if(actor.storyStone){
   assert.ok(r.won&&r.temple&&!rising)
   assert.equal(actor.lift,0)
   if(actor.storyStone.z>7)pickup=true
  }
  if(r.temple&&actor.pos.y>.7&&view.size>0)rising=true
  if(r.temple&&!view.size)empty=true
  if(!r.temple&&view.size===1&&actor.lift===0)landed=true
 }}
 const clip=returnSequence(stage,{event(){}},game,overlay,skip)
 assert.equal(r.won,area===3)
 assert.equal(r.canClaimMoonstone,false)
 if(skip)clip.advance(.1)
 else{
  for(let j=0;clip.advance(.05);j++)assert.ok(j<110)
  assert.equal(pickup,area===3)
  assert.ok(rising&&empty&&landed)
 }
 clip.close()
 assert.equal(scene.children.length,before)
 assert.ok(!r.temple&&!r.road&&!r.returnSpot)
 assert.ok(game.passage&&game.pos.z< -17)
 assert.equal(r.area,area)
 assert.equal(game.hp,health)
 assert.equal(r.boss.hp,0)
 assert.equal(r.won,area===3)
 assert.equal(bells()-previous,area===3?1:0)
 assert.ok(game.pet.distanceTo(game.pos)<2)
}
{
 const events=[],g=new Game(type=>events.push(type)),r=g.reaches
 // A player who declined the prompt can still take the stone by hand.
 previewRegion(g,new URLSearchParams('temple=4&return'))
 g.pos.z=-5.3
 assert.ok(r.canClaimMoonstone)
 g.interact()
 assert.ok(r.won&&!r.canClaimMoonstone)
 g.pos.copy(r.returnSpot)
 const clip=returnSequence({story(actor){assert.ok(!actor.storyStone)}},{event(){}},g,overlay,false)
 clip.advance(.5)
 clip.close()
 assert.equal(events.filter(type=>type==='bell').length,1)
 assert.ok(r.won&&!r.temple)
}
{
 const events=[],g=new Game(type=>events.push(type)),r=g.reaches
 previewRegion(g,new URLSearchParams('victory=2'))
 g.hp=10
 assert.ok(r.damage(g,10))
 assert.equal(events.at(-1),'rescue')
 assert.equal(g.hp,100)
 assert.equal(g.count,3)
 assert.equal(r.chamber,2)
 assert.equal(r.boss.hp,r.boss.max)
 const pos=g.pos.clone(),pet=g.pet.clone(),before=scene.children.length
 const audio=[],poses=[]
 const clip=rescueSequence({story(actor){
  assert.notEqual(actor,g)
  poses.push(actor.rescue)
 }},{event:name=>audio.push(name)},g,overlay,false)
 for(let j=0;clip.advance(.05);j++)assert.ok(j<100)
 clip.close()
 assert.ok(poses.some(p=>p.nudge>.8)&&poses.at(-1).rise===1)
 assert.equal(audio.filter(sound=>sound==='nuzzle').length,1)
 assert.ok(pos.equals(g.pos)&&pet.equals(g.pet))
 assert.equal(scene.children.length,before)
}
console.log('Passed Toto rescue, no victory healing, return prompts, transport and skips in all four temples')
