import {MathUtils,Vector3} from 'three'
import {sparkLight} from './sparkLight.js'

const {smoothstep:ease}=MathUtils
const end=4.65

// Borrow the restored room and wardrobe. Keep the actors and clock separate
// so the retry and a skipped rescue have exactly the same starting state.
export function rescueSequence(stage,sounds,game,overlay,still){
 const actor=Object.assign(Object.create(game),{
  t:game.t,pos:game.pos.clone(),pet:game.pet.clone(),face:Math.PI,petYaw:Math.PI/2,
  hit:-10,swing:-10,pulse:-10,shield:0,treat:-10,ring:-10,alertedAt:-10
 })
 const view={eye:new Vector3(),target:new Vector3(),rescue:true}
 const light=sparkLight(0xffca74,0xffeb9e,(spark,j,t)=>{
  const u=(t-1.55-j*.023)/1.63,a=j*2.4
  const r=.56+.47*Math.cos(j*1.79)+.27*u
  spark.position.set(r*Math.sin(a+u),.25+2.76*u,r*Math.cos(a+u))
  spark.rotation.z=a+u*1.5
  spark.scale.setScalar(u>0&&u<1?.061*Math.sin(Math.PI*u)**2:0)
 })
 const {x,y,z}=actor.pos
 light.position.set(x,y,z)
 let elapsed=0
 return {
  advance(dt){
   const last=elapsed
   elapsed+=dt
   if(elapsed>=end)return false
   const t=elapsed
   overlay.style.setProperty('--fade',1-ease(t,.04,.51)+ease(t,end-.42,end))
   const nudge=still?0:Math.sin(Math.PI*ease(t,.47,1.1))+.92*Math.sin(Math.PI*ease(t,1.15,1.85))
   const awake=ease(t,1.53,2.13),rise=ease(t,2.75,3.62)
   actor.t=game.t+t
   actor.rescue={nudge,awake,rise,blink:Math.sin(Math.PI*ease(t,2.21,2.5))}
   const side=1.49-.23*nudge+.36*ease(t,1.81,2.78)
   actor.pet.set(x+side,game.groundAt(x+side,z+.36),z+.36)
   actor.petYaw=Math.PI/2+.26*awake
   if(last<.76&&t>=.76)sounds.event('nuzzle')
   if(last<1.63&&t>=1.63)sounds.event('answer',0)
   if(last<2.08&&t>=2.08)sounds.event('answer',1)
   if(last<3.23&&t>=3.23)sounds.event('answer',2)
   const pull=still?0:ease(t,1.82,3.91)
   view.eye.set(x+1.09-.55*pull,y+1.87+.39*pull,z+5.77)
   view.target.set(x+.66,y+1.08+.38*(still?1:pull),z)
   view.height=still?2.11:1.57+.51*pull
   view.width=2.17+.19*pull
   light.glow.position.set(.63,1.18,1.17)
   light.glow.intensity=still?0:3.5*awake*(1-ease(t,2.62,4))
   light.draw(t,still)
   stage.story(actor,view)
   return true
  },
  close(){light.close()}
 }
}
