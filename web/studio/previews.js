import {MathUtils} from 'three'
import {gate,entrance,temples} from '../gameplay/reaches.js'
import {orchardCycle,gardenCycle,shelfTime,shelfSize} from '../gameplay/neighbors.js'
import {sites,world,stairCorners} from '../gameplay/sites.js'

export function previewRegion(game,params){
 // Optional walk-up preview. Restart always returns to ordinary play.
 const crossing=params.has('crossing')
 const region=params.has('region')
 const preview=region?Number(params.get('region'))-1:crossing?Number(params.get('crossing')):params.has('bell')?0:Number(params.get('temple'))-1
 if(Number.isInteger(preview)&&preview>=(crossing?1:0)&&preview<temples.length){
  const r=game.reaches
  game.count=3
  game.opened.fill(true)
  game.collected.fill(true)
  game.lid.fill(1)
  game.done=preview>0
  for(let j=0;j<preview;j++){
   r.bosses[j].hp=0
   r.visited[j]=r.crossed[j]=true
  }
  if(preview>=(region?2:1))r.lit=3
  if(preview>=(crossing?3:2))r.sprouted.fill(true)
  if(preview>=(region?3:2))for(const w of r.wisps)w.hp=0
  if(!region&&preview===3)r.fires.fill(true)
  if(region){
   if(preview)r.travel(game,preview)
   if(params.has('front'))game.yaw=Math.PI-game.face
   if(preview===1&&params.has('bramble')){
    const shell=r.rollers[0]
    game.pos.copy(shell.pos)
    game.pos.x-=7.25
    game.pet.copy(game.pos)
    game.pet.z+=1.15
    game.yaw=Math.PI/2
    game.face=-game.yaw
    shell.next=3.3
    r.survey(game.pos)
   }
   if(preview===2&&params.has('wisp')){
    const wisp=r.wisps[params.get('wisp')==='2'?1:0]
    game.pos.copy(wisp.pos)
    game.pos.x+=3.25
    game.pos.z+=4.75
    game.pet.copy(game.pos)
    game.pet.x+=1
    game.face=Math.atan2(3.25,4.75)
    r.survey(game.pos)
   }
  }else if(crossing)r.travel(game,preview-1,{road:true})
  else if(params.has('bell')){
   r.trial.room=2
   r.boss.hp=1
   r.travel(game,0,{temple:true})
  }
  else{
   if(preview)r.travel(game,preview,{north:true})
   game.pos.copy(preview?entrance:gate)
   game.pos.z+=preview?6.1:10
   game.pos.y=game.groundAt(game.pos.x,game.pos.z)
   game.pet.copy(game.pos)
   game.pet.x+=1
   game.yaw=game.face=0
   r.survey(game.pos)
   if(params.has('inside')){
    game.enterGate()
    if(preview===3&&params.has('chimes')){
     r.trial.lights[0]=r.trial.lights[1]=true
     game.pos.copy(r.plates[2])
    }else if(params.has('stairs')){
     r.trial.lights.fill(true)
     if(params.has('guardian')){
      r.trial.room=1
      for(const foe of r.trial.guards)foe.hp=0
     }
     game.pos.z=-3.1
     game.pos.x+=1.83
    }else if(params.has('exit')){
     game.yaw=Math.PI
     game.face=-game.yaw
     game.pos.z=2.41
     game.pos.x-=1.83
    }
    game.pet.copy(game.pos)
    game.pet.x+=1
   }
  }
 }
}

export function previewVillage(game,params,stage,hud){
 const meet=game.neighbors.find(person=>person.name.toLowerCase()===params.get('meet'))
 const shop=Number(params.get('shop'))-1
 if(params.has('brew')&&!game.reaches.active){
  const fern=game.neighbors[2]
  fern.time=MathUtils.clamp(Number(params.get('brew'))||0,0,gardenCycle)
  const shelf=params.has('shelf'),pot=params.has('cauldron')
  if(shelf)fern.slot=fern.stock=shelfSize-1
  if(fern.time>=shelfTime)fern.stock=shelf&&fern.time>=58?3:fern.stock+1
  if(shelf&&fern.time>=58)fern.side=1
  game.tick(0)
  const inside=fern.room===1
  const x=pot?11.36:shelf?9.46:inside?8.84:2.45,z=pot?4.16:shelf?4.32:inside?2.3:2.82
  game.pos.set(x,game.groundAt(x,z),z)
  game.pet.copy(game.pos)
  game.pet.z+=.94
  game.yaw=pot?Math.atan2(10.84-x,z-6.44):shelf?Math.atan2(13.48-x,z-5.95):
   Math.atan2(fern.x-x,z-fern.z+(inside?.36:0))
  game.face=-game.yaw
  game.pitch=pot?.28:inside?.113:.16
  stage.frame(game,0)
  hud()
  if(params.has('buy')&&game.neighbor===fern)game.interact()
 }else if(params.has('harvest')&&!game.reaches.active){
  const grocer=game.neighbors[5]
  grocer.time=MathUtils.clamp(Number(params.get('harvest'))||0,0,orchardCycle)
  game.tick(0)
  const indoors=grocer.room===5
  const x=indoors?12.45:grocer.x-2.36,z=indoors?13.16:grocer.z+(grocer.z>15?.72:-.72)
  game.pos.set(x,game.groundAt(x,z),z)
  game.pet.copy(game.pos)
  game.pet.z+=.81
  game.yaw=Math.atan2(grocer.x-x,z-grocer.z)
  game.face=-game.yaw
  game.pitch=.09
  if(indoors)game.open[5]=1
  stage.frame(game,0)
  hud()
 }else if(params.has('delivery')&&!game.reaches.active){
  const [x,z]=world(0,.1,2.45)
  game.pos.set(x,game.groundAt(x,z),z)
  game.pet.copy(game.pos)
  game.pet.z+=.78
  game.open[0]=1
  game.yaw=-1.48
  game.pitch=.1
  game.face=-game.yaw
  game.t=40
  stage.frame(game,0)
  hud()
 }else if(sites[shop]&&!game.reaches.active){
  const upper=params.has('upstairs')
  const [s,f]=stairCorners[shop]
  const [x,z]=upper?world(shop,.61*s,1.27*f):world(shop,0,.94)
  const [a,b]=world(shop,2.45,.08)
  game.pos.set(x,game.groundAt(x,z),z)
  game.pet.copy(game.pos)
  game.pet.z+=.74
  game.yaw=Math.atan2(a-x,z-b)
  game.pitch=.112
  game.face=-game.yaw
  if(upper&&shop===4&&!params.has('bath')&&!params.has('stairs')){
   game.checkIn()
   if(params.has('sleep'))game.interact()
  }
  else if(upper){
   if(shop===4)game.roomKey=true
   game.changeFloor()
  }
  if(upper&&params.has('stairs')){
   const [u,v]=world(shop,.48*s,2.12*f)
   const [a,b]=world(shop,2.22*s,2.32*f)
   game.pos.set(u,game.groundAt(u,v),v)
   game.yaw=Math.atan2(a-u,v-b)
   game.pitch=.89
  }else if(upper&&shop===4&&params.has('bath')){
   const [a,b]=world(4,-2.39,.34)
   game.yaw=Math.atan2(a-x,z-b)
   game.pitch=.27
  }
  stage.frame(game,0)
  hud()
 }else if(meet&&!game.reaches.active){
  const x=meet.room===4?-11.75:meet.room===3?9.84:meet.room===0?meet.x-.38:meet.x-Math.sign(meet.x)*1.8
  const z=meet.room===4?-5.57:meet.room===3?-7.08:meet.z+(meet.room===0?2.41:meet.room===2?-1.2:1.04)
  game.pos.set(x,game.groundAt(x,z),z)
  game.pet.copy(game.pos)
  game.pet.z+=1.4
  game.yaw=Math.atan2(meet.x-x,z-meet.z)
  if(meet.room===0)game.pitch=.13
  game.face=-game.yaw
  stage.frame(game,0)
  if(meet.room===4&&params.has('nap'))game.roomKey=game.returnedFromRoom=true
  if(!params.has('work'))game.interact()
  return meet
 }else return null
 return true
}
