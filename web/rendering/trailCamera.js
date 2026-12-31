import {MathUtils} from 'three'
import {exits,shrine} from '../gameplay/temples.js'
import {islands,span,trailheads,origin,summit,entrance,door} from '../gameplay/reaches.js'

// Shared with the scenery so the camera respects the shoreline openings.
export const borders=islands.map((_,area)=>[-1,1].flatMap(side=>[
 [side*(span+2),0,4,48,true],
 [side*7.12,22.87,7.12,2.42],
 ...(area&&trailheads[area]&&Math.sign(trailheads[area].x-origin)===side?
  [[side*9.5,-23.8,4,3.3],[side*19.5,-23.8,6,3.3]]:[[side*15,-23.8,15,3.3]]),
 [side*12.34,23.25,20.68,1.65]
]))

export function trailClearance(area,ready,x,z,yaw,reach){
 const dx=-Math.sin(yaw),dz=Math.cos(yaw)
 // Sweep toward the camera. Round the corners and ease in as the ray
 // grazes an edge so rotating past a rock doesn't snap the view overhead.
 const rocks=islands[area],desired=reach
 for(const row of [borders[area],rocks]){
  for(const wall of row){
   if(ready&&wall===rocks.at(-1))continue
   const [cx,cz,w,d]=wall
   const a=x-cx,b=z-cz
   if(Math.abs(a)>w/2+reach+1||Math.abs(b)>d/2+reach+1)continue
   const start=Math.hypot(Math.max(0,Math.abs(a)-w/2),Math.max(0,Math.abs(b)-d/2))
   // When already up against a wall, allow a parallel pan.
   const margin=Math.min(.32,start*.6)
   let previous=start
   for(let t=.2;t<=reach+.2;t+=.2){
    const u=Math.max(0,Math.abs(a+t*dx)-w/2)
    const v=Math.max(0,Math.abs(b+t*dz)-d/2)
    const gap=Math.hypot(u,v)
    if(gap>=previous)break
    if(gap<1){
     const clearance=Math.max(0,(gap-margin)/(Math.min(start,1)-margin))
     reach=Math.min(reach,Math.max(.18,t-.55+clearance*desired))
    }
    previous=gap
   }
  }
 }
 return reach
}

// Aim at her standing eye line without following the head's idle motion.
export const eyeHeight=1.96
export function frontOrbit(g,previous,dt){
 const r=g.reaches
 const busy=g.moving||g.room>=0||r.temple||g.t<g.swordReady||g.warning||r.strike
 const facing=busy?0:MathUtils.smoothstep(-Math.cos(g.face+g.yaw),.5,.95)
 return dt?MathUtils.damp(previous,facing,8,dt):facing
}

// Slide along the inside of the chamber instead of passing through a wall.
// Ease into the limit over the last metre, including on diagonal orbits.
function insideWall(value,limit){
 const d=Math.abs(value)-limit
 if(d<=-1)return value
 return Math.sign(value)*(limit-Math.max(0,1-d)**2/4)
}

export function trailCamera(camera,g,close,boom,front,dt){
 const {lerp,smoothstep,damp}=MathUtils
 const p=g.pos,r=g.reaches,exploring=!!r.trail
 const dx=Math.sin(g.yaw),dz=-Math.cos(g.yaw)
 // Look over the roof from afar, then settle low enough to see up the steps.
 const side=Math.abs(dx)>Math.abs(dz)?(dx<0?1:3):dz>0?2:0
 const keyed=side===0&&r.challenge?.kind==='key'
 const facingDoor=r.temple?(r.openSide(side)||keyed?exits[side]:null):g.passage?entrance:null
 const doorView=facingDoor?(1-smoothstep(Math.hypot(p.x-facingDoor.x,p.z-facingDoor.z),5.5,10))*
  smoothstep(r.temple&&side%2?Math.abs(dx):facingDoor===door?dz:-dz,.64,.953)*(1-front):0
 const approach=r.temple||r.road?0:
  smoothstep(-p.z,3,15)*(1-smoothstep(Math.abs(p.x-origin),5,12))*Math.max(0,-dz)*(1-doorView)
 const board=(r.wing||r.sentry)&&!close?1-doorView:0
 const follow=close?5:exploring?6.2+8.8*approach:lerp(10,6.6,doorView)
 const desired=lerp(follow,close?4.6:5.5,front)
 const safe=exploring&&!r.road?trailClearance(r.area,r.ready,p.x-origin,p.z,g.yaw,desired):desired
 // Pull in immediately, then glide back out after clearing a ridge.
 const distance=exploring&&dt?Math.min(safe,damp(Math.min(boom,desired),desired,7,dt)):safe
 const ratio=distance/desired,z=p.z-distance*dz
 const alpine=r.area===3&&exploring
 const climb=alpine?1-smoothstep(p.z,17,23):0
 const groundY=g.groundAt(p.x,p.z)
 const high=exploring?5.1-.65*climb+4.9*approach:10+2.6*board
 const pitch=Math.sin(g.pitch)
 const lift=close?4:lerp(high,4.21,doorView)+(exploring?2.1:5)*pitch
 // Drop to her level on a front orbit. In tight quarters widen the lens,
 // then rise over the obstruction if there is no room left for a full shot.
 const view=front*smoothstep(distance,1.4,2.9)
 const height=lerp(lerp(6.6,lift,ratio),eyeHeight+2.1*pitch,view)
 const floor=alpine?summit(z)+lerp(2.65,.45,view):-Infinity
 camera.position.set(p.x-distance*dx,Math.max(groundY+height,floor),z)
 let ahead=2*ratio*(1-view)
 let aim=lerp(.54+.55*climb+(close?1.3:2.65)*approach*ratio,eyeHeight-.2,view)
 // Lower the sightline with the available clearance to keep her in frame.
 aim=lerp(aim,1.86,doorView*ratio)
 // Leave room for the guardian's crown above the warning on the floor.
 // Lower the sightline as the player turns away or the guardian falls.
 let guardian=0
 if(r.chamber===2){
  const boss=r.boss,x=boss.pos.x-p.x,z=boss.pos.z-p.z
  const facing=(x*dx+z*dz)/Math.max(.01,Math.hypot(x,z))
  const active=boss.hp?1:1-smoothstep(g.t-boss.hit,0,.62)
  guardian=smoothstep(facing,.03,.78)*active
  aim+=guardian*(2.61+.53*smoothstep(x*dx+z*dz,3,8))
 }
 let tight=0
 if(r.temple){
  // The arches project farther into the room below the cornice. Keep
  // the party and the guardian framed as the camera runs out of space.
  const eye=camera.position,limit=7.4+smoothstep(height,7.3,10)
  eye.x=shrine+insideWall(eye.x-shrine,limit)
  eye.z=insideWall(eye.z,limit)
  const behind=(p.x-eye.x)*dx+(p.z-eye.z)*dz
  tight=1-smoothstep(behind,0,distance)
  // Look across the entrance hall to the gate, while retaining the
  // higher reading angle over the puzzle boards in the two wings.
  const gallery=r.chamber===0&&!close?tight*(1-doorView):0
  eye.y=Math.max(eye.y-gallery,groundY+lerp(4,8.5+9*guardian,tight))
  ahead+=tight*guardian*.88+gallery*.96
  aim+=gallery*1.18
 }
 // Offset toward the board so the controls and their effects stay in view together.
 const shift=board*(.33-.17*tight)
 camera.lookAt(lerp(p.x+ahead*dx,shrine,shift),groundY+aim,lerp(p.z+ahead*dz,0,shift))
 if(exploring)camera.rotateX(Math.max(0,-g.pitch-.29)*1.35)
 const extra=r.chamber===0?7:guardian*10
 // Keep the puzzle and patrol in view together on portrait screens.
 const duelWidth=r.sentry?2*Math.atan(.49/camera.aspect)*180/Math.PI:0
 const wide=Math.max(camera.aspect<1?73:55,55+(14+extra)*tight,Math.min(99,duelWidth))
 const fit=2*Math.atan(2.25/distance)*180/Math.PI
 camera.fov=lerp(wide,MathUtils.clamp(fit,wide,82),view)
 camera.updateProjectionMatrix()
 return distance
}
