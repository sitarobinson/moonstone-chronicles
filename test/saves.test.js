import assert from 'node:assert/strict'
import {court} from '../web/gameplay/sites.js'
import {Game,chests} from '../game.js'
import {adventureSaves} from '../web/gameplay/saves.js'
import {saveHome,settleWorld} from '../web/gameplay/lane.js'
import {previewRegion} from '../web/studio/previews.js'

function local(){
 const entries=new Map()
 return {getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value)}
}

{
 const storage=local(),game=new Game(type=>{if(type==='loot')files.save(0)})
 const files=adventureSaves(game,storage)
 assert.equal(files.load(0),false)
 const stale=adventureSaves(new Game(),storage)
 assert.equal(stale.load(0),false)
 const grass=chests.findIndex(c=>c.x<0)
 game.pos.copy(chests[grass])
 game.opened[grass]=true
 game.lid[grass]=1
 game.interact()
 assert.equal(game.count,1)
 assert.equal(files.slots()[0].stones,1)
 assert.ok(!stale.save(0))
 const fresh=new Game(),next=adventureSaves(fresh,storage)
 assert.ok(next.load(0))
 assert.equal(fresh.count,1)
 assert.equal(fresh.collected[grass],true)
 assert.equal(fresh.lid[grass],1)
 assert.ok(next.save(1))
 previewRegion(fresh,new URLSearchParams('temple=1'))
 assert.ok(next.save(2))
 fresh.reset()
 assert.ok(next.save(0))
 assert.ok(next.load(2)&&fresh.passage)
 assert.equal(fresh.count,3)
 assert.ok(next.load(1)&&!fresh.passage)
 assert.equal(fresh.count,1)
 assert.ok(next.load(0)&&!fresh.count)
}

{
 const storage=local(),g=new Game(),files=adventureSaves(g,storage)
 g.pos.set(court.x-1,court.y,court.z)
 g.interact()
 assert.ok(files.save(1))
 const slot='moonstone.adventure.1'
 const save=JSON.parse(storage.getItem(slot))
 assert.equal(save.statueMoved,true)
 g.reset()
 assert.ok(files.load(1)&&!g.solid(court.x+.1,court.z))
 assert.equal(g.count,0)
 save.hoisted=true
 delete save.statueMoved
 storage.setItem(slot,JSON.stringify(save))
 g.reset()
 assert.ok(files.load(1)&&!g.solid(court.x+.1,court.z))
 assert.equal(g.count,0)
 save.hoisted=false
 storage.setItem(slot,JSON.stringify(save))
 assert.ok(files.load(1)&&g.solid(court.x+.1,court.z))
}
for(let area=0;area<4;area++){
 const storage=local(),events=[]
 const g=new Game(type=>events.push(type)),files=adventureSaves(g,storage)
 previewRegion(g,new URLSearchParams('temple='+(area+1)+'&inside&wing=1'))
 const r=g.reaches,p=r.wing
 g.hp=35
 g.potions=2
 g.coins=11
 g.statueAt=0
 g.roomKey=true
 g.coinGroups[area][0].taken=true
 const pickup=g.coinGroups[area][0]
 g.crates[2].base=g.crates[0]
 g.crates[2].x=g.crates[0].x
 g.crates[2].z=g.crates[0].z
 g.crates[2].y=g.crates[0].y+g.crates[2].h
 r.trial.lights.fill(true)
 r.trial.wings[1].solved=true
 r.trial.challenges[1].solved=true
 r.trails[0][123]=1
 if(p.kind==='path'){
  g.pos.copy(p.pads[p.start])
  g.tick(.01)
 }else if(p.kind==='echo')p.note=2
 else if(p.kind==='ice')p.turns[0]=5
 else p.turns[2]++
 assert.ok(files.save(1))
 g.reset()
 events.length=0
 assert.ok(files.load(1))
 assert.deepEqual(events,[])
 assert.ok(g.reaches!==r)
 assert.equal(g.hp,35)
 assert.equal(g.potions,2)
 assert.equal(g.coins,11)
 assert.ok(g.roomKey&&g.statueAt<0)
 assert.deepEqual(g.coinGroups[area][0],pickup)
 assert.ok(g.coinGroups[area][0].taken)
 assert.equal(g.crates[2].base,g.crates[0])
 assert.equal(g.reaches.area,area)
 assert.equal(g.reaches.chamber,3)
 assert.equal(g.reaches.sealCount,2)
 assert.deepEqual(g.reaches.wing.turns,p.turns)
 assert.deepEqual(g.reaches.wing.trail,p.trail)
 assert.equal(g.reaches.wing.note,p.note)
 assert.equal(g.reaches.trails[0][123],1)
 assert.ok(!g.reaches.onward)
 if(area<3){
  g.reaches.travel(g,area,{road:true,north:true})
  g.reaches.rested[area]=true
  if(area===1)g.reaches.sprouted=[true,false]
  assert.ok(files.save(3))
  g.reset()
  assert.ok(files.load(3))
  assert.ok(g.reaches.road)
  assert.equal(g.reaches.roadFrom,area+1)
  assert.equal(g.reaches.springAvailable(area),false)
  if(area===1)assert.deepEqual(g.reaches.sprouted,[true,false])
 }
 // Loading damaged data never applies even the successfully read fields.
 const old=g.reaches
 const bad=JSON.parse(storage.getItem('moonstone.adventure.1'))
 bad.hp=100
 bad.trials[3].wings[0].turns=null
 storage.setItem('moonstone.adventure.1',JSON.stringify(bad))
 assert.equal(files.load(1),false)
 assert.equal(g.hp,35)
 assert.equal(g.reaches,old)
 assert.equal(adventureSaves(g,null).save(1),false)
}
{
 const g=new Game(),storage=local()
 settleWorld(g)
 g.home.moved=true
 g.home.owned[2]=true
 g.home.completed=4
 assert.ok(saveHome(g,storage))
 const next=new Game(),files=adventureSaves(next,storage)
 assert.ok(files.load(0)&&next.home.moved)
 assert.equal(next.home.completed,4)
 assert.ok(files.save(0))
 next.reset()
 assert.ok(files.load(0))
 assert.ok(next.home.owned[2]&&next.reaches.won)
 assert.equal(next.home.completed,4)
}
{
 // Saves from the three-ring Snow Spire keep their progress.
 const g=new Game(),storage=local(),files=adventureSaves(g,storage)
 const spire=g.reaches.trials[3].challenges.findIndex(p=>p.kind==='spire')
 assert.ok(files.save(1))
 const slot='moonstone.adventure.1',save=JSON.parse(storage.getItem(slot))
 for(const [solved,values,expected] of [[false,[1,2,0],[1,2,0,0]],[true,[2,2,2],[2,2,2,2]]]){
  Object.assign(save.trials[3].challenges[spire],{solved,values})
  storage.setItem(slot,JSON.stringify(save))
  assert.ok(files.load(1))
  const p=g.reaches.trials[3].challenges[spire]
  assert.equal(p.solved,solved)
  assert.deepEqual(p.values,expected)
 }
}
console.log('Passed autosave, manual slots, stale tabs, reload, puzzle progress, four-ring spire, crossings and legacy homes')
