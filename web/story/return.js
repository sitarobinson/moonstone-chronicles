import {MathUtils,Vector3} from 'three'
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
 let time=0,arrived=false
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
   const t=arrived?time-cut:time
   const {x,y,z}=arrived?game.pos:r.returnSpot
   const size=arrived?ease(t,.18,.63):1-ease(t,.91,1.36)
   const rise=arrived?1-ease(t,.23,1.24):ease(t,.22,1.33)
   const lift=still?0:rise*1.73
   actor.t=game.t+time
   actor.lift=lift
   actor.pos.set(x,y+lift+1.32*(1-size),z)
   actor.pet.set(x+1.17*size,y+lift+1.32*(1-size),z+.33*size)
   view.size=size
   view.eye.set(x+1.42,y+2.79+.5*lift,z+7.72)
   view.target.set(x+.38,y+1.85+.53*lift,z)
   overlay.style.setProperty('--fade',arrived?1-ease(t,0,.32):ease(t,1.52,cut))
   light.position.set(x+.27,y,z)
   light.glow.position.set(0,1.63+lift,.79)
   light.glow.intensity=still?0:16*(1-size)+3*rise
   light.draw(arrived?end-time:time,still)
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
