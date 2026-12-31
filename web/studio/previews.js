import {touchdown,liftoff,positionAt} from '../gameplay/patrol.js'
import {completeWings} from '../gameplay/temples.js'
import {chests,crates,tiles,tileHeight} from '../gameplay/sunstones.js'
import {seatSide,chairs} from '../gameplay/porch.js'
import {layout,restoreFurniture} from '../gameplay/furniture.js'
import {settleWorld} from '../gameplay/lane.js'
import {MathUtils} from 'three'
import {gate,entrance,temples} from '../gameplay/reaches.js'
import {treeSide,orchardCycle,gardenCycle,shelfTime,shelfSize} from '../gameplay/neighbors.js'
import {sites,court,lane,laneX,lotPoint,world,stairCorners} from '../gameplay/sites.js'

export function previewRegion(game,params){
 // Optional walk-up preview. Restart always returns to ordinary play.
 const night=params.has('night')
 // Stage shop visits during business hours. House previews keep the
 // device time on the wall clocks unless day or night is requested.
 const daytimeShop=params.has('shop')&&Number(params.get('shop'))!==5
 if(night||daytimeShop||['day','meet','brew','harvest','delivery','homecoming','lane'].some(key=>params.has(key))){
  const now=Date.now(),time=new Date(now)
  game.previewOffset=(params.has('closing')?time.setHours(20,59,36,0):time.setHours(night?22:12,0,0,0))-now
 }
 const visit=game.allLocals.find(person=>person.name.toLowerCase()===params.get('meet'))
 const building=params.has('building')||visit?.afterFeast&&!params.has('home')&&!params.has('restored')
 if(params.has('homecoming')||params.has('home')||building||params.has('restored')){
  settleWorld(game)
  game.home.moved=!params.has('homecoming')&&!building
  if(building){
   game.setClock(Date.now())
   game.startCottage()
  }
  if(params.has('furnished')||params.has('inventory'))game.home.owned.fill(true,0,layout.length)
  if(params.has('furnished'))game.home.placed=restoreFurniture(game.home.owned)
  game.coins=25
 }
 const crossing=params.has('crossing')
 const region=params.has('region')
 const victory=params.has('victory')||params.has('bell')
 const preview=region?Number(params.get('region'))-1:
  crossing?Number(params.get('crossing')):
  params.has('bell')?0:Number(params.get(victory?'victory':'temple'))-1
 if(Number.isInteger(preview)&&preview>=(crossing?1:0)&&preview<temples.length){
  const r=game.reaches
  game.count=3
  game.opened.fill(true)
  game.collected.fill(true)
  game.lid.fill(1)
  game.done=preview>0||r.won
  for(let j=0;j<preview+(victory?1:0);j++){
   r.trials[j].lights.fill(true)
   completeWings(r.trials[j])
   for(const foe of r.trials[j].guards)foe.hp=0
  }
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
  else if(params.has('return')){
   const trial=r.trials[preview]
   trial.lights.fill(true)
   completeWings(trial)
   for(const f of trial.guards)f.hp=0
   r.bosses[preview].hp=0
   game.done=true
   r.travel(game,preview,{temple:true,room:2})
   if(params.has('ride'))game.pos.copy(r.returnSpot)
   game.pet.copy(game.pos)
   game.pet.x+=1
  }
  else if(victory){
   r.bosses[preview].hp=1
   r.travel(game,preview,{temple:true,room:2})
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
    if(params.has('duel')){
     r.travel(game,preview,{temple:true,room:params.get('duel')==='2'?6:5})
    }else if(params.has('boss')){
     r.trial.lights.fill(true)
     completeWings(r.trial)
     for(const foe of r.trial.guards)foe.hp=0
     const phase=Number(params.get('phase'))
     if(phase===2||phase===3)r.boss.hp=r.boss.max*(4-phase)/3
     r.travel(game,preview,{temple:true,room:2})
    }else if(params.has('wing')){
     r.travel(game,preview,{temple:true,room:params.get('wing')==='2'?4:3})
     game.pos.z=6.4
    }else if(preview===3&&params.has('chimes')){
     r.trial.lights[0]=r.trial.lights[1]=true
     game.pos.copy(r.plates[2])
    }else if(params.has('stairs')){
     r.trial.lights.fill(true)
     completeWings(r.trial)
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
    }
    game.pet.copy(game.pos)
    game.pet.x+=1
   }
  }
 }
}

export function previewVillage(game,params,stage,hud){
 const meet=[...game.neighbors,...game.locals].find(person=>person.name.toLowerCase()===params.get('meet'))
 const shop=Number(params.get('shop'))-1
 const facade=shop===6?lane[0]:sites[shop]
 if(params.get('dragon')==='landing'&&!game.reaches.active){
  const lawn=positionAt(touchdown)
  const x=lawn.x-6,z=lawn.z+3.4
  game.t=touchdown-4
  game.pos.set(x,game.groundAt(x,z),z)
  game.yaw=.54
  game.face=-game.yaw
  game.pitch=.29
  game.pet.set(x-1,game.groundAt(x-1,z),z)
  game.roamAfter=liftoff
  stage.frame(game,0)
  hud()
 }else if(params.has('outside')&&facade&&!game.reaches.active){
  const [x,z]=facade,side=Math.sign(x)
  game.pos.set(-side,game.groundAt(-side,z),z)
  game.pet.copy(game.pos)
  game.pet.z+=1.4
  game.yaw=side*Math.PI/2
  game.face=-game.yaw
  stage.holdView(game,-.062)
  stage.frame(game,0)
  hud()
 }else if(params.has('treasure')&&!game.reaches.active){
  const treasure=params.get('treasure')
  const target=['well','statue'].includes(treasure)?'obelisk':treasure
  const [x,z,yaw]=({
   obelisk:[court.x-1.86,court.z-1.08,Math.PI/2],
   deck:[tiles.x+2.76,tiles.z,-Math.PI/2],
   roof:[crates[0].x,crates[0].z+2.25,0]
  })[target]??[chests[0].x+1.48,chests[0].z+2.75,-.15]
  const rooftop=target==='deck'
  game.pos.set(x,rooftop?tileHeight(x,z):game.groundAt(x,z),z)
  const side=target==='obelisk'?1.18:1.45
  const a=x+side*Math.cos(yaw),b=z+side*Math.sin(yaw)
  if(rooftop)game.pet.set(laneX,game.groundAt(laneX,z),z)
  else game.pet.set(a,game.groundAt(a,b),b)
  game.yaw=yaw
  game.face=-yaw
  game.pitch=.35
  stage.frame(game,0)
  hud()
 }else if(params.has('lane')&&!game.reaches.active){
  const side=params.get('lane'),west=side==='west'
  // Keep the west lot and its junction in view throughout construction.
  const x=side==='east'?laneX:west?-laneX:0,z=west?lane[1][1]+3:x?20:14
  game.pos.set(x,game.groundAt(x,z),z)
  game.pet.copy(game.pos)
  game.pet.x+=1.4
  game.yaw=west?-.88:x?.2:Math.PI
  game.face=-game.yaw
  game.pitch=west?.58:x?.12:-.08
  if(side==='tower')stage.holdView(game,.48)
  stage.frame(game,0)
  hud()
 }else if(!game.reaches.active&&(params.has('house')||shop===6||(shop<0&&!meet&&(params.has('home')||params.has('building'))))){
  const i=shop===6?0:params.has('house')?params.get('house')==='otis'?3:2:1
  const views=new Map([
   ['backyard',[-1.55,-8.92,1.29]],
   ['porch',[2.04*seatSide(i),11,.38*seatSide(i)]],
   ['living',[-.69,.51,-2.106]],['kitchen',[1.08,1.92,1.63]],['bedroom',[-4.41,-.26,-.23]],
   ['bath',[-1.45,-.5,0]],['laundry',[1.45,-.75,0]],['kit',[4.48,-.24,.27]]
  ])
  const sit=i&&!params.has('building')&&params.has('sit')
  const index=params.get('sit')==='2'?1:0
  const [u,v,yaw]=sit?[chairs[index][0]*seatSide(i),8.16,0]:!i?[0,1.31,0]:params.has('building')?[0,11.83,0]:
   views.get(params.get('room'))??(params.has('inside')?[0,3.98,0]:[0,11.83,0])
  const [x,z]=lotPoint(i,u,v)
  game.pos.set(x,game.groundAt(x,z),z)
  game.pet.copy(game.pos)
  game.pet.z+=1.1
  game.yaw=yaw-lane[i][2]
  game.pitch=v< -5?.57:i&&v>5&&params.get('room')!=='porch'?-.09:.105
  game.face=-game.yaw
  if(!i||v>3&&v<5)game.laneDoors[i]=1
  if(sit){
   game.pet.z=lotPoint(i,chairs[1-index][0]*seatSide(i),v)[1]
   game.pet.y=game.groundAt(game.pet.x,game.pet.z)
   game.interact()
  }
  stage.frame(game,0)
  hud()
 }else if(params.has('brew')&&!game.reaches.active){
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
  const [x,z]=indoors?world(5,-1.84,-1.45):[grocer.x+2.36,grocer.z+treeSide(grocer.z)*.72]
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
  if(meet.local===0)game.laneDoors[0]=1
  const x=meet.local===0?meet.x-2:meet.room===4?-11.75:meet.room===3?9.84:meet.room===0?meet.x-.38:meet.x-Math.sign(meet.x)*1.8
  const z=meet.local===0?meet.z:meet.room===4?-5.57:meet.room===3?-7.08:meet.z+(meet.room===0?2.41:meet.room===2?-1.2:1.04)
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
