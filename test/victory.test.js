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
