import assert from 'node:assert/strict'
import {Game} from '../game.js'
import {watchHud} from '../web/ui/hud.js'

// The render callback is the only connection from the frame loop to the React HUD.
{
 const hero=new Game(),updates=[]
 const sync=watchHud(hero,state=>updates.push(state))
 sync()
 for(let i=1;i<=600;i++){
  hero.t=i/60
  hero.yaw+=.025
  hero.energy=100-i/8
  hero.pos.z-=.001
  sync()
 }
 assert.equal(updates.length,1,'Motion and stamina must not re-render the HUD')
 hero.hp=90
 hero.potions=1
 hero.bombReady=hero.t+2
 sync()
 assert.equal(updates.length,2)
 assert.equal(updates.at(-1).hp,90)
 assert.equal(updates.at(-1).canDrink,true)
 for(let i=1;i<=125;i++){
  hero.t=10+i/60
  sync()
 }
 assert.deepEqual(updates.map(state=>state.bombSeconds),[0,2,1,0])
 hero.sleeping=true
 sync()
 assert.equal(updates.at(-1).prompt,'Get up')
 hero.reset()
 sync()
 assert.deepEqual(updates.at(-1),updates[0])
 console.log('Passed HUD render counts, cooldown, sleep and reset')
}
