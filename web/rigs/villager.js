import {Group,Object3D,Quaternion,Vector3} from 'three'
import {group} from '../../world.js'
import {poseHand} from '../characters/hands.js'

export function createVillagerRig({bendsKnees=false,restWidth=.521,satchel=false}={}){
 const root=new Group()
 const torso=group(root),head=group(root,0,2,0)
 head.name='Head'
 torso.name='Torso'
 const legs=[-1,1].map(s=>group(root,s*.18,.715,0))
 const knees=bendsKnees?legs.map(leg=>{
  const shin=group(leg,0,-.554,0)
  return {shin,thigh:group(shin,0,.277,0)}
 }):[]

 // Each arm follows its own prop or rests clear of the outfit.
 function bindArm(s,{upper,lower,sleeve,joint,cuff,hand,rolled}){
  const shoulder=new Vector3(.353*s,1.31,0),elbow=new Vector3(),delta=new Vector3()
  const back=new Vector3(0,0,1),gripAngle=new Quaternion(),inverse=new Quaternion()
  const rest=new Vector3(s*restWidth,.793,satchel&&s<0?-.217:-.112)
  const hanging=new Quaternion().setFromUnitVectors(back,new Vector3(-s*.16,1,.075).normalize())
  function segment(m,a,b){
   m.position.lerpVectors(a,b,.5)
   delta.subVectors(b,a)
   m.scale.y=delta.length()
   m.quaternion.setFromUnitVectors(Object3D.DEFAULT_UP,delta.normalize())
  }
  return (x,y,z,{anchor,hold=1,relax=x===undefined?1:0,lift=0}={})=>{
   const free=relax*(anchor?1-hold:1)
   const end=hand.position
   if(x===undefined)end.copy(rest)
   else end.set(x,y,z).lerp(rest,relax)
   if(anchor){
    end.lerp(root.worldToLocal(anchor.getWorldPosition(delta)),hold)
    anchor.getWorldQuaternion(gripAngle).premultiply(root.getWorldQuaternion(inverse).invert())
   }
   shoulder.set(.353*s,1.31,0)
   if(torso.userData.fixedReach){
    // Solve equal-length segments in the plane of the elbow and wrist.
    shoulder.applyMatrix4(torso.matrix)
    if(free){
     end.x+=s*.046*free
     end.y+=free*(shoulder.y-.698-rest.y)
     end.z+=free*(shoulder.z-.046)
    }
    delta.subVectors(end,shoulder)
    const reach=Math.min(.8,delta.length())
    delta.normalize()
    end.copy(shoulder).addScaledVector(delta,reach)
    elbow.set((.85-.39*free)*s,-1,.47+.33*free)
    elbow.addScaledVector(delta,-elbow.dot(delta)).setLength(Math.sqrt(Math.max(0,.16-reach*reach*.25)))
    elbow.add(shoulder).addScaledVector(delta,reach*.5)
   }else{
    elbow.lerpVectors(shoulder,end,.5)
    elbow.x+=s*(.105-.067*free)
    elbow.y+=lift-.14*(1-free)
    elbow.z+=.042*(1-free)
   }
   joint.position.copy(elbow)
   segment(upper,shoulder,elbow)
   segment(lower,elbow,end)
   // The forearm spans the entire reach. Stop its sleeve at the wrist.
   const gap=Math.min(.5,.079/lower.scale.y)
   sleeve.scale.y=1-gap
   sleeve.position.y=-gap*.5
   cuff.position.lerpVectors(elbow,end,rolled?.08:1-gap)
   cuff.quaternion.copy(lower.quaternion)
   hand.quaternion.setFromUnitVectors(back,delta.negate())
   hand.quaternion.slerp(hanging,free)
   if(anchor)hand.quaternion.slerp(gripAngle,hold)
   poseHand(hand,relax,anchor?hold:0)
  }
 }
 return {root,torso,head,legs,knees,bindArm}
}
