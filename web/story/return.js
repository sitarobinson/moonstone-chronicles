import {MathUtils,Vector3} from 'three'
import {altar} from '../gameplay/reaches.js'
import {sparkLight} from './sparkLight.js'

const {smoothstep:ease}=MathUtils
const cut=1.86,end=3.65

// Keep the empty chamber in view for a beat. Switch sheets under the fade,
// using the very same exit as walking back through the hall.
export function returnSequence(stage,sounds,game,overlay,still){
 const r=game.reaches
 const view={transport:true,eye:new Vector3(),target:new Vector3(),width:3.25,height:3.03}
 const actor=Object.assign(Object.create(game),{
  pos:new Vector3(),pet:new Vector3(),face:Math.PI,petYaw:Math.PI-.49,pace:0,petPace:0,tracking:0,
  moving:false,petRunning:false,spin:null,swing:-10,hit:-10,treat:-10,shield:0,pulse:-10
 })
 const light=sparkLight(0xffcb64,0xfff0a1,(spark,j,t)=>{
  const u=(t*.83+j*.379)%1,a=j*2.4+t*3.6
  const radius=(.52+.93*Math.sin(Math.PI*u))*(.74+.27*Math.sin(j))
  spark.position.set(radius*Math.cos(a),.17+4.55*u,radius*Math.sin(a))
  spark.scale.setScalar((.059+.036*Math.cos(j))*Math.sin(Math.PI*u))
  spark.rotation.z=a
 })
 // Claim on confirmation, even if the player skips the shot immediately.
 // Only the animated crescent remains visible on its way to the traveler.
 const collected=r.claimMoonstone(game)
 const pickup=collected&&!still?1.35:0
 let time=-pickup,arrived=false
 function arrive(){
  if(arrived)return
  arrived=true
  r.travel(game,r.area,{north:true})
 }
 return {
  advance(dt){
   const last=time
   time+=dt
   if(time>=end)return false
   if(time>=cut)arrive()
   const t=arrived?time-cut:Math.max(0,time)
   const {x,y,z}=arrived?game.pos:r.returnSpot
   const size=arrived?ease(t,.18,.63):1-ease(t,.91,1.36)
   const rise=arrived?1-ease(t,.23,1.24):ease(t,.22,1.33)
   const lift=still?0:rise*1.73
   actor.t=game.t+time+pickup
   actor.storyStone=null
   if(time<0){
    const u=ease(time,-pickup,-.12)
    // Round her shoulder before curving in to the brooch, clear of her face.
    const arc=Math.sin(Math.PI*ease(time,-pickup,0)**1.7)
    actor.storyStone={
     x:-1.86*arc,y:MathUtils.lerp(2+.23*Math.sin(actor.t*3),1.49,u)+1.35*Math.sin(Math.PI*u),
     z:(z-altar.z+1.14)*ease(time,-pickup,-.37)-.55*ease(time,-.28,0),
     size:1-.62*u-.38*ease(time,-.25,0)
    }
   }
   actor.lift=lift
   actor.pos.set(x,y+lift+1.32*(1-size),z)
   actor.pet.set(x+1.17*size,y+lift+1.32*(1-size),z+.33*size)
   view.size=size
   const sweep=pickup?1-ease(time,-.75,.28):0
   actor.face=Math.PI-.94*sweep
   // Stay inside the south arch during the sweep and ahead of the snowbank outside.
   const skyLanding=arrived&&r.area===3
   view.eye.set(x+(skyLanding?.65:1.42-5.02*sweep),y+2.79+.5*lift,z+(skyLanding?4.4:7.72-1.65*sweep))
   view.target.set(x+.38,y+1.85+.53*lift,z)
   overlay.style.setProperty('--fade',arrived?1-ease(t,0,.32):ease(t,1.52,cut))
   light.position.set(x+.27,y,z)
   light.glow.position.set(0,1.63+lift,.79)
   const flash=pickup?ease(time,-.37,-.1)*(1-ease(time,-.1,.33)):0
   light.glow.intensity=still?0:16*(1-size)+3*rise+2*flash
   light.draw(arrived?end-time:time+pickup,still)
   for(const [at,note] of [[.29,0],[.68,1],[1.08,2],[cut+.47,1],[cut+1.15,0]])
    if(last<at&&time>=at)sounds.event('answer',note)
   stage.story(actor,view)
   return true
  },
  close(){
   arrive()
   light.close()
  }
 }
}
