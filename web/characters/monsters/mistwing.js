import {
 CircleGeometry,MathUtils,MeshBasicMaterial,OctahedronGeometry,PlaneGeometry,
 RingGeometry,TorusGeometry,Vector3
} from 'three'
import {group,mesh} from '../../../world.js'
import {createMistwingRig} from '../../rigs/mistwing.js'
import {releaseTime,dropDelay,dropRadius} from '../../gameplay/reaches.js'
import {oval,shine,roundedBody,sweep,plume,smile,storyEyes} from './monsterParts.js'

const violetCoat=roundedBody(false,true)
const moonstone=new MeshBasicMaterial({color:0xb3ffe2})
const flash=new MeshBasicMaterial({color:0xffb151})
// Small folded fans open behind the shoulders. Curved ribs separate each lobe.
function fan(pivot,bake,s){
 const wing=group(pivot)
 for(let j=0;j<3;j++){
  const lobe=group(wing)
  lobe.rotation.z=s*(.93-.39*j)
  plume(lobe,[[0,0,0],[s*.36,.06,-.11],[s*.77,.13,-.19],[s*(1.14-.11*j),.29,-.29]],
   [.09,.181,.15,.006],0x424577,0x6ce0c0,.12)
  sweep(lobe,0x454672,[[0,-.065,.05],[s*.41,-.094,.012],[s*.77,.008,-.14]],[.041,.031,.008])
 }
 bake(wing)
}
// A rounded, tapered arm follows the paw along a bent elbow. Both end
// rings sit inside the adjoining meshes, even during the overhead windup.
function wingArm(body,{side,shoulder,elbow,wrist}){
 const center=new Vector3(),axis=new Vector3()
 const across=new Vector3(),up=new Vector3()
 const rows=10,sides=12
 const geometry=new PlaneGeometry(1,1,sides,rows)
 const p=geometry.attributes.position,n=geometry.attributes.normal
 const arm=mesh(body,geometry,0x928bc6)
 arm.name=side<0?'Left flight arm':'Right flight arm'
 return ()=>{
  elbow.lerpVectors(shoulder,wrist,.5)
  elbow.x+=side*.22
  elbow.y-=.16
  for(let j=0;j<=rows;j++){
   const t=j/rows,u=1-t
   center.copy(shoulder).multiplyScalar(u*u).addScaledVector(elbow,2*t*u).addScaledVector(wrist,t*t)
   axis.copy(elbow).sub(shoulder).multiplyScalar(u).addScaledVector(wrist,t).addScaledVector(elbow,-t).normalize()
   across.set(1,0,0).cross(axis).normalize()
   up.crossVectors(across,axis)
   const radius=.152-.026*t-.013*Math.sin(Math.PI*t)
   for(let k=0;k<=sides;k++){
    const a=k*2*Math.PI/sides,i=j*(sides+1)+k
    const x=across.x*Math.cos(a)+up.x*Math.sin(a)
    const y=across.y*Math.cos(a)+up.y*Math.sin(a)
    const z=across.z*Math.cos(a)+up.z*Math.sin(a)
    p.setXYZ(i,center.x+x*radius,center.y+y*radius,center.z+z*radius)
    n.setXYZ(i,x,y,z)
   }
  }
  p.needsUpdate=n.needsUpdate=true
  geometry.computeBoundingSphere()
 }
}
export function mistwing(parent,bake){
 const {root,body,skin,tail,wings,eyes,paws,arms}=createMistwingRig()
 parent.add(root)
 const bendArms=[]
 mesh(skin,violetCoat,0xffffff)
 plume(tail,[[0,0,0],[.34,-.073,-.38],[.93,-.023,-.57],[1.24,.17,-.41],[1.51,.13,-.32]],
  [.27,.19,.11,.072,.007],0x675e9c,0x413c74,.26)
 bake(tail)
 for(const [i,s] of [-1,1].entries()){
  fan(wings[i],bake,s)
  plume(skin,[[.52*s,1.53,0],[.75*s,1.71,0],[.78*s,1.97,-.035],[.6*s,2.31,-.08],[.52*s,2.58,.013]],
   [.17,.211,.179,.08,.002],0x453765,0x68dfcd,.13)
  oval(skin,0x463655,.62*s,1.602,.011,.21,.092,.233).rotation.z=-s*.68
  plume(skin,[[.63*s,1.28,0],[.922*s,1.28,-.028],[1.21*s,1.46,-.03]],[.133,.09,.004],0x746aa4,0xbdb1de,.1)
  const eye=eyes[i]
  oval(eye,0x262141,0,0,0,.168,.19,.061)
  oval(eye,0x544e82,0,-.089,.048,.107,.06,.017)
  oval(eye,shine,.041*s,.064,.06,.029,.04,.013)
  bake(eye)
  oval(skin,0x7776b0,.31*s,.148,.165,.195,.13,.213)
  bendArms.push(wingArm(body,arms[i]))
  const paw=paws[i]
  oval(paw,0x9891cb,0,0,0,.168,.176,.165)
  for(let j=-1;j<=1;j++)oval(paw,0xd7caef,j*.057,-.081,.128,.024,.042,.032)
  bake(paw)
  for(let j=0;j<2;j++)oval(skin,0xd8c7ec,s*(.233+j*.141),1.57-j*.063,.47,.029,.064,.026).rotation.z=s*.41
 }
 smile(skin,1.024,.694,.144)
 oval(skin,0x8983be,0,1.758,.164,.285,.16,.256)
 mesh(skin,new OctahedronGeometry(.101),moonstone,0,1.426,.661).scale.y=1.37
 bake(skin)
 const drop=group(root),seed=group(drop)
 oval(seed,0x31264e,0,0,0,.245,.245,.245)
 mesh(seed,new TorusGeometry(.24,.022,8,24),0xe48644).rotation.x=Math.PI/2
 mesh(seed,new OctahedronGeometry(.081),flash,0,.27,0)
 bake(seed)
 const held=seed.clone()
 body.add(held)
 held.name='Held night bomb'
 seed.name='Falling night bomb'
 const rim=mesh(drop,new RingGeometry(dropRadius-.08,dropRadius,64),new MeshBasicMaterial({color:0xff7448}))
 const pool=mesh(drop,new CircleGeometry(dropRadius,64),new MeshBasicMaterial({color:0xff433c,transparent:true,depthWrite:false}))
 const burst=oval(drop,new MeshBasicMaterial({color:0xffd77a,transparent:true,depthWrite:false}),0,.08,0,1,1,1)
 for(const m of [rim,pool])m.rotation.x=-Math.PI/2
 drop.traverse(m=>m.castShadow=m.receiveShadow=false)
 const expression=storyEyes(eyes)
 root.userData.pose=(f,g)=>{
  expression(f.mood)
  const t=g.t,phase=5*t+f.index*2.1,beat=Math.sin(phase*2.5)
  const age=f.drop?t-f.drop.at:-1
  const ease=(a,b)=>MathUtils.smoothstep(age,a,b)
  const grasp=ease(0,.19)-ease(releaseTime,releaseTime+.36)
  const lift=ease(.12,.58),thrust=ease(.64,releaseTime)
  const recoil=ease(releaseTime,releaseTime+.17)-ease(releaseTime+.17,releaseTime+.52)
  body.position.y=.54+.105*Math.sin(phase)*(1-grasp)+.11*grasp+.19*recoil
  body.rotation.set(.125*f.pace*(1-grasp)-.14*(lift-thrust)+.14*recoil,
   f.yaw,.035*Math.sin(phase*.7)*(1-grasp),'YXZ')
  held.visible=age>=0&&age<releaseTime
  held.scale.setScalar(ease(0,.17))
  held.position.set(0,.62+.43*lift-.52*thrust,.81+.18*lift-.11*thrust)
  tail.rotation.y=.24*Math.sin(phase*.73)
  for(let j=0;j<2;j++){
   const s=j?1:-1
   wings[j].rotation.z=s*(.55*beat-.18+.27*(lift-thrust)-.28*recoil)
   paws[j].position.set(s*(.42-.143*grasp+.16*recoil),
    .693+grasp*(held.position.y-.693)-.17*recoil,
    .456+grasp*(held.position.z-.456))
   bendArms[j]()
   paws[j].rotation.x=-.31*grasp+.53*recoil
   eyes[j].scale.y=1-.94*Math.max(0,Math.cos(phase*.4))**88
  }
  drop.visible=!!f.drop
  if(!f.drop)return
  const {pos,yaw,distance}=f.drop
  drop.position.set(pos.x-f.pos.x,.065,pos.z-f.pos.z)
  pool.visible=rim.visible=age<dropDelay
  seed.visible=age>=releaseTime&&age<dropDelay
  // Start at the paws, then travel independently to the marked ground.
  const flight=.31+.066*distance
  const v=MathUtils.clamp((age-releaseTime)/flight,0,1)
  const back=(.88-distance)*(1-v)
  const height=.246+.869*(1-v)+4.9*flight*flight*v*(1-v)
  seed.position.set(back*Math.sin(yaw),height,back*Math.cos(yaw))
  pool.material.opacity=.19+.12*Math.sin(18*age)
  burst.visible=age>=dropDelay
  const u=MathUtils.clamp((age-dropDelay)/.38,0,1)
  burst.scale.setScalar(dropRadius*(1-(1-u)**3))
  burst.scale.y*=.5
  burst.material.opacity=.86*(1-u)
 }
 return root
}
