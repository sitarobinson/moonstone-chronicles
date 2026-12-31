import {Euler,MathUtils,Matrix4,Quaternion,Vector3} from 'three'
import {poseHand} from './hands.js'
import {arms,body} from '../rigs/hero.js'

const {sin,PI,sqrt}=Math
const {clamp,smoothstep,lerp}=MathUtils
const down=new Vector3(0,-1,0)
const vertical=new Vector3(0,1,0)

// Solve the shoulder and elbow in torso space. All targets are authored in
// this frame so leaning, turning, and scrubbing preserve hand contact.
function arm(upper,{elbow,hand},side){
 const a=-elbow.position.y,b=-hand.position.y
 const line=new Vector3(),pole=new Vector3(),joint=new Vector3()
 const lower=new Quaternion(),inverse=new Quaternion()
 const x=new Vector3(),y=new Vector3(),z=new Vector3(),basis=new Matrix4()
 const gripFrame=new Matrix4(),gripAngle=new Quaternion()
 const flatPalm=new Quaternion().setFromEuler(new Euler(0,-side*PI/2,side*PI/2,'ZXY'))
 // Empty hands hang down with the thumbs pointing forward.
 const hanging=new Quaternion().setFromUnitVectors(vertical,z.set(0,0,-1))
 hanging.premultiply(new Quaternion().setFromEuler(new Euler(.08,0,side*.2)))
 return (target,fold,lift,relax,hold=0,raise=0,angle,gift,carry)=>{
  const anchor=gift?.grips[side>0?1:0]
  if(anchor){
   anchor.updateWorldMatrix(true,false)
   gripFrame.copy(body.matrixWorld).invert().multiply(anchor.matrixWorld)
   target.lerp(x.setFromMatrixPosition(gripFrame),gift.take)
   // Reach around the sword hilt before closing on the near roll.
   if(side>0)target.x+=.145*sin(PI*gift.take)
   gripAngle.setFromRotationMatrix(gripFrame.extractRotation(gripFrame))
  }
  line.subVectors(target,upper.position)
  const length=clamp(line.length(),.05,a+b-.001)
  line.normalize()
  const along=(a*a-b*b+length*length)/(2*length)
  // Bend outward, then let the elbow travel under the raised glove.
  pole.set(side*.97,-.55+.53*hold+.67*lift-.69*raise,.64-.38*hold+.13*raise)
  pole.addScaledVector(line,-line.dot(pole)).normalize()
  joint.copy(line).multiplyScalar(along).addScaledVector(pole,sqrt(Math.max(0,a*a-along*along)))
  upper.quaternion.setFromUnitVectors(down,x.copy(joint).normalize())
  z.copy(joint).addScaledVector(line,-length).normalize()
  lower.setFromUnitVectors(down,x.copy(z).negate())
  elbow.quaternion.copy(upper.quaternion).invert().multiply(lower)

  // The cover defines the glove orientation independently of the elbow.
  if(anchor&&gift.reading!==undefined){
   hand.quaternion.copy(gripAngle).premultiply(inverse.copy(lower).invert())
   poseHand(hand,0,1)
   return
  }
  // The back of the glove follows the sleeve. Only a little roll is needed
  // to turn the thumb toward the palm as the fingers close.
  y.set(-.16*side,lerp(.27,1,fold),lerp(-1,-.16,fold))
  if(hold){
   // The fingers roll around the grip during the flourish. Allow the
   // palm to bend at the cuff without turning the forearm inside out.
   y.lerp(x.set(0,lerp(-1,1,raise),0).applyQuaternion(angle),.9*hold*(2*raise-1)**2).normalize()
   z.addScaledVector(y,-.72*hold*z.dot(y)).normalize()
  }
  x.crossVectors(y,z).normalize()
  y.crossVectors(z,x)
  hand.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z))
  hand.quaternion.slerp(hanging,side>0?1-hold:relax*(1-hold))
  if(anchor)hand.quaternion.slerp(gripAngle,gift.take)
  if(carry){
   // Fingers point up, thumbs in and palms flat against the timber.
   body.getWorldQuaternion(inverse).invert()
   gripAngle.setFromAxisAngle(vertical,Math.atan2(carry.nx,carry.nz)).multiply(flatPalm)
   hand.quaternion.slerp(gripAngle.premultiply(inverse),carry.reach)
  }
  hand.quaternion.premultiply(inverse.copy(lower).invert())
  poseHand(hand,carry?lerp(relax,1,carry.reach):relax,gift?.take??0)
 }
}

export function armGesture({gloves,prop,male}){
 const {sheath,wand,crystals}=prop
 const left=arm(arms[0],gloves[0],-1),right=arm(arms[1],gloves[1],1)
 const axis=new Vector3(),rest=new Vector3(),ready=new Vector3()
 const swing=new Euler()
 function carryTarget(grip,side){
  const {box,lift,reach,nx,nz,depth}=grip
  const offset=depth+.044
  ready.set(box.x+nx*offset+nz*side*.36,box.y-box.h+.81+lift,box.z+nz*offset-nx*side*.36)
  rest.lerp(body.worldToLocal(ready),reach)
 }
 return (pose,t)=>{
  const {draw,cast,slash,windup,support,spin,walk,run,foot,air,joy,breath,reach,checkIn,alarm,landing}=pose
  const grip=clamp(draw/.24,0,1),close=smoothstep(draw,.105,.24)
  const slide=smoothstep(draw,.24,.63),raise=smoothstep(draw,.63,1)
  const tip=smoothstep(draw,.12,.51)*(1-smoothstep(draw,.66,.99))
  const sway=.037*foot+.014*breath-.025*landing
  const relax=(1-.28*joy-.21*alarm)*(1-(pose.carry?.reach??0))

  // One rigid prop stays in the scene. The guard sits immediately above
  // the opening until the fingers close. Keep both axes coincident until
  // the tip is clear, including when sampling the return in reverse.
  sheath.position.set(.349,.904,-.422)
  sheath.rotation.set(-.005-.115*tip+sway*(1-tip),0,-PI+(.782+.35*sway)*(1-tip)+.5*tip)
  axis.copy(vertical).applyQuaternion(sheath.quaternion)
  wand.position.copy(sheath.position).addScaledVector(axis,-.187-.704*slide)
  ready.set(.817-.32*cast-.23*slash+.06*windup,
   1.588+.068*reach+.016*breath-.143*cast-.09*slash+.073*windup,
   -.423-.28*cast-.028*slash+.18*windup)
  // Bring the grip between the shoulders before the supporting hand
  // closes. Both hand positions must stay within the two arm spans.
  ready.lerp(rest.set(.165+.117*windup-.31*slash,
   1.45+.09*windup-.121*slash,-.59+.11*windup-.005*slash),support)
  ready.lerp(rest.set(.015,1.33,-.659),spin)
  wand.position.lerp(ready,raise)
  const arc=sin(PI*raise)
  wand.position.x+=.047*arc
  wand.position.y-=.084*arc
  swing.set(lerp(sheath.rotation.x,.092-.73*cast-.58*slash+.24*windup,raise),
   -.31*arc,lerp(sheath.rotation.z,-.42+.063*reach+.69*cast+.48*slash-.38*windup,raise))
  swing.x=lerp(swing.x,-.94+.46*windup-.51*slash,support*raise)
  swing.z=lerp(swing.z,-.68-.46*windup+1.68*slash,support*raise)
  swing.x=lerp(swing.x,-1.55,spin)
  swing.z=lerp(swing.z,.02,spin)
  wand.rotation.copy(swing)
  const glitter=smoothstep(draw,.28,.78)
  crystals.visible=glitter>0&&glitter<1
  crystals.position.y=.17+.676*glitter
  crystals.rotation.y=t*3.2+glitter*2
  crystals.scale.setScalar(.76*sin(PI*glitter))

  // The jacket leaves room for the longer arms to hang closer to the hips.
  const relaxed=1-smoothstep(Math.max(joy,air,draw,alarm),0,.32)
  const reachBack=(.095+.025*run)*foot
  const hang=(male?.618:.711)+.002*breath+.014*foot*foot
  const depth=-.076
  const width=(male?.59:.663)+.032*walk+.036*run
  rest.set(.481+.097*walk+.245*joy+.152*air, .843+.105*walk+.326*joy+.089*air+.015*breath,
   -.397+.148*foot-.058*checkIn-.057*joy)
  rest.lerp(ready.set(width,hang,depth+reachBack),relaxed)
  rest.lerp(wand.position,grip)
  rest.x+=.072*sin(PI*grip)
  if(pose.gift)body.updateWorldMatrix(true,false)
  if(pose.sit)rest.lerp(ready.set(.54,1.096,-.448),pose.sit)
  if(pose.carry)carryTarget(pose.carry,1)
  right(rest,grip,slide,relax*(1-close),grip,raise,wand.quaternion,pose.gift,pose.carry)

  rest.set(-.434-.108*air-.183*joy-.092*walk+.077*draw,
   .923+.156*draw+.176*joy+.056*checkIn+.119*walk+.011*breath,
   -.402-.159*foot-.024*checkIn-.041*draw)
  rest.lerp(ready.set(-width,hang,depth-reachBack),relaxed)
  const lowerGrip=axis.set(0,-.216,0).applyQuaternion(wand.quaternion).add(wand.position)
  rest.lerp(lowerGrip,support)
  if(pose.sit)rest.lerp(ready.set(-.54,1.096,-.448),pose.sit)
  if(pose.carry)carryTarget(pose.carry,-1)
  left(rest,lerp(.26+.45*draw+.21*walk,1,support),.23*draw,
   relax*(1-.72*draw)*(1-support),support,support,wand.quaternion,pose.gift,pose.carry)
 }
}
