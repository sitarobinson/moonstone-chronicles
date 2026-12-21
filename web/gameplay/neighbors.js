import {neighborLine,favors} from './lane.js'
import {world,sites} from './sites.js'
const [bakerX,bakerZ]=world(0,2.1,.6)
const [weaverX,weaverZ]=world(3,1.33,.26)
const [hostX,hostZ]=world(4,-1.96,-2.26)
const [mapX,mapZ]=world(2,-1.2,.15)
// Offsets in the grocer's own frame, shared with the picking rig and camera.
export const fruitTrees=[[-4.72,4.06],[-4.72,6.32],[3.1,5.47]].map(([u,v])=>world(5,u,v))
export const fruitBushes=[[0,-.71,.34],[0,.77,.76],[1,.57,.72],[2,-.89,-.18],[2,.76,-.37]]
 .map(([i,dx,dz])=>[fruitTrees[i][0]+dx,fruitTrees[i][1]+dz])
export const produceCounter=world(5,0,-1.96)
export const treeSide=z=>Math.sign(z-sites[5][1])
// Keep the walking lanes through the square and in front of each door open.
export const neighbors=[
 {name:'Pip',role:'Baker',delay:0,room:0,x:bakerX,z:bakerZ,question:'What did Toto find?',
  hello:'Oh, those ears! Toto can hear a honey loaf coming out of the oven from three streets away.',
  tip:'He dug flour out of a chest at the bakery. There was something shining under it. Take a look inside!',
  later:'When the bell rang, every loaf in my oven rose at once. I’ve been giving bread away all morning.',
  advice:'Look for the spring off the wooden walkways in the marsh. A sip will put you right as rain.'},
 {name:'Lio',role:'Mapmaker',room:2,x:mapX,z:mapZ,question:'How do I read the map?',
  hello:'I was drawing the village when a blue dragon sneezed on my ink. See that big blue lake? That’s my house.',
  tip:'Press V and choose Local map. Tap a cottage to zoom in. A check marks a sunstone you’ve collected.',
  later:'I’ve left the far side of the marsh blank. You’ll have to draw that bit for me.',
  advice:'Walk a little way down each fork. Your local map remembers the paths you’ve seen, even after you turn back.'},
 {name:'Fern',role:'Herbalist',stock:3,side:0,slot:3,soldBatch:-1,x:4.5,z:1.85,time:0,walk:0,turn:0,pour:0,question:'May I buy a red potion?',
  hello:'Toto has a knack for finding wildmint. He has a knack for rolling in it, too.',
  tip:'You can buy from me here or in the garden. A red potion costs three coins and restores 2¼ hearts.',
  later:'Three little flowers in Gloamwood have started glowing again. They always wake up in the same order.',
  advice:'Count the sparks floating over the flowers. Start with one spark, then two, then three.'},
 {name:'Mira',role:'Weaver',room:3,x:weaverX,z:weaverZ,turn:-1.26,question:'May I try on some outfits?',
  hello:'I saved a little fabric from each dress. Shall we make Toto a matching cape?'},
 {name:'Nell',role:'Innkeeper',room:4,x:hostX,z:hostZ,turn:1.33,question:'Yes, check us in.',
  hello:'Would you like the room upstairs? I’ve made up a little bed for Toto beside yours.',
  later:'Your room is ready. Shall I take you and Toto upstairs again?'},
 {name:'Bram',role:'Grocer',x:fruitTrees[0][0]+.27,z:fruitTrees[0][1]-1.57,time:0,room:-1,turn:0,question:'What’s in season?',
  hello:'Apples, oranges and pears, all picked right outside the shop!',
  tip:'There’s a chest by the scale at the grocery. The path to the left of the door leads right to it.',
  later:'These trees are full of fruit again. I can barely keep up!',
  advice:'Fern sells red potions at Wildmint. I always carry one on a long trip.'}
]
export const replies={
 nap:'We did, thank you!',upstairs:'Yes, take us upstairs.',decline:'No, thanks.',
 another:'I’d like another, please.',buy:'I’ll take one.',leave:'Maybe later.',bye:'See you later!'
}
export function conversation(g,person){
 if(person.local===0&&g.home?.readyAt)return ['I’m still working on your cottage. Want me to set a few pieces aside for you?']
 if(person.local===0)return g.reaches.won?['The cottage keys are yours! What would make it feel like home?']:
  ['Welcome to Cedar & Peg! I’m Rowan. I make everything here, right down to the little brass handles.',
   'Once the Moonstone is safe, come back and see me about a place of your own.']
 if(person.local!==undefined)return [neighborLine(person,g.home.moved)]
 if(person.room===4){
  if(g.returnedFromRoom)return ['Hope you enjoyed your nap!',person.name==='June'?
   'I’m glad! Toto slept right through the clock striking the hour.':'I’m glad! I could hear Toto snoring all the way down here.']
  return [g.roomKey?person.later:person.hello]
 }
 if(g.reaches.won){
  const favor=favors.find(f=>f.name===person.name)
  if(g.home?.moved&&favor&&g.favor===favor)return [favor.request]
  if(favor)return [favor.chat]
 }
 if(person.room===3)return [person.hello]
 const {hello,tip,later,advice}=person
 if(g.done)return [later,advice]
 if(g.count===3)return ['All three sunstones! Look for the copper dome at the north wall. The doors should be open now.',tip]
 return [hello,tip]
}

// Fern pauses at each bed, turns to walk, then turns back to the flowers.
export const beds=[4.5,5.55,6.6]
const rounds=[0,1,2,1]
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const gardenCycle=73
export const potionReady=49.15,shelfTime=54.5
export const cabinet={x:13.07,z:6.16,halfWidth:1.06,halfDepth:.79}
// Each pair shares a column. Fill the recessed position before the front.
const spaces=[[0,2],[3,0],[1,1],[2,1]]
export const shelfSize=spaces.length*2
export const shelfHeight=row=>.46+.61*row
export function potionSlot(index){
 const [column,row]=spaces[index%spaces.length]
 const front=index>=spaces.length
 return {x:cabinet.x-(front?.59:.216),y:shelfHeight(row),
  z:cabinet.z+(column-1.5)*.46+(front?.043:-.043)}
}
// Take the centre aisle past the kettle, then turn towards the selected row.
export function shelfTrip(t,slot,start={x:10.88,z:2.09,turn:Math.PI}){
 const phase=Math.min(t,7-t)
 const ramp=(a,b)=>smooth((phase-a)/(b-a))
 const target=potionSlot(slot)
 const out=ramp(.36,1.86),along=ramp(1.86,2.95)
 const aisle=start.z>4.45?start.z:4.08
 const x=start.x+(12.02-start.x)*out+(target.x-12.70)*along
 const z=start.z+(aisle-start.z)*out+(target.z-.32-aisle)*along
 const bearing=Math.atan2(12.02-start.x,aisle-start.z)
 const second=Math.atan2(target.x-12.70,target.z-.32-aisle)
 const turn=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f
 const reverse=t>3.5?Math.PI:0
 let yaw=turn(start.turn,bearing+reverse,ramp(0,.43))
 yaw=turn(yaw,second+reverse,ramp(1.62,2.1))
 yaw=turn(yaw,Math.PI/2,ramp(2.75,3.06))
 return {x,z,turn:yaw,walk:Math.sin(Math.PI*out)+Math.sin(Math.PI*along)}
}
export function tendGarden(time,slot=3){
 const clock=time%gardenCycle
 if(clock>=51&&clock<58)return {time,room:1,pour:0,...shelfTrip(clock-51,slot)}
 const t=clock>=58?clock-9:clock
 if(t<24){
  const stop=Math.floor(t/6),phase=t%6
  const a=beds[rounds[stop]],b=beds[rounds[(stop+1)%4]]
  const stride=smooth((phase-4)/1.55)
  return {time,x:a+(b-a)*stride,z:1.85,room:-1,walk:Math.sin(Math.PI*stride),
   turn:Math.sign(b-a)*Math.PI/2*smooth((phase-3.56)/.52)*(1-smooth((phase-5.48)/.52)),
   pour:smooth((phase-.23)/.73)*(1-smooth((phase-2.61)/.81))}
 }
 // Use the same path in reverse when the bottles are full.
 const phase=clock>=59?91-t:Math.min(t,40)
 const ramp=(a,b)=>smooth((phase-a)/(b-a))
 const lane=ramp(28,30.6),shop=ramp(30.6,37.2),counter=ramp(37.2,40)
 const x=4.5+6.38*shop,z=1.85+2.15*lane-1.91*counter
 const turn=Math.PI*(.5*ramp(30.1,31.15)+.5*ramp(36.7,37.73)+
  (clock>=59?ramp(27.8,28.6)-ramp(40,41):0))
 const walk=[lane,shop,counter].reduce((v,f)=>v+Math.sin(Math.PI*f),0)
 return {time,x,z,room:x>8?1:-1,walk,turn,pour:0}
}

// Carry the can down the same path as the herbs, then set it down
// beside the workbench. Keep the brewing clock paused during this trip.
export const canStoredAt=12.2
export function bringCanInside(seconds){
 const packing=Math.min(13,seconds)
 const {x,z,turn,walk,room}=tendGarden(28+Math.min(11,packing))
 return {x,z,turn,walk:packing>=11?0:walk,room,pour:0,packing}
}

// Walk around the end of the counter, along the aisle and up to the shelves.
// Reverse the same path empty-handed after setting the loaf down.
export const bakeCycle=58
export function delivery(time){
 const t=time%bakeCycle
 const back=t>=50
 const phase=back?99-t:t
 const ramp=(a,b)=>{
  const f=Math.max(0,Math.min(1,(phase-a)/(b-a)))
  return f*f*(3-2*f)
 }
 const aisle=ramp(42,44),cross=ramp(43.8,48),reach=ramp(47.9,48.8)
 const u=2.1-4.32*cross,v=.6-1.77*aisle-.53*reach
 const [x,z]=world(0,u,v)
 const turn=Math.PI/2*(-ramp(41.55,42.25)+ramp(43.4,44.35)-ramp(47.4,48.2))
 const walk=Math.sin(Math.PI*aisle)+Math.sin(Math.PI*cross)+Math.sin(Math.PI*reach)
 return {x,z,walk,turn:back?turn+Math.PI*(ramp(41.5,42.2)-ramp(48.3,49)):turn}
}

// Six fruits per crate. Turn into the grocery aisle before crossing the sill.
export const harvestCycle=58
export const orchardCycle=harvestCycle*fruitTrees.length
export function harvest(time){
 const t=time%harvestCycle
 const ramp=(a,b)=>{
  const f=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return f*f*(3-2*f)
 }
 const lane=ramp(13,16.3)-ramp(53.4,56.7)
 const shop=ramp(16.3,21.8)-ramp(47.8,52.65)
 const row=Math.floor(time/harvestCycle)%fruitTrees.length
 const [a,b]=fruitTrees[t<45?row:(row+1)%fruitTrees.length]
 const side=treeSide(b),[cx,cz]=sites[5]
 const turn=Math.PI*(side===1?
  -ramp(12.1,13)+.5*ramp(15.78,16.65)+ramp(46.9,47.8)-.5*ramp(52.65,53.4):
  1-ramp(12.1,13)-.5*ramp(15.78,16.65)+ramp(46.9,47.8)+.5*ramp(52.65,53.4))
 const x=(a+side*.27)*(1-shop)+(cx-1.31)*shop
 const z=cz+(b-side*1.57-cz)*(1-lane)-.33*(ramp(23,24)-ramp(44,45))
 return {time,x,z,turn,room:x<cx+3?5:-1,walk:Math.sin(Math.PI*lane)+Math.sin(Math.PI*shop)}
}
