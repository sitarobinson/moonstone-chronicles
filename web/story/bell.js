import {Color,MathUtils,Vector3} from 'three'
import {Game} from '../../game.js'
import {sparkLight} from './sparkLight.js'
import {clockSite,height} from '../gameplay/sites.js'

const {smoothstep:ease,lerp}=MathUtils
const gap=.86
export const tolls=[1.68,1.68+gap,1.68+2*gap]
const end=5.48,cut=.42

// Alternate the direction at each strike, then let the swing die away.
export function bellSwing(t){
 if(t<tolls[0]-gap/2||t>=end)return 0
 return Math.cos((t-tolls[0])*Math.PI/gap)*ease(t,tolls[0]-gap/2,tolls[0]-.13)*
  (1-ease(t,tolls[2],end))**2
}

export function towerShot(t,still=false){
 const {x,z}=clockSite,y=height(x,z)
 const approach=still?1:ease(t,cut,2.36)
 const retreat=still?0:ease(t,3.38,end)
 return {
  eye:new Vector3(x+lerp(2.18,.22,approach)-1.61*retreat,y+7.52+1.91*approach+2.34*retreat,z-13.5+4.4*approach-6*retreat),
  target:new Vector3(x,y+8.46+1.62*approach-.58*retreat,z),
  height:5.61-3.43*approach+3.48*retreat,width:4.55-2.26*approach+2.46*retreat,
  tower:true
 }
}

function bellSpark(spark,j,t){
 const u=MathUtils.clamp((t-tolls[j%3]-.036*(j%7))/1.49,0,1)
 const a=j*2.4,r=.77+(1-(1-u)**2)*(1.24+.24*(j%6))
 spark.position.set(r*Math.sin(a),r*Math.cos(a)+.96*u,-1.17-(1.24+.64*Math.cos(j))*u)
 spark.rotation.z=.17*j+u
 spark.scale.setScalar(Math.sin(u*Math.PI)**2*(.032+.015*(j%4)))
}

// Rehearse the tower on a separate clock. The party, attacks and camera
// stay exactly where the last blow landed in the Temple of Dawn.
export function bellSequence(stage,sounds,at,overlay,still){
 const village=new Game(undefined,stage.flowers,true)
 const light=sparkLight(0xffb947,new Color(3,1.78,.52),bellSpark)
 light.position.set(clockSite.x,height(clockSite.x,clockSite.z)+9.81,clockSite.z)
 light.glow.position.set(0,-.42,-1.4)
 village.done=true
 village.ring=at
 let time=0
 return {
  advance(dt){
   const previous=time
   time+=dt
   if(time>=end)return false
   overlay.style.setProperty('--fade',time<cut?ease(time,.1,cut):
    1-ease(time,cut,cut+.42)+ease(time,end-.43,end))
   if(time<cut)return true
   village.t=at+time
   for(const strike of tolls)if(previous<strike&&time>=strike)sounds.event('toll')
   const age=time-(tolls.findLast(at=>time>=at)??Infinity)
   light.glow.intensity=5+(age>=0?23*Math.exp(-age*4.3):0)
   light.draw(time,still)
   stage.story(village,towerShot(time,still))
   return true
  },
  close(){light.close()}
 }
}
