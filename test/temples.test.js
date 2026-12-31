import assert from 'node:assert/strict'
import {Game} from '../game.js'
import {adventureSaves} from '../web/gameplay/saves.js'
import {challenges} from '../web/gameplay/wingChallenges.js'
import {phaseOf} from '../web/gameplay/duels.js'
import {completeWings,puzzles,shrine} from '../web/gameplay/temples.js'
import {watchDoors,doorSequence} from '../web/story/doors.js'
import {solveMixed} from './solveMixed.js'

const kinds=[...puzzles.flat(),...challenges.flat()].map(p=>p.kind)
assert.equal(new Set(kinds).size,16)
const entries=new Map()
const storage={getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value)}

for(let area=0;area<4;area++){
 for(const room of [5,6])for(const fight of [false,true]){
  const g=new Game(),r=g.reaches,watch=watchDoors()
  const saves=adventureSaves(g,storage)
  r.travel(g,area,{temple:true,room})
  r.trial.lights.fill(true)
  r.trial.wings[0].solved=true
  r.trial.wings[1].solved=room===5
  r.trial.challenges[room===5?1:0].solved=true
  assert.equal(watch(r),undefined)
  assert.ok(r.openSide(room===5?2:1),'Mixed rooms always allow retreat')
  solveMixed(g,fight)
  const shot=watch(r)
  assert.equal(shot.room,room===5?0:6)
  assert.equal(watch(r),undefined)
  assert.ok(saves.save(1)&&saves.load(1))
  assert.equal(watch(g.reaches),undefined,'No replay after restore')
  assert.ok(g.reaches.cleared)
  assert.equal(g.reaches.sentry.hp,fight?0:r.sentry.max)
  g.reaches.crossDoor(g,room===5?2:0)
  assert.equal(g.reaches.chamber,room===5?3:4)
 }
 const g=new Game(),r=g.reaches,watch=watchDoors()
 r.travel(g,area,{temple:true})
 watch(r)
 completeWings(r.trial)
 r.trial.lights.fill(true)
 assert.equal(watch(r).room,0)
 for(const room of [1,2]){
  r.crossDoor(g,0)
  assert.equal(r.chamber,room)
  const close=watch(r)
  assert.ok(close.closing&&close.side===2)
  assert.ok(g.solid(shrine,7.84))
  g.pos.set(shrine,0,7)
  g.interact()
  assert.equal(r.chamber,room,'Interaction cannot bypass the bars')
  r.crossDoor(g,2)
  assert.equal(r.chamber,room)
  if(room===1){
   for(const f of r.foes)while(f.hp){
    r.hit(g,f)
    if(r.defended)assert.ok(!r.openSide(2)&&!r.onward&&!watch(r))
   }
  }else{
   for(let phase=1;phase<=2;phase++){
    r.boss.hp=r.boss.max*(3-phase)/3+1
    g.t+=1
    r.hit(g,r.boss)
    assert.equal(phaseOf(r.boss),phase)
    assert.ok(r.guardianWard)
    g.t+=.52
    const before=r.boss.hp
    r.hit(g,r.boss)
    assert.equal(r.boss.hp,before)
    g.t=r.next+.01
    r.tick(g,.01)
    g.t=r.strike.at+.01
    r.tick(g,.01)
    assert.ok(!r.guardianWard&&!watch(r)&&r.battleLocked)
   }
   r.boss.hp=1
   r.hit(g,r.boss)
  }
  const open=watch(r)
  assert.equal(open.side,room===1?0:2)
  assert.ok(r.openSide(2)&&!g.solid(shrine,7.84))
  const frames=[],stage={story:(shot,v)=>frames.push(v.grille.amount)}
  const clip=doorSequence(stage,{event(){}},g,{style:{setProperty(){}}},false,open)
  const t=g.t
  for(let j=0;j<18;j++)if(!clip.advance(.1))break
  clip.close()
  assert.ok(frames[0]===0&&frames.some(n=>n>0&&n<1)&&frames.at(-1)===1)
  assert.equal(g.t,t)
  assert.equal(watch(r),undefined)
 }
 for(const room of [1,0]){
  r.crossDoor(g,2)
  assert.equal(r.chamber,room)
  assert.equal(watch(r),undefined)
 }
}
{
 const g=new Game(),files=adventureSaves(g,storage)
 g.reaches.travel(g,0,{temple:true,room:6})
 g.pos.set(shrine-4.3,0,4)
 assert.ok(g.bomb())
 g.interact()
 assert.ok(files.save(1)&&files.load(1))
 const r=g.reaches
 assert.ok(!r.onward&&r.sentry.hp===r.sentry.max)
 g.pos.set(shrine,0,-7.4)
 assert.equal(g.prompt,'Unlock door')
 g.interact()
 assert.ok(r.onward&&g.prompt==='Orrery')
 assert.ok(files.save(1)&&files.load(1)&&g.reaches.onward)
}
{
 const g=new Game(),files=adventureSaves(g,storage)
 files.save(1)
 const key='moonstone.adventure.1',old=JSON.parse(storage.getItem(key))
 old.energy=0
 old.enemies.splice(0,4,0,2,4,5)
 for(const t of old.trials){delete t.sentries;delete t.challenges}
 old.trials[0].wings[0].solved=true
 storage.setItem(key,JSON.stringify(old))
 assert.ok(files.load(1))
 assert.deepEqual(g.reaches.bosses.map(f=>f.hp),[0,6,12,15])
 assert.ok(g.reaches.trial.challenges[0].solved&&!g.reaches.trial.sentries[0].hp)
}
console.log('Passed eight mixed puzzles with and without combat, all mandatory battle gates, phases, cutscenes and legacy saves')
