import {slideSeconds} from '../web/gameplay/sunstones.js'
import {gate,sanctuarySize,door,shrine,boundary,trailheads,origin,landing,farBank,exit,entrance} from '../web/gameplay/reaches.js'
import assert from 'node:assert/strict'
import {bankRadius,crossings,seedBeds} from '../web/gameplay/crossings.js'
import {worldLandmarks} from '../web/ui/worldMap.js'
import {Matrix4,Vector3,Box3,Color,Group,Mesh,SphereGeometry,BoxGeometry,MeshBasicMaterial,InstancedMesh,PerspectiveCamera,Fog,Scene} from 'three'
import {sceneCache,sceneKey,releaseScene} from '../web/rendering/streaming.ts'
import {batch} from '../web/rendering/batch.js'
import {createFace} from '../web/characters/face.js'
import {geometryBytes} from '../web/rendering/performance.ts'
import {createIslands} from '../web/scenes/islands.js'
import {buildChamber} from '../web/scenes/dungeon.js'
import {Game,room} from '../game.js'
import {hero} from '../web/rigs/hero.js'
import {previewRegion} from '../web/studio/previews.js'
import {createStage} from '../web/scenes/stage.js'
import {scene as world} from '../world.js'
import {clockSite,court,lotPoint} from '../web/gameplay/sites.js'
import {chairs,seatSide} from '../web/gameplay/porch.js'
import {timeZoneSite} from '../web/rendering/sky.js'

const town={kind:'region',area:1},road={kind:'trail',area:1},crypt={kind:'temple',area:1,room:0}
assert.notEqual(sceneKey({kind:'region',area:4}),sceneKey({...crypt,area:0}))
assert.notEqual(sceneKey(road),sceneKey(town))
assert.notEqual(sceneKey({...crypt,room:1}),sceneKey(crypt))

// Keep the original geometry and surface data at the window, and avoid
// drawing all the rings on tiny round details across the street.
{
 const goods=new Group(),fruit=new SphereGeometry(1,14,9),paint=new MeshBasicMaterial()
 for(let i=0;i<12;i++){
  const berry=new Mesh(fruit,paint)
  berry.scale.setScalar(.1)
  berry.position.set(i*.18,1,0)
  goods.add(berry)
 }
 batch(goods,()=>paint,true,12)
 const detail=goods.getObjectByProperty('isLOD',true),eye=new PerspectiveCamera()
 const [near,far]=detail.levels.map(level=>level.object)
 goods.updateMatrixWorld()
 function view(z){
  eye.position.z=z
  eye.updateMatrixWorld()
  detail.update(eye)
 }
 view(24)
 assert.ok(far.visible&&!near.visible)
 assert.ok(far.geometry.index.count<near.geometry.index.count/2)
 assert.equal(near.geometry.index.count,fruit.index.count*12)
 for(const index of far.geometry.index.array)assert.ok(index<near.geometry.attributes.position.count)
 for(const key of ['position','normal','color','uv']){
  assert.equal(far.geometry.attributes[key],near.geometry.attributes[key])
 }
 view(5)
 assert.ok(near.visible&&!far.visible)
}

// Eyes, brows and lips can move inside a fixed bound. Distant skin uses
// the same morph targets and returns to the full grid for a conversation.
{
 const head=new Group(),camera=new PerspectiveCamera()
 const animate=createFace(head,1,0xffe8d3,new Color(0x448aff),{villager:true})
 const face={shut:0,curious:.24,resolve:0,alarm:0,hurt:0,joy:0,lookX:0,lookY:0,smile:.77,part:.07,width:.066}
 let skin
 for(const pose of [face,{...face,shut:1,joy:1,part:1}]){
  animate(pose)
  head.traverse(node=>{
   if(!node.isMesh)return
   const geo=node.geometry,p=geo.attributes.position
   if(node.morphTargetInfluences)skin=node
   assert.ok(node.frustumCulled)
   for(let i=0;i<p.count;i++)
    assert.ok(Math.hypot(p.getX(i),p.getY(i),p.getZ(i))<=geo.boundingSphere.radius)
  })
 }
 const {geometry}=skin,full=geometry.drawRange.count
 camera.position.z=20
 camera.updateMatrixWorld()
 skin.onBeforeShadow(null,null,camera)
 assert.deepEqual(geometry.drawRange,{start:full,count:full/4})
 for(const index of geometry.index.array)assert.ok(index<geometry.attributes.position.count)
 camera.position.z=2
 camera.updateMatrixWorld()
 skin.onBeforeRender(null,null,camera)
 assert.deepEqual(geometry.drawRange,{start:0,count:full})
 animate.dispose()
}

// Simulate the idle scheduler, including a cancelled warm-up and a visit
// that happens before the scheduled callback has had a chance to run.
{
 const idle=[],built=[],freed=[]
 globalThis.window={requestIdleCallback:fn=>idle.push(fn)}
 const cache=sceneCache(function*(place){
  built.push(sceneKey(place))
  yield
 },land=>freed.push(land.name))
 cache.begin()
 const local=cache.visit(town)
 cache.finish(road,2)
 assert.equal(cache.has(road),false)
 assert.equal(cache.has(town),true)
 assert.equal(idle.length,1)
 idle.shift()()
 assert.ok(cache.has(road))
 cache.begin()
 assert.equal(cache.visit(town),local)
 cache.visit(road)
 cache.finish(crypt,2)
 assert.equal(cache.resources().length,3,'Protect both banks even when over budget')
 cache.begin()
 cache.visit(road)
 cache.finish(undefined,1)
 idle.shift()()
 assert.deepEqual(freed.sort(),['region:1','temple:1:0'])
 assert.deepEqual(built,['region:1','trail:1'])
 cache.finish(town)
 cache.begin()
 cache.visit(town)
 idle.shift()()
 assert.equal(built.length,3)
 cache.clear()
 assert.equal(cache.resources().length,0)
 delete globalThis.window
}

// Shared buffers are counted and freed once. Shared finishes survive an eviction.
{
 const root=new Group(),geo=new BoxGeometry(),shared=new BoxGeometry()
 const paint=new MeshBasicMaterial(),a=new Mesh(geo,paint),b=new InstancedMesh(geo,paint,4)
 const first=geometryBytes(a)
 root.add(a,b)
 assert.equal(geometryBytes(root),first+b.instanceMatrix.array.byteLength)
 root.add(new Mesh(shared,paint))
 let freed=0,instances=0
 geo.addEventListener('dispose',()=>freed++)
 b.addEventListener('dispose',()=>instances++)
 for(const item of [shared,paint])item.addEventListener('dispose',()=>assert.fail('Shared asset released'))
 releaseScene(root,new Set([shared]))
 assert.equal(freed,1)
 assert.equal(instances,1)
}

// Inspect the first build step before the floor is batched with the props.
// Each region keeps its own stone palette and the same flat walking height.
for(let area=0;area<4;area++)for(let room=0;room<7;room++){
 const root=new Group(),build=buildChamber(root,area,room)
 build.next()
 const stone=root.getObjectByName('Temple flagstones')
 assert.ok(stone,'Missing flagstones in temple '+area+', room '+room)
 const {geometry}=stone
 geometry.computeBoundingBox()
 const {min,max}=geometry.boundingBox
 assert.ok(min.x< -9.9&&min.z< -9.9&&max.x>9.9&&max.z>9.9)
 assert.equal(max.y,0)
 assert.ok(min.y<0)
 build.return()
 geometry.dispose()
}

// Real terrain, trails, all twenty-eight chambers and an immediate second visit.
// This counts model buffers. It does not simulate WebGL or estimate FPS.
const scene=new Scene(),camera=new PerspectiveCamera(),game=new Game()
scene.fog=new Fog(0xffffff,1,124)
const haze=scene.fog
const update=createIslands(scene)
{
 const wall=scene.getObjectByName('Sunvale perimeter')
 assert.ok(wall)
 const half=sanctuarySize.width/2
 let left=-Infinity,right=Infinity
 wall.traverse(obj=>{
  if(!obj.isMesh)return
  const p=obj.geometry.getAttribute('position')
  for(let i=0;i<p.count;i++){
   if(Math.abs(p.getZ(i)-gate.z)>1)continue
   const x=p.getX(i)-gate.x
   if(x<0)left=Math.max(left,x)
   else right=Math.min(right,x)
  }
 })
 // Allow for the small overlap between adjoining blocks of stone.
 for(const end of [-left,right])assert.ok(Math.abs(end-half)<.03,'Wall meets the temple corner without covering its windows')
}
const r=game.reaches
function show(){
 camera.position.copy(game.pos)
 camera.position.y+=4
 camera.position.z+=6
 camera.lookAt(game.pos)
 update(game,camera)
 scene.updateMatrixWorld()
 assert.equal(scene.fog,haze,'Moving between the town, bridges and temples keeps the same fog shader')
 assert.ok(update.resources().length<=3)
 if(r.active)assert.ok(update.resources().some(land=>land.visible))
}
// Check the whole range, including the triangles between sampled vertices.
{
 const range=scene.getObjectByName('World mountains')
 const p=range.geometry.attributes.position,index=range.geometry.index.array
 const north=entrance.z-sanctuarySize.depth+trailheads.reduce((z,head)=>z+head.z-landing.z+farBank.z-exit.z,0)
 let beyond=false
 for(let j=0;j<index.length;j+=3){
  const a=index[j],b=index[j+1],c=index[j+2]
  const x=p.getX(a),z=p.getZ(a)
  if(Math.abs(x)<1&&z<north)beyond=true
  const side=boundary.side+10
  assert.ok(Math.min(x,p.getX(b),p.getX(c))>side||Math.max(x,p.getX(b),p.getX(c))< -side||
   Math.max(z,p.getZ(b),p.getZ(c))<north-10||Math.min(z,p.getZ(b),p.getZ(c))>boundary.south+10,
   'Mountain slopes must clear the entire route from Sunvale through Cloudspire')
 }
 assert.ok(beyond,'Northern peaks beyond the Sky Temple')
 let summit=0
 for(let j=1;j<p.count;j++){
  if(p.getY(j)>p.getY(summit))summit=j
 }
 assert.ok(p.getZ(summit)<north-100)
 const angle=Math.atan2(p.getY(summit),-p.getZ(summit))
 assert.ok(angle>.25&&angle<.43,'Distant peaks visible over the village skyline')
 assert.equal(range.material.fog,false)
 // Changing the local origin at either end of a bridge must not move the peaks.
 for(const head of trailheads){
  game.pos.copy(head)
  show()
  for(let bank=0;bank<2;bank++){
   if(bank)game.pos.copy(farBank)
   const view=range.position.clone().sub(game.pos)
   r.crossBank(game,true)
   show()
   assert.ok(range.visible&&range.position.clone().sub(game.pos).distanceTo(view)<1e-6)
  }
 }
 assert.ok(Math.abs(range.position.x-origin)<boundary.side)
 r.travel(game,0)
 show()
 assert.equal(range.position.length(),0)
 console.log('Passed mountain clearance and alignment through every crossing')
}
function tour(){
 let peak=0
 for(let area=0;area<4;area++){
  if(area){
   // An explicit jump preloads only scenery. Cancelling can leave this
   // game untouched and the two surfaces can serve a subsequent crossing.
   const current=r.area
   for(let n=0;!update.prepareTravel(area);n++)assert.ok(n<1000)
   assert.equal(r.area,current)
   assert.equal(update.prepareTravel(area),true)
   r.travel(game,area-1,{road:true})
   show()
   const trail=scene.getObjectByName('trail:'+(area-1))
   const trees=trail.getObjectsByProperty('name','Waterside tree')
   const sides=new Set(),matrix=new Matrix4()
   for(const tree of trees){
    assert.ok(tree.isInstancedMesh)
    for(let j=0;j<tree.count;j++){
     tree.getMatrixAt(j,matrix)
     const pos=new Vector3().setFromMatrixPosition(matrix).applyMatrix4(tree.matrixWorld)
     const x=pos.x-origin
     assert.ok(crossings[area-1].banks.every(([a])=>Math.abs(x-a)>bankRadius+1),'Keep trunks clear of the playable banks')
     sides.add(Math.sign(x))
    }
   }
   assert.equal(sides.size,area===3?0:2,'Only the marsh and delta have wooded shores')
   game.pos.z=-6
   show()
   assert.ok(scene.getObjectByName('region:'+area)?.visible)
   r.travel(game,area)
   show()
   const land=scene.getObjectByName('region:'+area)
   assert.ok(land?.visible)
   assert.ok(land.userData.trees.length>20)
   assert.ok(new Set(land.userData.trees.map(t=>t.model.children[0].geometry)).size<=10)
   if(area!==3){
    const tile=land.getObjectByProperty('isLOD',true)
    assert.ok(tile?.levels[0].object.children.some(m=>m.isInstancedMesh))
    camera.position.set(0,100,0)
    camera.updateMatrixWorld()
    tile.update(camera)
    assert.equal(tile.getCurrentLevel(),1)
    tile.getWorldPosition(camera.position)
    camera.updateMatrixWorld()
    tile.update(camera)
    assert.equal(tile.getCurrentLevel(),0)
   }
   peak=Math.max(peak,geometryBytes(scene,update.resources()))
  }
  r.travel(game,area,{temple:true})
  for(let room=0;room<7;room++){
   r.trial.room=room
   show()
   const chamber=scene.getObjectByName('temple:'+area+':'+room)
   assert.ok(chamber?.visible)
   chamber.traverse(mesh=>{
    if(mesh.isMesh)assert.ok(mesh.material.isMaterial,'Invalid material in '+chamber.name)
   })
   assert.ok(!scene.getObjectByName('World mountains').visible)
  }
 }
 r.travel(game,0)
 show()
 assert.ok(update.resources().length<=1)
 update.clear()
 assert.equal(update.resources().length,0)
 return {peak,retained:geometryBytes(scene)}
}
const first=tour(),second=tour()
assert.equal(first.retained,second.retained)
assert.ok(second.peak<128*1024*1024,'Check memory growth of the non-village scenery')
console.log('Passed scene preloading, disposal, camera detail levels and repeated tours')

// The first seed bed shares its island with a spring. The spring has a
// slightly longer reach, so the flower must still work after the heal.
for(const [i,road] of crossings.entries()){
 r.travel(game,i,{road:true})
 const [x,z]=road.rest
 game.pos.set(origin+x,0,z+2.2)
 game.hp=50
 show()
 const trail=scene.getObjectByName('trail:'+i)
 const spring=trail.getObjectByName('Resting spring')
 assert.ok(spring.visible&&spring.getObjectByName('Spring water'))
 r.tick(game,0)
 show()
 assert.equal(game.hp,100)
 assert.ok(!spring.visible)
 assert.ok(!worldLandmarks(game).some(m=>m.short==='Spring'))
 if(i===1){
  const flowers=trail.getObjectsByProperty('name','Lotus seed bed')
  const bridge=trail.getObjectByName('Lily bridge')
  assert.deepEqual(flowers.map(m=>m.visible),[true,true])
  assert.ok(worldLandmarks(game).some(m=>m.short==='Lotus'))
  for(const [j,[a,b]] of seedBeds.entries()){
   game.pos.set(origin+a,0,b)
   r.tick(game,0)
   show()
   assert.deepEqual(flowers.map(m=>m.visible),[false,j===0])
   assert.equal(bridge.visible,j===1)
   assert.equal(game.solid(origin+6,-18),!bridge.visible)
  }
  assert.ok(!worldLandmarks(game).some(m=>m.short==='Lotus'))
 }
 // Rebuild the crossing as seen from the next region.
 update.clear()
 r.travel(game,i+1)
 game.pos.z=10
 show()
 const rebuilt=scene.getObjectByName('trail:'+i)
 assert.ok(!rebuilt.getObjectByName('Resting spring').visible)
 if(i===1){
  assert.ok(rebuilt.getObjectByName('Lily bridge').visible)
  assert.ok(rebuilt.getObjectsByProperty('name','Lotus seed bed').every(m=>!m.visible))
 }
}
{
 r.travel(game,0,{temple:true,room:6})
 const [[x,z,radius]]=r.challenge.sites
 game.pos.set(shrine+x,0,z+radius+.57)
 function checkRock(rock,key){
  show()
  const hall=scene.getObjectByName('temple:0:6')
  assert.equal(hall.getObjectByName('Cracked rock').visible,rock)
  assert.equal(hall.getObjectByName('Loose brass key').visible,key)
  assert.equal(game.solid(shrine+x,z),rock)
 }
 checkRock(true,false)
 assert.ok(game.bomb())
 checkRock(false,true)
 assert.doesNotMatch(r.task,/rubble/)
 game.interact()
 checkRock(false,false)
 update.clear()
 checkRock(false,false)
 assert.equal(r.onward,false)
 game.pos.set(shrine,0,-7.4)
 game.interact()
 assert.ok(r.onward)
 checkRock(false,false)
 update.clear()
}
console.log('Passed one-use springs, lotus beds, lily bridge and brass key cleanup')

// Exercise the live camera while it backs away from Pip after the editor
// has used its own preview scene. Only the GPU calls are stubbed.
{
 Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1})
 const stage=createStage({
  capabilities:{maxTextureSize:4096},extensions:{has:()=>false},
  domElement:{width:1280,height:720},setPixelRatio(){},setSize(){},
  setRenderTarget(){},getRenderTarget:()=>null,getContext:()=>({checkFramebufferStatus:()=>1,FRAMEBUFFER_COMPLETE:1}),
  render(){}
 })
 const walker=new Game(undefined,stage.flowers,true)
 stage.previewCharacter(walker,{x:0,y:0,width:640,height:640},'pair')
 function walk(key,steps){
  walker.keys.add(key)
  for(let i=0;i<steps;i++){
   walker.tick(1/90)
   if(i%5===0)stage.frame(walker,1/18)
  }
  walker.keys.clear()
 }
 walk('arrowup',92)
 walk('arrowleft',68)
 walk('arrowup',297)
 assert.equal(walker.room,0)
 assert.equal(room(walker.pet.x,walker.pet.z),0)
 walk('arrowdown',234)
 assert.equal(walker.room,-1)
 assert.equal(room(walker.pet.x,walker.pet.z),-1)
 console.log('Passed shop camera and companion round trip after character preview')

 // Orbit next to the tower and on both sides of the obelisk reveal.
 // The tower stays solid even when it cuts away for the camera.
 const byTower=new Game(undefined,stage.flowers,true)
 const building=world.getObjectByName('Clocktower pennant').parent
 const bell=world.getObjectByName('Sunvale bell')
 const clockHand=world.getObjectByName('Hour hand')
 byTower.pitch=.34
 for(const [x,z] of [[0,clockSite.z-2.7],[2.73,clockSite.z-1],[4.25,court.z],[3.55,court.z+1.17]]){
  assert.ok(!byTower.solid(x,z))
  byTower.pos.set(x,byTower.groundAt(x,z),z)
  for(let i=0;i<24;i++){
   byTower.yaw=i*Math.PI/12
   byTower.face=-byTower.yaw
   stage.frame(byTower,1/30)
   assert.ok(hero.visible&&stage.camera.position.distanceTo(byTower.pos)>5.5)
   assert.equal(bell.visible,building.visible)
   assert.equal(clockHand.parent.visible,building.visible)
   if(!x&&i===0)assert.ok(!building.visible&&byTower.solid(clockSite.x,clockSite.z))
   if(!x&&i===12)assert.ok(building.visible)
  }
 }
 console.log('Passed tower cutaway, reappearance and orbit around the obelisk')

 // Keep the normal follow view across the forecourt and through the open arch.
 const temple=world.getObjectByName('Sunvale temple')
 for(const open of [false,true]){
  const visitor=new Game(undefined,stage.flowers,true)
  visitor.count=open?3:0
  visitor.face=0 // Walking north, away from the camera.
  const {camera}=stage
  for(const distance of [10,8.1,7.9,4,1.2,...(open?[.9,.12]:[])]){
   const z=gate.z+distance
   visitor.pos.set(gate.x,visitor.groundAt(gate.x,z),z)
   visitor.pet.copy(visitor.pos)
   stage.frame(visitor,0)
   assert.ok(hero.visible,'Stay in third person approaching the temple')
   assert.equal(camera.position.z-z,8)
   assert.equal(camera.fov,53)
  }
  // Cut away only the obstructing temple. Turning back restores the facade.
  visitor.yaw=Math.PI
  stage.frame(visitor,0)
  assert.ok(hero.visible&&!temple.visible)
  visitor.yaw=0
  stage.frame(visitor,0)
  assert.ok(temple.visible)
  assert.ok(visitor.solid(gate.x+2,gate.z))
  const west=world.getObjectByName('West temple wall'),east=world.getObjectByName('East temple wall')
  assert.equal(world.getObjectByName('Firefly Marsh gate').parent,west)
  for(const side of [-1,1]){
   visitor.pos.set(side*5.75,visitor.groundAt(side*5.75,gate.z+1.08),gate.z+1.08)
   visitor.yaw=-side*Math.PI*.62
   stage.frame(visitor,0)
   assert.ok(hero.visible&&!temple.visible)
   assert.equal(west.visible,side>0)
   assert.equal(east.visible,side<0)
   assert.ok(visitor.solid(visitor.pos.x,gate.z))
   visitor.yaw=0
   stage.frame(visitor,0)
   assert.ok(temple.visible&&west.visible&&east.visible)
  }
 }
 console.log('Passed locked and open Sunvale temple camera approaches')

 // Walk out at an angle and back out while still looking into the hall.
 // Holding the same key must keep carrying the traveler away from the door.
 for(let area=0;area<4;area++)for(const key of ['w','s']){
  const visitor=new Game(undefined,stage.flowers,true)
  previewRegion(visitor,new URLSearchParams('temple='+(area+1)+'&inside&exit'))
  assert.ok(visitor.reaches.temple)
  // Looking back from the hall must keep the entrance wall and the
  // opening together, even at the edge of the playable floor.
  for(const z of [2.41,door.z-.05]){
   visitor.pos.z=z
   stage.frame(visitor,0)
   const entrance=world.getObjectByName('temple:'+area+':0').userData.walls[2]
   assert.ok(entrance.visible&&entrance.userData.threshold)
   assert.ok(Math.abs(stage.camera.position.z)<door.z)
  }
  const yaw=key==='w'?Math.PI+.12:.12,pitch=.16
  visitor.yaw=yaw
  visitor.pitch=pitch
  visitor.keys.add(key)
  stage.frame(visitor,0)
  visitor.tick(1/60)
  assert.ok(!visitor.reaches.temple&&visitor.reaches.area===area)
  const start=visitor.pos.z
  // The other three paths bend around ridges after the first few steps.
  const frames=area?32:96
  for(let i=0;i<frames;i++){
   if(i)visitor.tick(1/60)
   if(i%4)continue
   stage.frame(visitor,1/15)
   assert.deepEqual([visitor.yaw,visitor.pitch],[yaw,pitch])
   assert.ok(hero.visible,'Stay in third person leaving temple '+area)
   const {camera}=stage
   camera.updateMatrixWorld()
   const feet=visitor.pos.clone(),crown=feet.clone()
   crown.y+=3.1
   for(const point of [feet,crown])assert.ok(Math.abs(point.project(camera).y)<.92,'Frame the full traveler at temple '+area)
   if(!area){
    const followZ=visitor.pos.z+8*Math.cos(yaw)*Math.cos(pitch)
    assert.ok(Math.abs(camera.position.z-followZ)<.001)
    assert.equal(camera.fov,53)
    if(!i)assert.equal(temple.visible,key==='s')
   }
  }
  assert.ok(visitor.pos.z>start+(area?2.4:7))
  if(!area)assert.ok(temple.visible)
 }
 console.log('Passed forward and backward exits at all four temples')

 const explorer=new Game(undefined,stage.flowers,true)
 previewRegion(explorer,new URLSearchParams('temple=1&inside&restored&day'))
 for(const [side,target] of [[0,1],[2,0],[1,3],[0,5],[2,3],[3,0],[3,6],[0,4],[2,6],[1,0]]){
  explorer.reaches.crossDoor(explorer,side)
  assert.equal(explorer.reaches.chamber,target)
  for(const angle of [0,.88,Math.PI/2,Math.PI]){
   explorer.yaw=angle
   stage.frame(explorer,0)
   const room=world.getObjectByName('temple:0:'+target)
   assert.ok(room.userData.walls.every(w=>w.visible))
   const eye=stage.camera.position
   assert.ok(Math.abs(eye.x-shrine)<9&&Math.abs(eye.z)<9)
  }
 }
 // The three gems light up in west, centre, east order, even after changing rooms.
 const hall=world.getObjectByName('temple:0:0')
 const trial=explorer.reaches.trial
 trial.wings[0].solved=false
 trial.lights.fill(false)
 for(const expected of [[false,false,true],[true,false,true],[true,true,true]]){
  trial.wings[0].solved=expected[0]
  trial.lights.fill(expected[1])
  stage.frame(explorer,0)
  assert.deepEqual([0,1,2].map(j=>hall.getObjectByName('Seal gem '+j)
   .material.color.getHex()===0x50ffe1),expected)
  assert.equal(hall.userData.bars.visible,!expected.every(Boolean))
 }
 const shopper=new Game(undefined,stage.flowers,true)
 for(const yaw of [-Math.PI/2,Math.PI/2]){
  shopper.yaw=yaw
  shopper.face=-yaw
  for(const x of [13.9,14.5,16.5,18.9,20.5]){
   shopper.pos.set(x,shopper.groundAt(x,-13),-13)
   stage.frame(shopper,0)
   assert.ok(hero.visible&&stage.camera.fov===53,'Walking past the Weaver should keep the town view')
  }
 }
 // Check both porch orientations, including the keyboard and drag limits.
 for(const house of [2,3]){
  const guest=new Game(undefined,stage.flowers,true)
  const [x,z]=lotPoint(house,chairs[0][0]*seatSide(house),8.16)
  guest.pos.set(x,guest.groundAt(x,z),z)
  guest.lookAround(.43,.12)
  guest.interact()
  for(let i=0;i<120;i++)guest.tick(1/90)
  stage.frame(guest,0)
  const front=stage.camera.position.clone()
  guest.keys.add('arrowright')
  for(let i=0;i<50;i++)guest.tick(1/90)
  guest.keys.clear()
  stage.frame(guest,0)
  const right=stage.camera.position.clone()
  assert.ok(Math.abs(front.z-right.z)>2)
  guest.lookAround(-1.5,10)
  stage.frame(guest,0)
  assert.ok((front.z-right.z)*(front.z-stage.camera.position.z)<0)
  assert.ok(stage.camera.position.y>front.y)
  const high=stage.camera.position.clone()
  guest.lookAround(0,1)
  stage.frame(guest,0)
  assert.deepEqual(stage.camera.position,high)
  guest.lookAround(0,-10)
  stage.frame(guest,0)
  assert.ok(stage.camera.position.y<front.y)
  guest.lookAround(-guest.porchSeat.yaw,.272)
  const heights={}
  for(const sign of [-1,1]){
   guest.lookAround(sign*1.6)
   const {viewer}=guest.porchSeat
   guest.lookAround(sign*1.6)
   stage.frame(guest,0)
   assert.equal(guest.porchSeat.viewer,viewer)
   heights[viewer]=stage.camera.position.y
   guest.lookAround(sign*(Math.PI*2-3.2))
   stage.frame(guest,0)
   assert.equal(guest.porchSeat.viewer,null)
   assert.ok(stage.camera.position.distanceTo(front)<1e-6)
  }
  assert.ok(heights.hero>heights.toto+.25)
  assert.equal(guest.prompt,'Stand up')
  guest.interact()
  for(let i=0;i<90;i++)guest.tick(1/90)
  assert.ok(!guest.porchSeat)
  assert.deepEqual([guest.yaw,guest.pitch],[.43,.12])
 }
 console.log('Passed both seated perspectives, full turns and restored walking view')

 const climber=new Game(undefined,[],true)
 const obelisk=world.getObjectByName('Sun obelisk')
 const cover=world.getObjectByName('Stair cover')
 const flag=world.getObjectByName('Clocktower pennant')
 const cloth=flag.geometry.attributes.position
 climber.pos.set(court.x-1,court.y,court.z)
 stage.frame(climber,0)
 const initial=cloth.array.slice()
 assert.equal(obelisk.position.x,court.plinth/2)
 assert.ok(Math.abs(new Box3().setFromObject(obelisk,true).max.y-10.65)<.01,'Sun clears the uphill shops')
 assert.equal(cover.visible,true)
 climber.interact()
 for(const fraction of [.5,1,0,1]){
  climber.t=climber.statueAt+slideSeconds*fraction
  stage.frame(climber,0)
  assert.equal(obelisk.position.x,court.plinth/2+court.length*fraction)
  assert.equal(cover.visible,fraction<1)
  if(cover.visible)assert.equal(cover.scale.x,1-fraction)
  assert.ok(cloth.array.every(Number.isFinite))
  for(let j=0;j<cloth.count;j++)if(initial[3*j]===0)
   assert.deepEqual(cloth.array.slice(3*j,3*j+3),initial.slice(3*j,3*j+3))
  if(fraction)assert.notEqual(cloth.array.at(-1),initial.at(-1))
  else assert.deepEqual(cloth.array,initial)
 }
 // Facing along each of the four controls must keep forward straight
 // ahead throughout the descent and on the landing.
 for(const offset of [0,1.5,3.5]){
  climber.pos.x=court.x+offset
  climber.pos.y=climber.groundAt(climber.pos.x,court.z)
  for(let i=0;i<8;i++){
   climber.yaw=i*Math.PI/4
   climber.face=-climber.yaw
   stage.frame(climber,0)
   const direction=stage.camera.getWorldDirection(climber.pos.clone())
   const alignment=direction.x*Math.sin(climber.yaw)-direction.z*Math.cos(climber.yaw)
   assert.ok(alignment>.99999*Math.hypot(direction.x,direction.z))
  }
 }
 console.log('Passed obelisk reveal, stair controls, anchored flag, wind and animation rewind')
 const crate=climber.crates[0]
 climber.pos.set(crate.x,crate.y,crate.z)
 for(const side of [-1,1]){
  climber.yaw=side*Math.PI/2
  stage.frame(climber,0)
  const eye=stage.camera.position
  assert.ok(eye.y>crate.y+3)
  assert.ok(eye.x>crate.x-crate.w/2&&eye.x<crate.x+crate.w)
 }
 console.log('Passed rooftop camera clearance on the delivery crates')

 // Travel, the map and indoor lighting all share a single sky clock.
 const dome=world.getObjectByName('Local sky')
 const sun=world.children.find(o=>o.isDirectionalLight&&o.castShadow)
 const interior=world.getObjectByName('Dawn interior lights')
 const lamps=interior.children.filter(o=>o.isSpotLight||o.isPointLight)
 assert.equal(lamps.length,5)
 assert.equal(lamps.filter(o=>o.castShadow).length,1)
 const visitor=new Game(undefined,stage.flowers,true)
 for(const room of [0,1,2,6,4,3,5,0]){
  visitor.reaches.travel(visitor,0,{temple:true,room})
  stage.frame(visitor,0)
  const pilot=[0,2,4].includes(room)
  assert.equal(interior.visible,pilot)
  assert.equal(sun.visible,!pilot)
  assert.equal(!!world.background.isDataTexture,pilot)
  const hall=world.getObjectByName('temple:0:'+room)
  const motes=hall.getObjectByName('Sunlit dust')
  const glass=hall.getObjectsByProperty('name','Dawn stained glass')
  const pools=hall.getObjectsByProperty('name','Stained glass on flagstones')
  assert.equal(glass.length,room===0?4:0)
  for(const name of ['Dawn window light','Stained glass on flagstones','Sunlit dust']){
   const counts=hall.userData.walls.map(wall=>wall.getObjectsByProperty('name',name).length)
   assert.deepEqual(counts,room===0?[2,0,0,0]:[0,0,0,0])
  }
  const key=lamps.find(lamp=>lamp.isSpotLight)
  if(pilot){
   assert.ok(world.fog.far<94)
   const north=lamps.filter(l=>l.isPointLight&&l.position.z===-9)
   assert.equal(north.length,2)
   for(const light of north)assert.equal(light.position.y,room===0?3.2:room===4?1.91:2.57)
   if(room!==0)assert.ok(key.position.distanceTo(new Vector3(-8.86,4.69,-3.16))<1)
  }else assert.equal(world.fog.far,94)
  if(room===0){
   // Only the gallery has a matched pair beside the entrance, leaving
   // the two side doorways free of stained glass.
   const windows=hall.userData.walls.map(wall=>glass.filter(p=>p.parent===wall))
   assert.deepEqual(windows.map(row=>row.length),[2,0,2,0])
   assert.deepEqual(windows[2].map(p=>p.position.x),[-4.78,4.78])
   const sunlit=windows[0][0].material,shaded=windows[2][0].material
   assert.equal(windows[2][1].material,shaded)
   assert.equal(shaded.map,sunlit.map)
   for(const channel of ['r','g','b'])assert.ok(shaded.color[channel]<sunlit.color[channel])
   const pane=windows[0].find(p=>p.position.x<0)
   const source=hall.worldToLocal(pane.getWorldPosition(new Vector3()))
   assert.ok(source.x<0&&source.z<0)
   assert.ok(Math.hypot(key.position.x-source.x,key.position.z-source.z)<1)
   // Projections share the glass pattern and stay below combat warnings.
   for(const pool of pools){
    const wall=pool.parent.parent
    assert.equal(pool.material.uniforms.glass.value,wall.getObjectByName('Dawn stained glass').material.map)
    assert.equal(pool.material.depthWrite,false)
    assert.ok(pool.position.y<.055&&pool.renderOrder<0)
   }
   // Sunlight follows the sky clock. Nothing streams in after dark.
   const {sunlight}=pools[0].material.uniforms
   const levels=['day','night','day'].map(mode=>{
    stage.sky.select(mode,visitor.t)
    stage.frame(visitor,0)
    assert.equal(pools[0].material.visible,mode==='day')
    assert.equal(hall.getObjectByName('Dawn window light').material.visible,mode==='day')
    assert.equal(motes.material.uniforms.sunlight,sunlight)
    return [sunlight.value.r,sunlit.color.r,key.intensity]
   })
   assert.equal(levels[1][0],0)
   for(let j=0;j<3;j++)assert.ok(levels[1][j]<levels[0][j]&&levels[2][j]===levels[0][j])
   assert.ok(levels[1][2]>0,'Lanterns keep the gallery lit at night')
   for(const t of [7.2,2.1]){
    visitor.t=t
    stage.frame(visitor,0)
    assert.equal(motes.material.uniforms.clock.value,t)
   }
  }
 }
 console.log('Passed Dawn room lighting, gallery-only stained glass and reversible dust')
 const uniforms=dome.material.uniforms
 const ridges=world.getObjectByName('World mountains').material.uniforms
 for(const property of ['horizon','dusk','gold','sun'])assert.equal(ridges[property],uniforms[property])
 const {sky}=stage,now=new Date('2026-06-21T16:49:30Z')
 sky.site=timeZoneSite('America/New_York',-240)
 const time=walker.t
 const materials=new Map()
 world.traverse(node=>{
  if(node.material?.name)materials.set(node.material.name,node.material)
 })
 const panes=materials.get('Window light'),halo=materials.get('Lantern halo')
 for(const mode of ['day','night']){
  sky.select(mode,time,now)
  const night=Number(mode==='night')
  function outdoors(){
   stage.frame(walker,0)
   assert.ok(dome.visible)
   assert.ok(sun.visible&&!interior.visible)
   assert.equal(uniforms.dusk.value,night)
   assert.equal(sun.intensity<2,!!night)
   assert.ok(world.fog.color.equals(uniforms.horizon.value))
   assert.equal(sky.mode,mode)
   assert.equal(walker.t,time)
  }
  for(let area=0;area<4;area++){
   walker.reaches.travel(walker,area)
   outdoors()
   if(!area){
    assert.equal(panes.visible,!!night)
    assert.equal(halo.visible,!!night)
    stage.overhead(walker,0,0,16)
    assert.equal(halo.visible,false)
    assert.equal(panes.visible,!!night)
   }
   walker.reaches.travel(walker,area,{temple:true})
   stage.frame(walker,0)
   assert.equal(dome.visible,false)
   assert.equal(interior.visible,area===0)
   assert.equal(sun.visible,area!==0)
   if(area)assert.equal(sun.intensity,1.45)
   const encounters=world.getObjectByName('Encounters')
   stage.overhead(walker,0,0,16)
   assert.equal(encounters.visible,false)
   stage.frame(walker,0)
   assert.equal(encounters.visible,true)
   walker.reaches.leaveTemple(walker)
   outdoors()
   if(area<3){
    walker.reaches.travel(walker,area,{road:true})
    outdoors()
   }
  }
 }
 sky.select('auto',time,now)
 assert.equal(sky.mode,'auto')
 console.log('Passed day and night across four regions, three crossings, the map and temple exits')
}
