import assert from 'node:assert/strict'
import {Group,Mesh,BoxGeometry,MeshBasicMaterial,InstancedMesh,PerspectiveCamera,FogExp2,Scene} from 'three'
import {sceneCache,sceneKey,releaseScene} from '../web/rendering/streaming.ts'
import {geometryBytes} from '../web/rendering/performance.ts'
import {createIslands} from '../web/scenes/islands.js'
import {Game,room} from '../game.js'
import {createStage} from '../web/scenes/stage.js'
import {scene as world} from '../world.js'
import {timeZoneSite} from '../web/rendering/sky.js'

const town={kind:'region',area:1},road={kind:'trail',area:1},crypt={kind:'temple',area:1,room:0}
assert.notEqual(sceneKey({kind:'region',area:4}),sceneKey({...crypt,area:0}))
assert.notEqual(sceneKey(road),sceneKey(town))
assert.notEqual(sceneKey({...crypt,room:1}),sceneKey(crypt))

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
 assert.equal(idle.length,1)
 idle.shift()()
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

// Real terrain, trails, all twelve chambers and an immediate second visit.
// This counts model buffers. It does not simulate WebGL or estimate FPS.
const scene=new Scene(),camera=new PerspectiveCamera(),game=new Game()
scene.fog=new FogExp2(0xffffff,.012)
const update=createIslands(scene)
const r=game.reaches
function show(){
 camera.position.copy(game.pos)
 camera.position.y+=4
 camera.position.z+=6
 camera.lookAt(game.pos)
 update(game,camera)
 scene.updateMatrixWorld()
 assert.ok(update.resources().length<=3)
 if(r.active)assert.ok(update.resources().some(land=>land.visible))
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
  for(let room=0;room<3;room++){
   r.trial.room=room
   show()
   assert.ok(scene.getObjectByName('temple:'+area+':'+room)?.visible)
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

// Exercise the live camera while it backs away from Pip after the editor
// has used its own preview scene. Only the GPU calls are stubbed.
{
 Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1})
 const stage=createStage({
  capabilities:{maxTextureSize:4096},extensions:{has:()=>false},
  domElement:{width:1280,height:720},setPixelRatio(){},setSize(){},
  setRenderTarget(){},getContext:()=>({checkFramebufferStatus:()=>1,FRAMEBUFFER_COMPLETE:1}),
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

 // Travel, the map and indoor lighting all share a single sky clock.
 const dome=world.getObjectByName('Local sky')
 const sun=world.children.find(o=>o.isDirectionalLight&&o.castShadow)
 const uniforms=dome.material.uniforms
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
   assert.equal(sun.intensity,1.45)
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
