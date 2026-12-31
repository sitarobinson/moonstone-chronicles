import assert from 'node:assert/strict'
import {Game} from '../game.js'
import {lotPoint} from '../web/gameplay/sites.js'
import {loadHome,saveHome,settleWorld} from '../web/gameplay/lane.js'
import {arrangeFurniture,placementIssue,suggestedSpot,restoreFurniture,furniture,layout} from '../web/gameplay/furniture.js'

function stand(g,u,v,lot=1){
 const [x,z]=lotPoint(lot,u,v)
 g.pos.set(x,g.groundAt(x,z),z)
 g.pet.copy(g.pos)
 g.pet.z+=.67
}
function reload(g){
 const next=new Game()
 let data
 assert.ok(saveHome(g,{setItem:(_,value)=>{data=value}}))
 assert.ok(loadHome(next,{getItem:()=>data}))
 return next
}
const pose=(u,v,turn=0)=>({u,v,turn})
const everyone=layout.map(()=>true)
const clear=()=>furniture.map(()=>null)
const day=new Date(2026,8,3,12).getTime()
const night=new Date(2026,8,3,22).getTime()
{
 let g=new Game()
 settleWorld(g)
 g.setClock(day)
 g.startCottage()
 stand(g,0,1.3,0)
 g.coins=24
 const buy=type=>{
  for(let d=0;d<6;d++){
   g.setClock(day+d*86400000)
   const id=g.stock.find(i=>furniture[i].type===type)
   if(id===undefined)continue
   assert.ok(g.buyFurniture(id))
   assert.equal(g.buyFurniture(id),false)
   return id
  }
  assert.fail('No stock for type '+type)
 }
 const bedId=buy(2),tableId=buy(3)
 assert.equal(g.coins,11)
 assert.equal(g.home.placed[bedId],null)
 g=reload(g)
 assert.ok(g.home.readyAt&&g.home.owned[bedId])
 assert.ok(!arrangeFurniture(g,bedId,suggestedSpot(2)))
 g.finishCottage()
 assert.ok(!arrangeFurniture(g,bedId,suggestedSpot(2)),'Must be inside your own cottage')
 stand(g,0,4,2)
 assert.ok(!arrangeFurniture(g,bedId,suggestedSpot(2)))
 stand(g,0,4)
 assert.ok(!arrangeFurniture(g,0,suggestedSpot(0)),'Cannot place unowned items')
 assert.ok(!g.solid(...lotPoint(1,-6,-3.5)),'Storage has no collision')
 assert.ok(arrangeFurniture(g,bedId,pose(-3,1.9,1)))
 assert.ok(g.solid(...lotPoint(1,-4.15,1.9),.01))
 assert.ok(!g.solid(...lotPoint(1,-3,3.05),.01),'Rotated bed has a narrower depth')
 const bed=g.home.placed[bedId]
 for(const invalid of [pose(7,2),pose(0,4),pose(-2.9,-3),pose(NaN,2),pose(-4,2,1.5)]){
  assert.ok(!arrangeFurniture(g,bedId,invalid))
  assert.equal(g.home.placed[bedId],bed,'Rejected edit keeps the previous pose')
 }
 assert.ok(!arrangeFurniture(g,tableId,pose(-3,2)),'Cannot overlap a bed')
 assert.ok(arrangeFurniture(g,tableId,pose(3.1,2.85)))
 g=reload(g)
 assert.deepEqual(g.home.placed[bedId],bed)
 assert.equal(g.coins,11)
 g.setClock(night)
 stand(g,-3,3.65)
 assert.ok(g.canRestAtHome,'Moved bed works in the living room')
 g.interact()
 assert.equal(g.clock,night)
 assert.ok(g.closed)
 assert.ok(arrangeFurniture(g,bedId,pose(5.1,-3.1,1)))
 assert.ok(!g.canRestAtHome&&!g.solid(...lotPoint(1,-3,1.9)))
 stand(g,5.1,-1.25)
 assert.ok(g.canRestAtHome)
 assert.ok(arrangeFurniture(g,bedId,null))
 assert.ok(!g.canRestAtHome&&!g.solid(...lotPoint(1,5.1,-3.1)))
 g=reload(g)
 assert.ok(g.home.owned[bedId]&&!g.home.placed[bedId]&&g.home.placed[tableId])
 assert.equal(g.coins,11)
}
console.log('Passed storage, construction, ownership, custom placement, moving beds, packing and save round trips')

{
 const g=new Game()
 settleWorld(g)
 g.home.moved=true
 g.home.owned=everyone.slice()
 stand(g,0,4)
 // Each rear room has a clear approach to the counter from its door.
 for(const u of [-5,-1.45,1.45,5]){
  assert.ok(arrangeFurniture(g,5,pose(u,-4.2,3)))
  assert.ok(g.solid(...lotPoint(1,u,-4.2)))
  assert.ok(!g.solid(...lotPoint(1,u,-3.1)))
 }
 assert.ok(arrangeFurniture(g,5,null))
 assert.ok(arrangeFurniture(g,7,pose(-3,1.85,1)))
 for(const [u,v] of [[-3,1.85],[-4.8,.88],[-4.82,2.74]]){
  assert.ok(g.solid(...lotPoint(1,u,v)))
  assert.ok(!arrangeFurniture(g,3,pose(u,v)))
 }
 assert.ok(arrangeFurniture(g,7,null))
 assert.match(placementIssue(clear(),3,pose(2,2),[2,2],[4,2]),/Move away/)
 assert.match(placementIssue(clear(),3,pose(2,2),[4,2],[2,2]),/Toto/)
 assert.match(placementIssue(clear(),3,pose(-1.45,-.5)),/doorway/)
 assert.match(placementIssue(clear(),3,pose(0,3.8)),/doorway/)
 for(const [id,u,v] of [[5,-5.73,1.4],[9,-3.39,1.4],[4,-.3,1.4],[2,2.6,1.6]])assert.ok(arrangeFurniture(g,id,pose(u,v,1)))
 assert.match(placementIssue(g.home.placed,6,pose(5.5,1.45,1)),/path/,'A row of furniture cannot wall off the bedrooms')
 const legacy=restoreFurniture(everyone).slice(0,layout.length)
 assert.ok(legacy.every(Boolean))
 assert.deepEqual(restoreFurniture(everyone,legacy.map(p=>[p.u,p.v,p.turn])).slice(0,layout.length),legacy)
 const malformed=restoreFurniture(everyone,[[100,0,0],null,[1],[3,3,0],[3,3,0]])
 assert.ok(malformed[3]&&malformed.filter(Boolean).length===1)
}
console.log('Passed bath suite rotation, door clearance, exit routes and legacy layouts')

{
 const g=new Game()
 settleWorld(g)
 g.home.moved=true
 stand(g,0,1.3,0)
 const morning=new Date(2026,2,7,7).getTime()
 g.setClock(morning)
 const stock=g.stock
 assert.equal(new Set(stock.map(id=>furniture[id].type)).size,4)
 g.setClock(new Date(2026,2,8,6,59).getTime())
 assert.equal(g.stock,stock)
 g.setClock(new Date(2026,2,8,7).getTime())
 assert.ok(g.stock.every(id=>!stock.includes(id)))
 g.coins=99
 assert.ok(!g.buyFurniture(stock[0]))
 const purchases=[]
 for(let d=0;d<10;d++){
  g.setClock(new Date(2026,2,7+d,12).getTime())
  const copy=new Game()
  copy.setClock(g.clock)
  assert.deepEqual(copy.stock,g.stock)
  const id=g.stock.find(i=>furniture[i].type===0)
  if(id!==undefined){
   assert.ok(g.buyFurniture(id))
   purchases.push(id)
  }
 }
 assert.ok(purchases.length>=2)
 const restored=reload(g)
 stand(restored,0,4)
 assert.ok(arrangeFurniture(restored,purchases[0],pose(-2,2)))
 assert.ok(arrangeFurniture(restored,purchases[1],pose(2,2)))
 const again=reload(restored)
 for(const id of purchases)assert.ok(again.home.owned[id])
 assert.ok(again.home.placed[purchases[0]]&&again.home.placed[purchases[1]])
}
console.log('Passed local 7 AM rotation, repeat visits, stock checks and collectible finishes')
