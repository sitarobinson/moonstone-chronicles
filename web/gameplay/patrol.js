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
 [.35,11.55,-5.2],[-.4,12,-.3],[-3.6,15.45,2],[-9.4,16.9,.95],
 [-14.2,15.65,-5.7],[-11.7,16.75,-12],[-3,16.75,-15],[8,16,-12],
 [14,14.5,-4],[14,14,5],[10,14.5,8],[7.35,16.85,-7.25]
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
// The lawn between the temple forecourt and the first tree east of it.
// Face the village and keep both the approach and the bank inside the wall.
export const touchdown=25.5,liftoff=28.5
const approach=18,flare=23,bank=liftoff+1.75,rejoin=circuit-warningLead
const lawnX=10.5,lawnZ=-17.9
const perch=new Vector3(lawnX,height(lawnX,lawnZ)+1.3,lawnZ)
const glide=new Vector3(lawnX-1.55,16,lawnZ-.78),descent=new Vector3(3.55,-3,.78)
const climb=new Vector3(lawnX-4,15.25,lawnZ+4.3),turn=new Vector3(-2,4,4.5)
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
  return arc(out,phase-approach,flare-approach,startPoint,velocity,glide,descent)
 }
 if(phase<touchdown)return arc(out,phase-flare,touchdown-flare,glide,descent,perch,still)
 if(phase<=liftoff)return out.copy(perch)
 // Lift away from the tree before banking over the Weaver's roof.
 if(phase<bank)return arc(out,phase-liftoff,bank-liftoff,perch,still,climb,turn)
 const end=t-phase+rejoin
 normal(end,startPoint)
 normal(end-.001,velocity).sub(startPoint).multiplyScalar(-1000)
 return arc(out,phase-bank,rejoin-bank,climb,turn,startPoint,velocity)
}

export function coursePoint(t,out=new Vector3()){
 const lap=t/circuit
 path.getPoint(lap-Math.floor(lap),out)
 // Vary alternate loops, keeping the low pass over the same open lane.
 const breeze=Math.sin(Math.PI*lap)
 out.x+=.7*breeze
 out.z-=1.1*breeze
 out.y+=.65*breeze+.53*Math.sin(t*1.13)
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
