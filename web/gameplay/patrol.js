import {height} from './sites.js'
import {CatmullRomCurve3,Vector3,MathUtils} from 'three'

// The first flyover is peaceful. The first dive happens on the return leg.
export const circuit=34
export const warningLead=1.75
export const breathLength=1.8
// Hold the launch flash until the glove has lifted clear of the case.
export const pulseWindup=.46
export const pulseTravel=pulseWindup+.46
export const swingTime=.6,protectionCooldown=5
const path=new CatmullRomCurve3([
 [6,11.95,-2.2],[-5,13.3,3.3],[-20,18,1],[-33,23,-14],
 [-38,29,-36],[-29,33,-55],[-7,31,-63],[17,30,-60],
 [36,29,-49],[41,27,-29],[34,22,-15],[19,16,-9]
].map(p=>new Vector3(...p)),true)

// Trace a vertical circle over a short section of the normal patrol.
export function loopAngle(t){
 return 2*Math.PI*MathUtils.clamp((t%circuit-12)/4,0,1)
}
export function courseTime(t){
 const phase=t%circuit
 if(phase<12)return t
 if(phase<16)return t-phase+12+Math.sin(loopAngle(t))*2/Math.PI
 return t-4+4*MathUtils.smoothstep(phase,16,29)
}
// The ridge north of the walking boundary has room for the full wingspan.
export const touchdown=25.5,liftoff=28.5
const approach=18,flare=23,rejoin=circuit-warningLead
const perch=new Vector3(11,height(11,-27.8)+1.3,-27.8)
const gate=new Vector3(10,24,-33),descent=new Vector3(1,-6,5)
const startPoint=new Vector3(),velocity=new Vector3()
const still=new Vector3()

// Cubic Hermite segments match positions and velocities at patrol joins.
function arc(out,t,duration,a,va,b,vb){
 const u=t/duration,v=1-u
 return out.copy(a).multiplyScalar(v*v*(1+2*u)).addScaledVector(va,t*v*v)
  .addScaledVector(b,u*u*(3-2*u)).addScaledVector(vb,-duration*u*u*v)
}
function normal(t,out){
 coursePoint(courseTime(t),out)
 out.y+=5.2*(1-Math.cos(loopAngle(t)))
 return out
}
export function positionAt(t,out=new Vector3()){
 const phase=t%circuit
 if(phase<approach||phase>=rejoin)return normal(t,out)
 if(phase<flare){
  const start=t-phase+approach
  normal(start,startPoint)
  normal(start+.001,velocity).sub(startPoint).multiplyScalar(1000)
  return arc(out,phase-approach,flare-approach,startPoint,velocity,gate,descent)
 }
 if(phase<touchdown)return arc(out,phase-flare,touchdown-flare,gate,descent,perch,still)
 if(phase<=liftoff)return out.copy(perch)
 const end=t-phase+rejoin
 normal(end,startPoint)
 normal(end-.001,velocity).sub(startPoint).multiplyScalar(-1000)
 const elapsed=phase-liftoff
 arc(out,elapsed,rejoin-liftoff,perch,still,startPoint,velocity)
 // Gain clearance before crossing the trees and roofs.
 const u=elapsed/(rejoin-liftoff)
 out.y+=6*Math.sin(Math.PI*u)**2
 return out
}

export function coursePoint(t,out=new Vector3()){
 const lap=t/circuit
 path.getPoint(lap-Math.floor(lap),out)
 // Vary alternate loops, keeping the low pass over the same open lane.
 const breeze=Math.sin(Math.PI*lap)
 out.x+=5*breeze
 out.z-=4*breeze
 out.y+=2.1*breeze+.53*Math.sin(t*1.13)
 return out
}

const {smoothstep}=MathUtils
export function callAge(g){
 if(g.done)return -1
 const warning=g.t-g.attackAt+warningLead
 if(warning>=0&&warning<2.9)return warning
 if(g.t>=.54&&g.t<3.41)return g.t-.54
 const far=g.t%circuit-16.7
 return far>=0&&far<2.87?far:-1
}
export function jawOpen(g){
 const a=callAge(g)
 const open=smoothstep(a,.08,.33)*(1-smoothstep(a,1.55,2.59))
 const breath=smoothstep(g.t-g.attackAt,-.19,.06)*(1-smoothstep(g.t-g.attackAt,1.42,breathLength))
 return Math.max(open*(.92+.08*Math.sin(a*6)),g.done?0:breath)
}
