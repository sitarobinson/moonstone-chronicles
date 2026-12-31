import assert from 'node:assert/strict'
import {shrine} from '../web/gameplay/temples.js'

// Deliberately use the same prompts and actions as the player.
export function solveMixed(hero,fight){
 const r=hero.reaches,f=r.sentry,p=r.challenge
 assert.ok(f.hp&&!r.cleared&&!r.battleLocked)
 if(fight){
  while(f.hp)r.hit(hero,f)
  assert.ok(!r.cleared,'Defeating a sentry does not solve the room')
 }
 const near=j=>{
  const [x,z,radius]=p.sites[j]
  hero.pos.set(shrine+x,0,z+radius+.57)
  assert.ok(!hero.solid(hero.pos.x,hero.pos.z),p.name+' needs a reachable control')
 }
 const use=(...steps)=>{
  for(const j of steps){
   near(j)
   assert.ok(hero.prompt,p.name+' control '+j)
   hero.interact()
  }
 }
 switch(p.kind){
  case 'sun':
   hero.t=(Math.ceil(hero.t*.68/Math.PI)+.5)*Math.PI/.68
   use(0)
   assert.ok(!p.solved)
   hero.t+=Math.PI/.68/2
   use(0)
   break
  case 'key':
   hero.pos.set(shrine,0,-7.4)
   assert.match(hero.prompt,/Locked/)
   hero.interact()
   assert.ok(!p.solved)
   near(0)
   assert.ok(hero.bomb())
   use(0)
   assert.ok(!r.onward)
   hero.pos.set(shrine,0,-7.4)
   assert.equal(hero.prompt,'Unlock door')
   hero.interact()
   break
  case 'moth':
   use(0)
   for(let j=0;j<=180;j++){
    hero.pos.set(shrine-4+8*j/180,0,3.6-3.7*j/180)
    hero.tick(1/60)
   }
   break
  case 'moons':use(0,1,1,3,2,3);break
  case 'roots':use(1,0,2);break
  case 'frogs':use(1,0,2);break
  case 'spire':
   use(0,2,0,2)
   assert.equal(p.selected,0,'An illegal move keeps the lifted ring')
   use(1,2,1,0,2,1,0,1,2,0,2)
   break
  case 'prism':use(2,0,1);break
 }
 assert.equal(f.hp,fight?0:f.max)
 assert.ok(r.cleared,p.name+' solved')
}
