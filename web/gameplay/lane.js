import {completeWings} from './temples.js'
import {scatterCoins} from './coins.js'
import {backyardBlocked} from './backyards.js'
import {porchBlocked} from './porch.js'
import {lane,laneX,floor,lotPoint,lotDepth,ranchWidth,porchDepth} from './sites.js'
import {regions} from './regions.ts'
import {furniture,layout,partitions,bathFixtures,restoreFurniture} from './furniture.js'
export {furniture,layout,partitions,bathFixtures,passages} from './furniture.js'

export const favors=[
 ['Lio',1,'lantern seed','porch lanterns','Could you ask one of the Gloamwood creatures for a lantern seed? They’re friendly again now. I’ll light your porch.','There we are. Now you’ll always find your way home.','Your map hangs beside your father’s. I left the paw prints in.'],
 ['Fern',2,'orchid cutting','window boxes','Ask one of the Orchid Wilds creatures for a cutting. I’ll plant it by your windows.','Those orchids love the morning sun. Watch for them by your windows!','That little sprig of wildmint has taken over my garden.'],
 ['Mira',3,'snow silk','a woven rug','The creatures in Cloudspire spin the softest snow silk. Bring some and I’ll weave you a rug.','A soft rug for tired feet. All six of them, counting Toto’s.','Toto keeps falling asleep in my basket of yarn.'],
 ['Pip',1,'moonberry','a tea tray','Will you ask one of the Gloamwood creatures for a moonberry? I have a new tart recipe.','I left a tray of tarts at your cottage. Tell me what you think!','I can tell when Toto’s coming. I hear those little feet on the steps.'],
 ['Bram',2,'sunfruit pip','a fruit tree','I’d love to grow sunfruit here. Could you ask a friend in the Orchid Wilds for a pip?','Your very own sunfruit tree! I’ll be over in time for the first crop.','I’ve started keeping a basket of apples by the door for travelers.'],
 ['Nell',3,'cloud tuft','Toto’s cushion','Could you bring a tuft of cloud fluff from one of the Cloudspire creatures? It’s for Toto.','Go on, Toto. Try out your new cushion at home!','I still set two places at breakfast. Habits form fast in Sunvale.']
].map(([name,area,item,reward,request,thanks,chat])=>({name,area,item,reward,request,thanks,chat}))
const [storeX,storeZ]=lane[0]
const sidewalk=i=>lotPoint(i,0,lotDepth(i)+porchDepth+.54)[0]
export const locals=[
 {name:'Rowan',role:'Furniture maker',x:storeX+.72,z:storeZ,turn:-Math.PI/2,y:floor(storeX,storeZ)},
 {name:'Ivy',role:'Neighbor',house:2,x:sidewalk(2),z:.95},
 {name:'Kit',role:'Neighbor',house:2,x:sidewalk(2),z:8},
 {name:'Otis',role:'Neighbor',house:3,x:sidewalk(3),z:-9.15},
 {name:'Poppy',role:'Neighbor',house:3,x:-laneX,z:-2.5,afterFeast:true}
]
const smallTalk=[
 ['I’m Ivy. My daughter Kit and I live in the green cottage. She picked out both windows in the roof.','Kit wants to grow moonflowers like yours. I promised her a little patch of our garden.'],
 ['I’m Kit! Mum and I live in the green house. See that red wagon? I built it with Rowan!','Mum says Toto can come play any time. I’ll give him a ride in my wagon!'],
 ['Just me in the red cottage. I used to travel too. Then I planted a pear tree and stayed to see it flower.','Living on my own suits me, but I’m glad you and Toto moved in just down the lane.'],
 ['I’m staying with my grandpa Otis for a little while.','Kit and I painted a heart on your door, so Toto knows which house is his!']
]
export function neighborLine(person,moved){
 return smallTalk[person.local-1][Number(moved)]
}
export const nightClerk={
 name:'June',role:'Night clerk',
 hello:'Welcome to Amberlight Lodge. I’m June. Shall I show you and Toto upstairs?',
 later:'I’ve kept the little lamp on for you. Ready to go upstairs?'
}
export const lotFloor=i=>floor(lane[i][0],lane[i][1])+.01
const [gardenX,gardenZ]=lotPoint(1,-3.5,lotDepth(1)+1.5)
export const garden={x:gardenX,z:gardenZ}
const near=(a,b,d)=>Math.hypot(a.x-b.x,a.z-b.z)<d
export function newHome(){
 return {moved:false,readyAt:0,completed:0,gift:false,owned:furniture.map(()=>false),placed:furniture.map(()=>null),planted:0}
}

export function roomName(i,u,v){
 if(v>-.5)return u>2?'Kitchen & dining':'Living room'
 if(u< -2.9)return i===2?'Ivy’s bedroom':i===3?'Otis’s bedroom':'Bedroom'
 if(u<0)return 'Bathroom'
 if(u<2.9)return 'Laundry room'
 return i===2?'Kit’s bedroom':'Study'
}
export const kitBed=[5.93,-3.57,2.03,2.44]
export function laneRoom(x,z){
 return lane.findIndex(([a,b],i)=>Math.abs(x-a)<lotDepth(i)&&Math.abs(z-b)<(i?ranchWidth:3.6))
}
export function laneLocked(g,i){
 return i===1?!g.home.moved:g.closed
}
export function laneBlocked(g,x,z,r,camera){
 for(let i=0;i<lane.length;i++){
  const [a,b]=lane[i],side=Math.sign(a)
  const u=(z-b)*side,v=(a-x)*side
  if(i&&(i!==1||g.home.moved)&&backyardBlocked(i,u,v,r,camera))return true
  const depth=lotDepth(i),width=i?ranchWidth:3.6
  if(Math.abs(u)>width+.24+r||v< -depth-.31-r||v>depth+(i?porchDepth:1.45)+r)continue
  if(i===1&&!g.home.moved){
   if(g.home.readyAt&&Math.abs(v)<depth+.31+r)return true
   continue
  }
  if(i&&v>depth&&porchBlocked(i,u,v-depth,r,g.home.completed>=5))return true
  if(v>depth+.24+r)continue
  if(Math.abs(u)>width-.12-r||v< -depth+.13+r)return true
  const entering=laneLocked(g,i)&&g.laneRoom!==i&&v<=(a-g.pos.x)*side
  if(v>depth-.15-r&&(camera||Math.abs(u)>.85-r||g.laneDoors[i]<.87||entering))return true
  if(g.laneDoors[i]>.87&&Math.abs(u+.89)<r+.09&&v>depth-1.78-r)return true
  if(!i){
   if(Math.abs(u)<1.29+r&&v<.47+r||v< -2.27+r||
    u< -1.9+r&&Math.abs(v-.52)<.77+r||u>1.31-r&&v< -2.1+r||
    u< -1.44+r&&v< -.58+r||Math.hypot(u-2.28,v-.72)<.72+r)return true
   continue
  }
  const overlaps=([cx,cz,w,d])=>Math.abs(u-cx)<w*.5+r&&Math.abs(v-cz)<d*.5+r
  if(partitions.some(overlaps))return true
  if(i===1){
   if(g.home.placed.some(item=>item&&item.boxes.some(overlaps)))return true
  }else if(layout.some(overlaps)||bathFixtures.some(overlaps)||i===2&&overlaps(kitBed))return true
 }
 if(g.home.moved&&Math.abs(x-garden.x)<.84+r&&Math.abs(z-garden.z)<.58+r)return true
 return !g.closed&&g.locals.some(n=>Math.hypot(x-n.x,z-n.z)<.46+r&&
  Math.hypot(x-n.x,z-n.z)<Math.hypot(g.pos.x-n.x,g.pos.z-n.z))
}
export function laneTime(g){
 for(const n of g.locals){
  if(!n.local)continue
  const base=locals[n.local],t=g.t*.58+1.9*n.local
  const walk=Math.cos(t)
  const z=base.z+1.55*Math.sin(t)
  if(Math.hypot(n.x-g.pos.x,g.pos.z-z)<1.33){n.walk=0;continue}
  n.time=g.t
  n.z=z
  n.walk=Math.abs(walk)*.58
  n.turn=Math.atan2(-.26*Math.sign(n.x),walk)
 }
}
export function favorTask(g){
 const {name,item,area}=g.favor
 return g.home.gift?'Bring the '+item+' to '+name:'Ask a friendly creature in '+regions[area]+' for a '+item+' for '+name
}
export function friend(g){
 const r=g.reaches
 if(!g.home.moved||!r.active||r.road||r.temple)return
 const f=r.nearest(g.pos,r.creatures)
 if(f&&near(g.pos,f.pos,2.9)&&r.visibleFrom(g.pos,f))return f
}
export function gardenAction(g){
 if(!g.home.moved||!near(g.pos,garden,2.05))return ''
 const planted=g.home.planted
 return !planted?'Plant moonflowers':planted===-1?'Water moonflowers':
  g.t>=planted?'Gather moonflowers':'Tend moonflowers'
}

// Older builds saved only cottage life under this key.
const key='moonstone.sunvale'
export function homeData(g){
 if(!g.home.moved&&!g.home.readyAt)return null
 const {completed,gift,owned,planted,readyAt}=g.home
 const placed=g.home.placed.map(p=>p&&[p.u,p.v,p.turn])
 return {completed,gift,owned,placed,readyAt,planted:planted>0?Math.max(.01,planted-g.t):planted}
}
export function saveHome(g,storage){
 const home=homeData(g)
 if(!home)return
 try{
  const pickups=g.coinGroups.flat()
  storage.setItem(key,JSON.stringify({...home,coins:g.coins,found:g.reaches.found,pickups:pickups.map(p=>p.taken),
   coinChoices:pickups.map(p=>p.choice),outfit:g.outfit,totoOutfit:g.totoOutfit,match:g.match}))
  return true
 }catch{return false}
}
export function settleWorld(g){
 const r=g.reaches
 g.done=true
 g.count=r.lit=3
 g.lid.fill(1)
 for(const field of [g.collected,g.opened,r.fires,r.visited,r.crossed,r.sprouted,r.rested])field.fill(true)
 for(const boss of r.bosses)boss.hp=0
 for(const trial of r.trials){
  trial.lights.fill(true)
  completeWings(trial)
  for(const rival of trial.guards)rival.hp=0
 }
 for(const trail of r.trails)trail.fill(1)
 r.restoreMoonstone()
}
export function restoreHome(g,s){
 if(!s||!Number.isSafeInteger(s.completed)||s.completed<0||
  !Array.isArray(s.owned)||![4,layout.length,furniture.length].includes(s.owned.length)||!Number.isFinite(s.planted))return false
 const readyAt=Number.isSafeInteger(s.readyAt)&&s.readyAt>0?s.readyAt:0
 g.home={moved:!readyAt,readyAt,completed:s.completed,gift:!!s.gift,
  owned:furniture.map((_,i)=>!!s.owned[i]),planted:s.planted}
 g.home.placed=restoreFurniture(g.home.owned,readyAt?[]:s.placed)
 return true
}
export function loadHome(g,storage){
 try{
  const s=JSON.parse(storage.getItem(key))
  if(!Number.isSafeInteger(s?.coins)||s.coins<0||!restoreHome(g,s))return false
  settleWorld(g)
  g.coins=s.coins
  for(const field of ['outfit','totoOutfit'])if(Number.isInteger(s[field])&&s[field]>=0&&s[field]<5)g[field]=s[field]
  g.match=!!s.match
  g.reaches.found=g.reaches.found.map((_,i)=>!!s.found?.[i])
  g.coinGroups=scatterCoins(s.pickups,s.coinChoices)
  return true
 }catch{return false}
}
