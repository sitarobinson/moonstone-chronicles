import {Color,MathUtils,Vector3} from 'three'
import {Game} from '../../game.js'
import {sparkLight} from './sparkLight.js'
import {crossings} from '../gameplay/crossings.js'
import {entrance,gate,summit,temples} from '../gameplay/reaches.js'
import {bellSequence} from './bell.js'

const {smoothstep:ease,lerp}=MathUtils
const cut=.38,unlock=.89,open=2.77,end=4.36

// Glints from the two crests drift through the opening and down the bridge.
function gateSpark(spark,j,t){
 const u=MathUtils.clamp((t-unlock-.028*j)/2.11,0,1)
 const s=j%2?1:-1,a=j*2.4+u*3.1
 spark.position.set(s*(.78+.48*Math.cos(a)),1.78+.64*Math.sin(a)-.85*u,1.1-9*u*u)
 spark.rotation.z=.24*j-u
 spark.scale.setScalar(Math.sin(Math.PI*u)**2*(.035+.021*(j%4)))
}

// Frame the entrance on a separate sheet while the player's scene stays paused.
export function victorySequence(stage,sounds,at,overlay,still,area,temple=false){
 let tower=!temple&&area===0?bellSequence(stage,sounds,at,overlay,still):null
 const outside=new Game(undefined,stage.flowers,true),r=outside.reaches
 r.area=area
 if(!temple)r.boss.hp=0
 outside.done=area>0||!temple
 r.fires.fill(true)
 outside.count=3
 r.lit=3
 for(const foe of r.foes)foe.hp=0
 outside.pos.copy(temple?(area?entrance:gate):r.trailhead)
 if(area===3)outside.pos.y=summit(outside.pos.z)
 const {x,y,z}=outside.pos
 const view={eye:new Vector3(),target:new Vector3()}
 const color=[0xffbf55,0x9cfff8,0xaff0ff,0x97e9ff][area]
 const light=sparkLight(color,new Color(color).multiplyScalar(2.5),gateSpark)
 light.position.copy(outside.pos)
 const title=overlay.querySelector('#trailTitle')
 title.textContent=temple?temples[area]:crossings[area].name
 let time=0,elapsed=0
 return {
  advance(dt){
   elapsed+=dt
   if(tower){
    if(tower.advance(dt))return true
    tower.close()
    tower=null
    // The tower has already faded to black.
    time=cut
   }
   const previous=time
   time+=dt
   if(time>=end)return false
   overlay.style.setProperty('--fade',time<cut?ease(time,.05,cut):
    1-ease(time,cut,cut+.43)+ease(time,end-.43,end))
   if(time<cut)return true
   if(previous<unlock&&time>=unlock){
    if(!temple)sounds.event('note',area)
    sounds.event('unlatch')
   }
   if(previous<open&&time>=open)sounds.event('gateStop')
   const swing=ease(time,unlock+.12,open)
   const push=still?0:ease(time,1.32,end-.35)
   outside.t=at+elapsed
   if(temple){
    view.templeOpen=swing
    view.eye.set(x+.72*(1-push),y+3.2-.83*push,z+7.6-4.1*push)
    view.target.set(x,y+3.13-1.35*push,z-2.5*push)
    view.height=lerp(3.96,2.38,push)
    view.width=lerp(4.2,2.32,push)
   }else{
    view.gateOpen=swing
    view.eye.set(x+.62*(1-push),y+2.51+.43*push,z+8.7-4.59*push)
    view.target.set(x,y+2.47-1.19*push,z-3.5*push)
    view.height=lerp(3.54,2.97,push)
    view.width=lerp(3.45,3.01,push)
   }
   light.glow.position.set(0,2.22,2.04-5.14*swing)
   light.glow.intensity=5+(still?0:24*ease(time,.7,1.05)*(1-ease(time,1.2,2.95)))
   light.draw(time,still)
   title.hidden=false
   title.style.opacity=ease(time,1.98,2.64)*(1-ease(time,end-.58,end-.11))
   stage.story(outside,view)
   return true
  },
  close(){
   tower?.close()
   light.close()
   if(!temple&&time<unlock)sounds.event('note',area)
   title.hidden=true
   title.textContent=''
  }
 }
}
