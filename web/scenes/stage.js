import {tiles,awning,chestYaw,roof,statueSlide,courtFootprint} from '../gameplay/sunstones.js'
import {Group,MathUtils,OrthographicCamera,PerspectiveCamera,Scene,Vector2,Vector3} from 'three'
import {scene} from '../../world.js'
import {world,lane,yard,court,atTower} from '../gameplay/sites.js'
import {ground,chests,room} from '../../game.js'
import {createIslands} from './islands.js'
import {createMonsters} from './encounters.js'
import {eyeHeight,frontOrbit,trailCamera} from '../rendering/trailCamera.js'
import {origin,shrine,gate,boundary,sanctuarySize} from '../gameplay/reaches.js'
import {createFloorPlan} from './sunvale/floorPlan.js'
import {createMeadow} from './sunvale/meadow.js'
import {touchdown,liftoff,circuit} from '../gameplay/patrol.js'
import {createFlight} from '../characters/dragon/flight.js'
import {createFrost} from './frost.js'
import {residents} from '../characters/villagers/residents.js'
import {createVillagers,createShopPreview} from '../characters/villagers/villagers.js'
import {toto,muzzle} from '../rigs/companion.js'
import {hero,head} from '../rigs/hero.js'
import {dragon,dragonHeadX} from '../rigs/dragon.js'
import {createCast} from '../characters/cast.js'
import {stoneLift,pickupDuration} from './treasures.js'
import {createVillage,studioFlowers} from './sunvale/village.js'
import {light,skyElevation} from '../rendering/light.js'
import {atmosphere} from '../rendering/dome.js'
import {localSky} from '../rendering/sky.js'
import {lens} from '../rendering/lens.js'

export function createStage(renderer,studio=false,character){
 const camera=new PerspectiveCamera(53,16/9,.065,230)
 const focus=new Vector3(),look=new Vector3()
 const flowers=studio?studioFlowers():[]
 const players=new Group()
 scene.add(players)
 const villageRoot=new Group()
 scene.add(villageRoot)
 const cast=createCast(players,character),village=studio?null:createVillage(villageRoot,flowers)
 const villagers=studio?null:createVillagers(scene,character)
 const skyEffects=new Group()
 scene.add(skyEffects)
 const patrol=new Group()
 skyEffects.add(patrol)
 const flight=createFlight(patrol),meadow=studio?null:createMeadow(skyEffects)
 const frost=createFrost(studio?players:scene)
 const air=atmosphere()
 const lighting=light(scene,renderer,studio,air),render=lens(renderer,scene,camera)
 const islands=studio?null:createIslands(scene,villageRoot,renderer,air)
 const roster=new Group(),shops=new Group()
 let poseMonsters,poseShop
 const framing=new Vector2(),offset=new Vector2()
 let shopPullback=0,shopWidth=0
 let boom=Infinity,zoom=8,portrait=0,peek=0,frontView=0
 function resize(){
  const pixels=innerWidth*innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(3300000/pixels)))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
 }
 resize()
 if(studio){
  scene.add(roster,shops)
  return {preview,camera,resize,flowers,customize:cast.customize}
 }
 // Sample the wall clock once for the entire view, including both sides of
 // a crossing. The tower always shows real time, even during a sky preview.
 const sky=localSky()
 function environment(g,cam,dt,center,view,reuseShadow=false){
  const now=Date.now()+(g.previewOffset??0),state=sky.read(g.t,now)
  islands(g,cam,view,state)
  if(villageRoot.visible||g.reaches.temple&&g.reaches.area===0)village(g,cam,now,state.night)
  if(!g.reaches.active&&!cam.isOrthographicCamera)meadow(g,dt,state.night)
  lighting(cam,g,center,state,reuseShadow)
 }
 const lookout=new PerspectiveCamera()
 let outlook
 function watchSky(g,bearing,altitude){
  outlook=null
  if(!Number.isFinite(bearing)||g.room>=0||g.laneRoom>=0||g.reaches.temple)return
  g.yaw=bearing*Math.PI/180
  const lift=altitude===undefined?.26:skyElevation(altitude)-.09
  holdView(g,lift)
 }
 function holdView(g,lift){
  lookout.rotation.set(lift,-g.yaw,0,'YXZ')
  outlook={start:g.t,yaw:g.yaw,pitch:g.pitch,area:g.reaches.area,road:g.reaches.road}
 }
 function aimLookout(g,close){
  if(!outlook)return
  const age=g.t-outlook.start,r=g.reaches
  if(g.moving||g.jump||g.warning||g.fire||g.hurt||r.strike||close||g.room>=0||g.laneRoom>=0||r.temple||
     r.area!==outlook.area||r.road!==outlook.road||g.yaw!==outlook.yaw||g.pitch!==outlook.pitch||age>=26){
   outlook=null
   return
  }
  const blend=1-MathUtils.smoothstep(age,24,26)
  lookout.position.copy(g.pos)
  lookout.position.y+=r.trail?9:7.1
  camera.position.lerp(lookout.position,blend)
  camera.quaternion.slerp(lookout.quaternion,blend)
 }
 // Story shots use their own game state and never move the gameplay camera rig.
 function story(g,view){
  camera.position.copy(view.eye)
  if(view.pages)camera.up.set(1,0,0)
  camera.lookAt(view.target)
  camera.up.set(0,1,0)
  camera.fov=2*Math.atan(Math.max(view.height,view.width/camera.aspect)/camera.position.distanceTo(view.target))*180/Math.PI
  camera.updateProjectionMatrix()
  villagers(g,camera)
  environment(g,camera,0,view.tower?view.target:g.pos,view)
  const party=view.transport||view.rescue||!g.reaches.active&&!view.tower&&view.gateOpen===undefined&&view.templeOpen===undefined
  if(party)cast(g,0,false)
  hero.visible=toto.visible=party&&view.size!==0
  if(view.transport){
   hero.scale.multiplyScalar(view.size)
   toto.scale.multiplyScalar(view.size)
  }
  patrol.visible=false
  // The page insert looks over her hands from inside the curls.
  head.visible=!view.pages
  render(0,camera.position.distanceTo(view.target))
  head.visible=true
  if(view.transport){
   hero.scale.setScalar(1)
   toto.scale.setScalar(1)
  }
 }
 function frame(g,dt,close=false,reuseShadow=false){
  camera.userData.cutTemple=false
  toto.visible=true
  const p=g.pos
  villagers(g,camera)
  const snap=!dt||g.t===0
  frontView=frontOrbit(g,frontView,snap?0:dt)
  if(g.reaches.active){
   zoom=8
   boom=trailCamera(camera,g,close,boom,frontView,dt)
   aimLookout(g,close)
   environment(g,camera,dt,p)
   cast(g,dt,false)
   frost(g)
   render(0,boom)
   return false
  }
  if(g.porchSeat){
   const {seat,other,yaw,pitch,viewer}=g.porchSeat
   const side=Math.sign(lane[seat.house][0])
   cast(g,dt,false)
   if(viewer){
    // Behind the chairs the cottage wall leaves no space for an orbit.
    // Follow the rocking head and look out across the lane instead.
    const dog=viewer==='toto',eyes=dog?muzzle:head
    const turn=(Math.sign(yaw)*Math.PI-yaw)*.68
    const tilt=.097-pitch+Math.abs(Math.sin(turn))*(dog?.27:-.27)
    eyes.localToWorld(camera.position.set(0,dog?.09:.04,0))
    camera.lookAt(camera.position.x-side*Math.cos(turn),camera.position.y+Math.tan(tilt),
     camera.position.z+side*Math.sin(turn))
    camera.fov=camera.aspect<1?85:68
    ;(dog?toto:hero).visible=false
   }else{
    const x=(seat.x+other.x)/2,z=(seat.z+other.z)/2
    const flat=4.85*Math.cos(pitch),pan=side*Math.sin(yaw)
    camera.position.set(x-side*flat*Math.cos(yaw),seat.y+1.46+4.85*Math.sin(pitch),z-flat*pan)
    camera.lookAt(x,seat.y+1.46,z-.46*pan)
    const halfHeight=Math.max(2+.55*Math.abs(pan),2.93/camera.aspect)
    camera.fov=2*Math.atan(halfHeight/4.85)*180/Math.PI
   }
   camera.updateProjectionMatrix()
   environment(g,camera,dt)
   frost(g)
   render(0,viewer?3:4.85)
   return false
  }
  boom=Infinity
  const forwardX=Math.sin(g.yaw),forwardZ=-Math.cos(g.yaw)
  let reach=g.room>=0||g.laneRoom>=0?0:8-1.6*frontView
  const cos=Math.cos(g.pitch)
  const inYard=p.x>yard.left-1.28&&p.x<yard.right+1.35&&p.z>yard.north-2&&p.z<yard.south+2
  // A single crate is below the walking camera. Stacks and the striped
  // canopy still block the view as she walks beside the Weaver.
  const clearance=inYard?Math.min(awning.y-.2,p.y+1.5):-Infinity
  for(let d=.035;d<reach;d+=.065){
   const x=p.x-forwardX*d*cos,z=p.z-forwardZ*d*cos
   // At the last step the sweep starts inside the arch. Use the walkable
   // opening while sweeping back into town, still stopping at the pillars.
   const outOfArch=forwardZ<0&&z<gate.z+boundary.opening&&Math.abs(x-gate.x)<boundary.opening
   if(g.solid(x,z,.17,!outOfArch,clearance)){
    // These two landmarks cut away along the actual sightline. A low
    // stone rail or the clock trim should never force a close-up.
    if(z<=boundary.south-boundary.depth-.17&&(atTower(x,z,.95)||courtFootprint(x,z,.17)))continue
    // Looking out into Sunvale, cut away the temple behind the camera
    // just as in the other regions. Still stop at the perimeter walls.
    if(forwardZ>0&&z<gate.z+boundary.opening&&Math.abs(x-gate.x)<sanctuarySize.width/2+.1){
     camera.userData.cutTemple=true
     break
    }
    reach=Math.max(0,d-.16);break
   }
  }
  zoom=snap?reach:Math.min(reach,MathUtils.damp(zoom,reach,7,dt))
  const trailBlend=g.reaches.trailOpen?1-MathUtils.smoothstep(p.distanceTo(g.reaches.trailhead),2,9):0
  const person=g.neighbor
  const facing=person&&(person.x-p.x)*forwardX+(person.z-p.z)*forwardZ>
   .8*Math.hypot(person.x-p.x,person.z-p.z)
  const support=g.supportAt(p.x,p.z)
  const climbing=g.crateGrip||support||g.jump&&(inYard||g.jump>1.4&&Math.abs(p.x-tiles.x)<tiles.w&&Math.abs(p.z-tiles.z)<6)
  // Keep the usual orbit and movement heading on the steps. Only lift
  // the view to see over the lip as the traveler descends below grade.
  const slide=statueSlide(g)
  const approach=(1-slide)*MathUtils.smoothstep(forwardX,.58,1)*
   (1-MathUtils.smoothstep(Math.hypot(p.x-court.x,p.z-court.z),2.6,5.5))
  const descent=slide*MathUtils.smoothstep(p.x,court.x-3,court.x-1)*
   (1-MathUtils.smoothstep(p.x,court.x+court.length-.3,court.x+court.length))*
   (1-MathUtils.smoothstep(Math.abs(p.z-court.z),court.width/2-.25,court.width/2))
  const plaza=p.z>court.z-1&&p.x> -4&&p.x<court.x+court.length+court.plinth
  const first=!plaza&&!climbing&&trailBlend<.5&&(zoom<2.84||facing)
  const tight=close&&!first
  portrait=snap?Number(tight):MathUtils.damp(portrait,Number(tight),10,dt)
  const narrow=camera.aspect<1
  // Back away before a keeper fills the first-person view. Include working
  // residents even when a counter, chest or staircase owns the prompt.
  const shop=g.room
  const keeper=!g.closed&&g.laneRoom===0?g.locals[0]:
   (!g.closed||shop===4)&&shop>=0&&!g.upstairs&&!g.sleeping?g.neighbors.find(n=>n.room===shop):null
  let pullback=0,width=0
  if(keeper){
   const dx=keeper.x-p.x,dz=keeper.z-p.z,d=Math.hypot(dx,dz)
   const front=(dx*forwardX+dz*forwardZ)/Math.max(.01,d)
   const weight=MathUtils.smoothstep(front,.38,.86)*(1-MathUtils.smoothstep(d,2.5,3.8))
   pullback=weight*Math.max(0,3.5-d)
   width=weight
  }
  shopPullback=snap||!keeper?pullback:MathUtils.damp(shopPullback,pullback,12,dt)
  shopWidth=snap||!keeper?width:MathUtils.damp(shopWidth,width,12,dt)
  if(climbing){
   // Compress the side arc between the eaves and the orchard canopy.
   // Lift the camera as it moves in, preserving the direction of travel.
   const y=p.y-Math.min(g.jump*.4,.48)
   // Frame the pair as they turn. Close to the stall, lift the view
   // on either side so the canopy cannot come between them and the lens.
   const grip=g.crateGrip,carry=grip?.reach??0
   const x=grip?MathUtils.lerp(p.x,grip.box.x,carry*.48):p.x
   const z=grip?MathUtils.lerp(p.z,grip.box.z,carry*.48):p.z
   const side=forwardX>0?x-tiles.x-tiles.w/2-.3:Math.min(1.8,yard.right+1.7-x)
   const clearance=Math.max(.74,side)+MathUtils.smoothstep(y,chests[roof].y-1,chests[roof].y)*4
   const gap=Math.max(.3,Math.abs(z-awning.z)-awning.d/2,Math.abs(x-awning.x)-awning.w/2)
   const stall=(1-MathUtils.smoothstep(gap,1,4))*(1-MathUtils.smoothstep(y,awning.y-1,awning.y))
   const span=5.1-3*carry,ahead=1.28*(1-carry)
   const arm=span/Math.hypot(1,span*forwardX/clearance,1.34*Math.max(0,forwardZ),span*stall/gap)
   const rise=5.25+1.75*Math.sin(g.pitch)+(5.1-arm)*.47
   camera.position.set(x-forwardX*arm,y+rise,z-forwardZ*arm)
   camera.lookAt(x+forwardX*ahead,y+1.51,z+forwardZ*ahead)
   camera.fov=narrow?75:55
  }else if(g.sleeping){
   const [x,z]=world(4,.35,-1.49)
   const [a,b]=world(4,1.91,.86)
   camera.position.set(x,p.y+3.12,z)
   camera.lookAt(a,p.y+.91,b)
   camera.fov=Math.max(49,2*Math.atan(.63/camera.aspect)*180/Math.PI)
  }else if(first){
   framing.set(0,0)
   camera.position.copy(p);camera.position.y+=1.71
   if(facing&&g.room<0){
    const retreat=Math.min(zoom,1.36)
    camera.position.x-=forwardX*retreat
    camera.position.z-=forwardZ*retreat
   }
   // Stay clear of walls, shelves and the open door. Widen the lens
   // when there isn't enough room to back up.
   let retreat=0
   if(shopPullback>0){
    for(let d=.06;d<=shopPullback+.06;d+=.06){
     const x=p.x-forwardX*d,z=p.z-forwardZ*d
     if(room(x,z)!==shop||g.solid(x,z,.16,true))break
     retreat=Math.min(d,shopPullback)
    }
    camera.position.x-=forwardX*retreat
    camera.position.z-=forwardZ*retreat
    camera.position.y+=.1*retreat
   }
   camera.rotation.set(-g.pitch,-g.yaw,0,'YXZ')
   camera.fov=(narrow?81:62)+shopWidth*(narrow?9:12)+Math.min(22,13*(shopPullback-retreat))
  }else{
   const angle=g.pitch+descent*(.84-.56*g.pitch)
   const radius=MathUtils.lerp(zoom,7.6,descent)
   const arm=Math.max(.01,radius*Math.cos(angle))
   const x=p.x-forwardX*arm,z=p.z-forwardZ*arm
   const height=MathUtils.lerp(1.61+.107*radius-.48*portrait,eyeHeight,frontView)
   // Against the back wall, use height to preserve the follow distance.
   const liftOffWall=plaza?Math.sqrt(Math.max(0,6.65**2-arm**2)):0
   const rise=radius*Math.sin(angle)
   const y=p.y+height+(liftOffWall?Math.max(rise,liftOffWall):rise)
   camera.position.set(x,Math.max(ground(x,z)+.45,y),z)
   const lift=MathUtils.lerp(.95,-.117,portrait)
   focus.copy(p)
   focus.y+=MathUtils.lerp(1.61+lift*radius/8,eyeHeight-.36*portrait,frontView)
   const ahead=descent*(2.58-1.78*MathUtils.smoothstep(p.x,court.x-1,court.x+court.run))
   focus.x+=ahead*forwardX
   focus.z+=ahead*forwardZ
   focus.y=MathUtils.lerp(focus.y,p.y+1.03,descent)+2.28*approach
   camera.lookAt(focus)
   const tightFov=2*Math.atan(Math.max(1.98,2.41/camera.aspect)/Math.max(radius,liftOffWall))*180/Math.PI
   const wide=narrow?Math.min(85,54/camera.aspect):53+26*approach
   camera.fov=MathUtils.lerp(wide,Math.min(tightFov,wide),portrait)
   // Give the optional patrol room above the roofs. Keep the lower edge
   // on the street and never steer the camera after the dragon.
   if(!g.dragonPaused){
    const sky=Math.max(0,70-camera.fov)*.5*MathUtils.smoothstep(zoom,3,6.4)*(1-portrait)*
     (1-MathUtils.smoothstep(Math.abs(g.pitch),.05,.48))*(1-descent)
    camera.fov+=2*sky
    camera.rotateX(MathUtils.degToRad(sky))
   }
   // Keep the end of Toto's nose clear of the item bar, without following
   // every step or changing the player's heading or close-up camera.
   offset.set(0,0)
   if(g.roaming&&!tight){
    camera.updateMatrixWorld()
    const slope=Math.tan(camera.fov*Math.PI/360)
    const edge=Math.max(.49,1-2*Math.max(96,innerHeight*.18)/innerHeight)
    look.copy(g.pet)
    look.x-=.84*Math.sin(g.petYaw)
    look.z-=.84*Math.cos(g.petYaw)
    look.applyMatrix4(camera.matrixWorldInverse)
    if(look.z<-.5){
     const width=slope*camera.aspect
     const x=Math.atan2(look.x,-look.z),y=Math.atan2(look.y,-look.z)
     const limit=Math.atan(width*.76)
     offset.x=MathUtils.clamp(x-MathUtils.clamp(x,-limit,limit),-width*.52,width*.52)
     offset.y=MathUtils.clamp(y+Math.atan(slope*edge),g.dragonPaused?-.27:-.055,0)
    }
   }
   framing.lerp(offset,snap?1:1-Math.exp(-(g.roaming?4.7:6)*dt))
   camera.rotateY(-framing.x)
   camera.rotateX(framing.y+Math.max(0,-g.pitch-.29)*1.35)
  }
  // Look over the front rim while the stone is waiting to be picked up.
  const chest=g.room>=0?-1:chests.findIndex(c=>
   Math.abs(c.y-p.y)<2.2&&Math.hypot(c.x-p.x,c.z-p.z)<2.6)
  if(chest<0||g.upstairs)peek=0
  else{
   const stone=chests[chest]
   const distance=Math.hypot(stone.x-p.x,stone.z-p.z)
   const age=g.t-g.collectedAt[chest]
   const lifting=age<pickupDuration
   const fade=MathUtils.smoothstep(distance,1.85,2.48)
   const target=g.collected[chest]&&!lifting?0:g.lid[chest]*(1-fade)
   peek=snap?target:MathUtils.damp(peek,target,11,dt)
   if(peek>.001){
    const lift=g.collected[chest]?stoneLift(age):0
    const angle=chestYaw[chest],d=.87+1.04*lift,y=stone.y+2.18-.37*lift
    look.set(stone.x+d*Math.sin(angle),y,stone.z+d*Math.cos(angle))
    focus.copy(stone).y+=.4+.88*lift
    const rotation=camera.quaternion.clone()
    camera.position.lerp(look,peek)
    camera.lookAt(focus)
    camera.quaternion.slerp(rotation,1-peek)
    camera.fov=MathUtils.lerp(camera.fov,narrow?78:48,peek)
   }
  }
  if(trailBlend){
   const d=close?5:6.2
   look.set(p.x-forwardX*d,ground(p.x,p.z)+(close?4:5.1+2.1*Math.sin(g.pitch)),p.z-forwardZ*d)
   const blend=trailBlend*(1-frontView)
   camera.position.lerp(look,blend)
   focus.set(p.x+2*forwardX,ground(p.x,p.z)+.54,p.z+2*forwardZ)
   const rotation=camera.quaternion.clone()
   camera.lookAt(focus)
   camera.quaternion.slerp(rotation,1-blend)
   camera.fov=MathUtils.lerp(camera.fov,narrow?73:55,blend)
   portrait*=1-trailBlend
  }
  camera.updateProjectionMatrix()
  aimLookout(g,close)
  environment(g,camera,dt,null,null,reuseShadow)
  cast(g,dt,peek>.2||first&&!g.sleeping)
  patrol.visible=!g.dragonPaused
  if(patrol.visible)flight(g,dt)
  frost(g)
  render(portrait,zoom)
  return portrait>.25
 }
 function preview(g,view,box,subject){
  players.visible=!subject&&!view.dragon
  const pair=view.detail==='pair',gear=view.detail==='gear'
  toto.visible=!!view.dog||pair
  patrol.visible=!!view.dragon
  roster.visible=view.actor==='monsters'
  shops.visible=view.actor==='shopkeepers'
  // The options panel can sit beside or below the model. Keep the orbit
  // centered in the remaining viewport without resizing the WebGL canvas.
  if(!box.width||!box.height)return
  function frame(height,width,radius,center){
   const half=innerHeight*Math.max(height/box.height,width/box.width)/view.zoom
   camera.position.add(focus)
   camera.lookAt(focus)
   camera.fov=2*Math.atan(half/radius)*180/Math.PI
   camera.setViewOffset(innerWidth,innerHeight,(innerWidth-box.width)/2-box.x,
    (innerHeight-box.height)/2-box.y,innerWidth,innerHeight)
   lighting(camera,g,center)
   render(1,radius)
  }
  if(subject){
   let yaw=view.yaw
   if(shops.visible){
    poseShop??=createShopPreview(shops)
    yaw+=poseShop(g,subject)
   }else{
    poseMonsters??=createMonsters(roster)
    poseMonsters(g)
   }
   const {target,height,width}=subject
   const radius=Math.max(height,width)*3.6
   focus.copy(target)
   camera.position.setFromSphericalCoords(radius,Math.PI/2-view.pitch,yaw)
   return frame(height,width,radius,target)
  }
  if(view.dragon&&view.detail==='fire'){
   // Follow the snout through the dive, leaving room for the jet below it.
   const yaw=flight(g,0)-Math.PI/2+view.yaw
   focus.set(dragonHeadX-.28,1.08,0).applyMatrix4(dragon.matrixWorld)
   camera.position.setFromSphericalCoords(15,Math.PI/2-view.pitch,yaw)
   return frame(4.58,6.65,15,dragon.position)
  }
  const leap=view.close||gear?0:g.jump*.5
  const height=view.dog?.77:gear?.94:view.close?1.144:1.82+leap
  const width=view.dog?.82:pair?2.06:gear?1.12:view.close?1.05:1.56
  const portrait=view.dragon&&view.mood
  const extent=portrait?2.13:view.dragon?5.97:height
  const span=portrait?2.49:view.dragon?7.61:width
  const phase=g.t%circuit
  const ridge=MathUtils.smoothstep(phase,touchdown-3,touchdown-1)*(1-MathUtils.smoothstep(phase,liftoff+1,liftoff+3))
  const radius=portrait?8:view.dragon?18.6-9.2*ridge:view.dog?3.55:5.3
  const flat=radius*Math.cos(view.pitch)
  const flightYaw=view.dragon?flight(g,0):0
  focus.copy(view.dog?g.pet:g.pos)
  if(view.dog&&g.tracking){
   // Center the extended muzzle and the flower during the play bow.
   focus.x-=.23*g.tracking*Math.sin(g.petYaw)
   focus.z-=.23*g.tracking*Math.cos(g.petYaw)
  }
  if(pair)focus.x+=.63
  focus.y+=(view.dog?.632-.16*g.tracking:gear?.77:view.close?2.029:1.49)-leap
  let yaw=view.yaw
  if(view.dragon){
   if(portrait)focus.set(dragonHeadX,1.837,0).applyMatrix4(dragon.matrixWorld)
   else focus.set(-1.21*ridge,0,0).applyMatrix4(dragon.matrixWorld).y+=1.04
   // Follow the course through a loop without flipping the camera at the apex.
   yaw+=portrait?-Math.PI/2:flightYaw-.59
  }
  camera.position.set(flat*Math.sin(yaw),radius*Math.sin(view.pitch),flat*Math.cos(yaw))
  if(portrait)camera.position.applyQuaternion(dragon.quaternion)
  if(!view.dragon){
   cast(g,0,view.dog)
   frost(g)
  }
  frame(extent,span,radius,view.dragon?dragon.position:null)
 }
 // Face the speaker across the street or from inside the cottage.
 function talk(g,person,bottom){
  const {x,z}=person.sale?.position??person,y=person.y??ground(x,z)
  const side=Math.sign(x)
  camera.position.set(x-side*3.16,y+2.01,z+1.94)
  const neighbor=person.local>0,size=residents[person.name]?.size??1
  if(neighbor)camera.position.set(x-side*3.16*size,y+1.93*size,z+1.94*size)
  if(person.local===0)camera.position.set(x-3.13,y+1.83,z+.16)
  if(person.room===0)camera.position.set(x+.55,y+2.01,z+3.72)
  if(person.room===1)camera.position.set(12.5,y+1.95,5.16)
  if(person.room===2)camera.position.set(x+.55,y+2.01,z-3.72)
  if(person.room===5){
   const [cx,cz]=world(5,-.7,1.86)
   camera.position.set(cx,y+1.95,cz)
  }
  if(person.room===4)camera.position.set(-9.94,y+1.95,-6.55)
  const inside=person.room>=0||person.local===0,mira=person.room===3
  // Walking shopkeepers can pass through their usual portrait camera.
  if(person.room>=0&&Math.hypot(camera.position.x-x,camera.position.z-z)<3){
   const [cx,cz]=world(person.room,0,0)
   const [a,b]=world(person.room,z>cz?-2.25:2.25,x>cx?1.65:-1.65)
   camera.position.set(a,y+2.05,b)
  }
  if(inside||neighbor){
   // Leave the lower part of the screen for dialogue and Mira's dress form
   // beside her. Size the shot from the actual distance to the speaker.
   if(mira)camera.position.set(8.34,y+1.57,-7.37)
   focus.set(x,y+(neighbor?1.55*size:1.44),z)
   if(mira)focus.set(x-.36,y+1.27,z+.23)
   if(person.sale){
    const shelf=MathUtils.smoothstep(z,3,5)
    camera.position.set(8.68+2.76*shelf,y+2.28+.12*shelf,4.38+2.79*shelf)
    if(person.sale.present)camera.position.lerp(look.set(x,y+1.87,z),.18*person.sale.present)
    focus.set(x+.43*shelf,y+1.39,z+.13*shelf)
   }
   camera.lookAt(focus)
   const margin=Math.min(.52,bottom/innerHeight)
   const present=person.sale?.present??0
   const extent=neighbor?Math.max(1.555*size,.92):person.sale?1.98-.52*present:mira?1.71:1.8
   const width=neighbor?Math.max(1.24*size,.74):person.sale?2.55-1.1*present:mira?1.96:1.55
   const half=Math.max(extent/(1-margin),width/camera.aspect)
   camera.fov=2*Math.atan(half/camera.position.distanceTo(focus))*180/Math.PI
   camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*margin/2,innerWidth,innerHeight)
  }else{
   camera.lookAt(x,y+1.5,z)
   camera.fov=camera.aspect<.7?60:53
   camera.updateProjectionMatrix()
  }
  villagers(g,camera,person)
  environment(g,camera,0)
  const visible=hero.visible,dogVisible=toto.visible
  hero.visible=toto.visible=false
  render(.9,3.3)
  if(inside||neighbor)camera.clearViewOffset()
  hero.visible=visible
  toto.visible=dogVisible
 }
 // Pose a preview without teleporting the player or changing follower state.
 function fitting(g,choice,bottom){
  const y=ground(11,-7)
  const model=Object.assign(Object.create(g),choice,{
   pos:new Vector3(12.09,y,-7.58),pet:new Vector3(11.87,y,-6.32),
   face:Math.PI/2+(choice.back?Math.PI:0),petYaw:choice.back?-1.32:1.84,
   pace:0,moving:false,tracking:0,petPace:0,petRunning:false
  })
  const margin=Math.min(.52,bottom/innerHeight)
  const half=Math.max(1.91/(1-margin),1.68/camera.aspect)
  camera.position.set(8.55,y+1.68,-7)
  camera.lookAt(12.09,y+1.5,-7)
  camera.fov=2*Math.atan(half/3.54)*180/Math.PI
  camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*margin/2,innerWidth,innerHeight)
  villagers(g,camera,choice)
  cast(model,0,false)
  environment(model,camera,0)
  render(0,3.54)
  camera.clearViewOffset()
 }
 // North is -Z, so one metre in X or Z occupies exactly "scale" CSS pixels.
 // Keep the player's perspective camera and its collision state untouched.
 const atlas=new OrthographicCamera(-1,1,1,-1,.1,170)
 atlas.up.set(0,0,-1)
 function overhead(g,x,z,scale){
  atlas.right=innerWidth/(2*scale)
  atlas.left=-atlas.right
  atlas.top=innerHeight/(2*scale)
  atlas.bottom=-atlas.top
  if(g.reaches.active)x+=g.reaches.temple?shrine:origin
  atlas.position.set(x,76,z)
  atlas.lookAt(x,0,z)
  atlas.updateProjectionMatrix()
  const {near,far}=scene.fog
  skyEffects.visible=false
  try{
   villagers(g,atlas)
   environment(g,atlas,0,g.reaches.active?g.pos:null)
   scene.fog.near=atlas.far
   scene.fog.far=atlas.far+1
   render(0,0,atlas)
  }finally{
   skyEffects.visible=true
   scene.fog.near=near
   scene.fog.far=far
  }
 }
 // Borrow the animated cast for the fitting room. Its own camera, sky
 // and lights leave the current story shot or exploration view untouched.
 let previewRoom,illuminate
 const mirror=new PerspectiveCamera(30,1,.065,40)
 function previewCharacter(g,box,view){
  if(!previewRoom){
   previewRoom=new Scene()
   previewRoom.environment=scene.environment
   illuminate=light(previewRoom,renderer,true)
  }
  const {x,y,width,height}=box
  const [center,span,across,range]={
   pair:[1.46,3.59,3.53,6.8],outfit:[1.46,3.46,2.43,6.4],gear:[.73,1.76,2.02,5.4],
   face:[2.12,1.98,2.03,4.2],pet:[.622,1.83,2.21,3.95],
   badge:[2.05,2.34,2.34,5],petBadge:[.661,1.42,1.42,4]
  }[view]
  const scaling=Math.min(width/across,height/span)
  mirror.position.set(0,center+(view==='badge'?0:range*.062),range)
  mirror.lookAt(0,center,0)
  mirror.fov=2*Math.atan(innerHeight/(2*range*scaling))*180/Math.PI
  mirror.setViewOffset(innerWidth,innerHeight,(innerWidth-width)/2-x,(innerHeight-height)/2-y,innerWidth,innerHeight)
  previewRoom.add(players)
  try{
   const petOnly=view==='pet'||view==='petBadge'
   toto.visible=petOnly||view==='pair'
   cast(g,0,petOnly)
   illuminate(mirror,g)
   render(0,range,mirror,previewRoom)
  }finally{
   scene.add(players)
   hero.visible=toto.visible=true
  }
 }
 let plan
 function floorPlan(rect,placed,id,pose){
  plan??=createFloorPlan(village.workshop.model,render)
  plan(rect,placed,id,pose)
 }
 return {
  shopPhotos:g=>village.workshop.photos(renderer,g),floorPlan,frame,story,talk,fitting,overhead,sky,watchSky,holdView,camera,resize,flowers,previewCharacter,customize:cast.customize,
  scenery:islands.resources,releaseStory:islands.clear,prepareTravel:islands.prepareTravel
 }
}
