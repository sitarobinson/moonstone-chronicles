import {
 Color,DoubleSide,Float32BufferAttribute,MathUtils,Mesh,MeshBasicMaterial,PlaneGeometry,
 ShaderMaterial,Vector3
} from 'three'
import {hero,body,arms,legs,head,ponytail} from '../rigs/hero.js'
import {toto,companionBody,wag,muzzle,paws} from '../rigs/companion.js'
import {carryLift} from '../gameplay/sunstones.js'
import {acting,puppyPose} from './acting.js'
import {original,pigment} from './character.js'
import {createFace} from './face.js'
import {dressHeroes,headScale} from './heroes.js'
import {armGesture} from './gesture.js'
import {wardrobe} from './wardrobe.js'
import {coatDye} from './coat.js'
import {batch} from '../rendering/batch.js'
import {world,sites} from '../gameplay/sites.js'
import {rockAngle,rockRadius,restTime} from '../gameplay/porch.js'
import {ground} from '../../game.js'

const {sin,cos,abs,max}=Math
function turn(node,to,speed){
 const delta=to-node.rotation.y
 node.rotation.y+=Math.atan2(sin(delta),cos(delta))*speed
}
// Carry the sitter with the rocking seat. Both rigs face local -Z, the chair +Z.
const rider=new Vector3()
function ride(node,seat,t,mix,height,forward,facing){
 const {x,y,z,yaw,phase}=seat
 const a=rockAngle(t,phase)
 const d=rockRadius*(a-sin(a))+forward*cos(a)+height*sin(a)
 const h=.007+rockRadius*(1-cos(a))+height*cos(a)-forward*sin(a)
 node.position.lerp(rider.set(x+d*sin(yaw),y+h,z+d*cos(yaw)),mix)
 node.rotation.set(-a*mix,facing,0,'YXZ')
 turn(node,yaw+Math.PI,mix)
}
function footprint(scene,rx,rz){
 const geometry=new PlaneGeometry(2*rx,2*rz,6,6)
 geometry.rotateX(-Math.PI/2)
 const base=geometry.attributes.position.clone()
 const material=new ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{strength:{value:1}},
  vertexShader:`varying vec2 spot;
   void main(){spot=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 spot;uniform float strength;
   void main(){float d=dot(spot,spot);gl_FragColor=vec4(.043,.013,.055,strength*.46*pow(max(0.,1.-d),2.));}`
 })
 const mesh=new Mesh(geometry,material)
 mesh.frustumCulled=false
 scene.add(mesh)
 return (p,h,visible,g)=>{
  const a=geometry.attributes.position
  mesh.visible=visible
  if(!visible)return
  material.uniforms.strength.value=1/(1+2*h)
  for(let i=0;i<a.count;i++){
   const x=p.x+base.getX(i),z=p.z+base.getZ(i)
   a.setXYZ(i,x,g.groundAt(x,z)+.04,z)
  }
  a.needsUpdate=true
 }
}

// The cloth is pinned at the sash. Share the same deformation across the
// braid, pleats and petticoat to keep all three layers together.
function cloth(){
 const skirts=[]
 for(const mesh of body.children){
  if(!mesh.isMesh)continue
  const geo=mesh.geometry,p=geo.attributes.position
  if(geo.boundingSphere.center.y-geo.boundingSphere.radius>.96)continue
  const sway=[],lift=[],lap=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const w=MathUtils.smoothstep(1.07-y,0,.84)
   sway.push((.044+.048*z)*w,-.056*x*w,-.048*x*w)
   lift.push(x*.084*w,w*(.031-.051*z+.012*cos(8*x)),.06*w*(1+z))
   // Gather the hem forward over the raised knees, clear of the seat back.
   const fold=MathUtils.clamp((1.06-y)/.96,0,1)
   lap.push(-.12*x*fold,(.595+.115*z)*fold,(-.54-.45*z)*fold)
  }
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[sway,lift,lap].map(a=>new Float32BufferAttribute(a,3))
  mesh.updateMorphTargets()
  skirts.push(mesh)
 }
 return (sway,lift,sit)=>{
  for(const m of skirts){
   m.morphTargetInfluences[0]=sway
   m.morphTargetInfluences[1]=lift
   m.morphTargetInfluences[2]=sit
  }
 }
}

// A short tapered glint follows the outer edge of the blade during a spin.
function bladeTrail(scene){
 const geo=new PlaneGeometry(1,1,24,1),colors=[],tip=new Vector3()
 for(let j=0;j<=1;j++)for(let k=0;k<=24;k++){
  const u=k/24,r=1-j*.15*(1-u)
  geo.attributes.position.setXYZ(j*25+k,r*sin(1.32*u),.05*(u-j),-r*cos(1.32*u))
  colors.push(1,.7,.19,(1-u)**2*(j?.1:.85))
 }
 geo.setAttribute('color',new Float32BufferAttribute(colors,4))
 const trail=new Mesh(geo,new MeshBasicMaterial({vertexColors:true,transparent:true,side:DoubleSide,depthWrite:false}))
 scene.add(trail)
 return (angle,wand)=>{
  trail.visible=hero.visible&&angle>0&&angle<2*Math.PI
  if(!trail.visible)return
  tip.set(0,.866,0).applyQuaternion(wand.quaternion).add(wand.position).applyQuaternion(body.quaternion).add(body.position)
  trail.position.copy(hero.position)
  trail.position.y+=tip.y
  trail.scale.setScalar(Math.hypot(tip.x,tip.z))
  trail.rotation.y=hero.rotation.y+Math.atan2(-tip.x,-tip.z)
  trail.material.opacity=sin(angle*.5)
 }
}

function buildRig(design){
 const {ringlets,waves,drops,dog,gesture}=dressHeroes(design)
 const gesturePose=armGesture(gesture)
 const joints=[...gesture.gloves,gesture.prop].flatMap(rig=>Object.values(rig))
 const parts=[...dog.parts,...joints.map(joint=>({joint,parent:joint.parent}))]
 for(const {parent,joint} of parts)parent.remove(joint)
 const hair=[ponytail,waves,...ringlets,...drops]
 // Children that are themselves animated stay out of their parent's batch.
 for(const [joint,children] of [[head,hair],[body,[head,...arms]],[companionBody,[wag,muzzle]]]){
  joint.remove(...children)
  batch(joint)
  joint.add(...children)
 }
 for(const joint of [...hair,...legs,...arms,wag,muzzle,...paws])batch(joint)
 for(const {parent,joint} of parts){
  if(!joint.isMesh)batch(joint)
  parent.add(joint)
 }
 const iris=new Color(pigment(design,'eyes'))
 const expression=createFace(head,headScale,pigment(design,'skin'),iris,{male:!!design.gender,customSkin:!!design.skin})
 const skirt=cloth()
 const dyeCoat=coatDye(toto,design)
 dyeCoat(design)
 const change=wardrobe(body,arms,companionBody,dog.collar,design)
 function dispose(){
  // Batched geometry belongs to this rig. The face also owns its shaders.
  const shared=gesture.gloves.map(glove=>glove.hand)
  for(const model of [hero,toto])model.traverse(m=>{
   if(m.geometry&&!shared.includes(m))m.geometry.dispose()
  })
  expression.dispose()
 }
 return {ringlets,waves,drops,dog,gesturePose,iris,gear:gesture.prop,expression,skirt,change,dyeCoat,dispose}
}

export function createCast(scene,design=original){
 scene.add(hero,toto)
 const shade=footprint(scene,.82,.55),pawShade=footprint(scene,.63,.58)
 const trail=bladeTrail(scene)
 let rig=buildRig(design)
 cast.customize=next=>{
  if(['gender','style','skin','hair','cut','glove','pet'].some(key=>next[key]!==design[key])){
   rig.dispose()
   rig=buildRig(next)
  }else{
   rig.iris.setHex(pigment(next,'eyes'))
   rig.dyeCoat(next)
   rig.change.dye(next)
  }
  design=next
 }
 const nose=new Vector3()
 let previousSpin=0,seated=0
 return cast
 function cast(g,dt,first){
  const {ringlets,waves,drops,dog,gesturePose,gear,expression,skirt,change}=rig
  change(g)
  const {t,stride}=g,wake=t===0||!dt
  const pose=acting(g)
  const {walk,run,foot,air,landing,sway,twist,pitch,bob,breath,checkIn,joy,alarm,hurt,swish}=pose
  const rest=g.porchSeat,elapsed=rest?restTime(g):0
  const sit=g.rescue?1-g.rescue.rise:MathUtils.smoothstep(elapsed,.04,.61)
  hero.visible=!first
  hero.scale.setScalar(g.sleeping?.81:1-.1*sit)
  hero.rotation.x=0
  hero.position.copy(g.pos)
  hero.rotation.y-=previousSpin
  turn(hero,g.face,wake||g.crateGrip?.turn?1:1-Math.exp(-18*dt))
  const lag=rest?0:Math.sin(hero.rotation.y-g.face)
  previousSpin=g.spin?.angle??0
  hero.rotation.y+=previousSpin
  // The model origin is at the feet. Counter the rotation below the waist.
  const roll=.021*foot-.014*breath+.026*checkIn-.045*joy-.059*hurt
  body.rotation.set(pitch,twist,roll,'YXZ')
  body.position.set(sway+roll,bob,-pitch)
  for(let i=0;i<2;i++){
   const s=i?1:-1,phase=stride+i*Math.PI
   const swing=walk*max(0,-cos(phase))
   const angle=s*foot*(.54+.12*run)-s*.32*air
   legs[i].rotation.set(angle,-.1*s,s*(.024+.033*landing))
   // Compensate for the heel and toe arc on the planted half of the stride.
   const plant=.86*cos(angle)-.069*sin(angle)+.21*abs(sin(angle))
   legs[i].position.y=plant+(.12+.09*run)*swing
  }
  if(g.gift){
   pose.gift=g.gift
   const reading=g.gift.reading??0
   pose.turn=-.41*(1-reading)
   pose.nod=-.26*g.gift.take-.14*reading
   pose.face.lookY=-.57*g.gift.take
   if(g.gift.reply!==undefined){
    const {reply,nod,mouth}=g.gift
    pose.face.lookY+=.56*Math.sqrt(reply)
    pose.turn+=.24*reply
    pose.nod+=.28*reply-.14*nod
    pose.face.resolve=.41*reply
    pose.face.part=mouth
    pose.face.smile=.17+.22*nod
   }
  }
  if(rest){
   ride(hero,rest.seat,t,sit,.728-.81*hero.scale.y,.215,g.face)
   hero.position.y+=.17*sin(sit*Math.PI)
   for(const leg of legs)leg.rotation.x=1.22*sit
   pose.sit=sit
   pose.face.smile=.65
   const glance=.5+.5*cos(1.25*elapsed)
   const side=Math.sign((rest.seat.z-rest.other.z)*sin(rest.seat.yaw))
   pose.turn=side*(.065+.26*glance)
   pose.nod=-.04-.16*glance
   pose.face.lookX=-side*.32*glance
   pose.face.lookY=-.32*glance
  }
  if(g.rescue){
   const {awake,nudge,blink}=g.rescue
   hero.position.y-=.54*sit
   for(const leg of legs)leg.rotation.x=1.36*sit
   body.position.set(0,.018*breath,0)
   body.rotation.set(-.12*sit*(1-awake),0,.06*nudge)
   pose.sit=sit
   pose.nod=-.29+.17*awake-.14*(1-sit)
   pose.turn=.52*awake
   pose.tilt=.09*nudge-.085*awake
   Object.assign(pose.face,{shut:1-awake+blink,alarm:0,hurt:0,joy:0,resolve:0,curious:0,
    lookX:-.42,lookY:-.63,smile:-.17+.96*awake,width:.055,part:.11+.12*awake})
  }
  if(g.feasting){
   for(const leg of legs)leg.rotation.x=1.24
   pose.face.smile=.82
   pose.face.part=g.mouth
   pose.nod=g.nod
   pose.turn=0
  }
  if(g.crateGrip){
   const {reach,lift}=g.crateGrip
   const crouch=reach*(1-lift/carryLift)
   pose.carry=g.crateGrip
   pose.nod-=.18*reach+.16*crouch
   pose.face.lookY=-.52*reach
   body.position.y-=.22*crouch
   body.position.z=MathUtils.lerp(body.position.z,-.062,reach)
   body.rotation.x=MathUtils.lerp(body.rotation.x,-.036-.045*crouch,reach)
   for(const leg of legs)leg.rotation.x+=.14*crouch
  }
  gesturePose(pose,t)
  // The Frostblade stays at her hip until the cottage wall display is ready.
  gear.belt.visible=gear.sheath.visible=gear.wand.visible=!g.home.moved&&!rest&&!g.rescue
  trail(previousSpin,gear.wand)
  head.rotation.set(pose.nod,pose.turn-.32*lag,pose.tilt,'YXZ')
  head.position.z=g.sleeping?-.12:0
  waves.scale.setScalar(headScale)
  if(g.sleeping){
   // Keep the walkable position beside the bed for waking up.
   const [x,z]=world(4,2.49,-.26)
   hero.position.set(x,ground(x,z)+.89,z)
   hero.rotation.set(Math.PI/2-.34,sites[4][2],0,'YXZ')
   body.rotation.set(0,0,0)
   body.position.set(0,0,0)
   head.rotation.set(-.04,.13,.04,'YXZ')
   // Spread the curls across the pillow and keep the nape still.
   waves.scale.x=headScale*1.14
   waves.scale.z=headScale*.79
   waves.rotation.set(.35,0,0)
   ponytail.rotation.set(.2,-.46,0)
   for(let i=0;i<2;i++){
    ringlets[i].rotation.set(-.54,0,i?.1:-.1)
    drops[i].rotation.set(0,0,0)
   }
  }else{
   // The loose hair follows the shoulders more closely than the high ponytail.
   waves.rotation.set(-.48*pose.nod-.075*walk-.26*swish+.014*sin(2.4*t),
    -.61*pose.turn+.21*lag,-.51*pose.tilt+.075*swish+.021*foot)
   ponytail.rotation.set(-.048+.048*sin(2.6*t)-.104*walk-.77*swish,
    .041*sin(2*t)+.18*lag-.38*pose.turn,.054*sin(2.97*t)+.55*swish-.46*pose.tilt+.19*lag)
   for(let i=0;i<2;i++){
    const s=i?1:-1
    const flick=.022*sin(t*2.8+s)+.034*walk*sin(stride-1+.28*s)
    ringlets[i].rotation.set(-.44*pose.nod+flick-.066*landing,0,
     -.43*pose.tilt+.091*lag+.028*walk*s+flick)
    drops[i].rotation.set(-pose.nod-pitch+.13*foot,0,-pose.tilt+.18*lag+.042*sin(4.5*t+s))
   }
  }
  expression(pose.face)
  skirt(-.74*walk*sin(stride-.86)-.4*lag-.17*breath,air+.64*landing+.76*run+.32*walk,sit)
  shade(g.pos,g.lift??g.jump,!first&&!g.sleeping&&!rest,g)

  const puppy=puppyPose(g,checkIn)
  if(g.feasting||g.watchSpot&&!g.petRunning)puppy.sit=1
  if(g.rescue){
   const {awake,nudge}=g.rescue
   Object.assign(puppy,{sit:0,woof:0,excited:false,pace:0,tracking:0,lift:.3+.64*awake-.41*nudge,sweep:0,pant:.58*awake})
  }
  const hop=MathUtils.clamp((elapsed-.38)/.61,0,1)
  if(rest){
   puppy.sit=MathUtils.smoothstep(elapsed,.87,1.15)
   puppy.pace=1-MathUtils.smoothstep(elapsed,.28,.51)
   puppy.excited=false
  }
  // Ease out of a sit as Toto starts following. A studio seek samples
  // the pose directly so playing backward never carries over a stance.
  seated=wake||g.petResting?puppy.sit:MathUtils.damp(seated,puppy.sit,16,dt)
  puppy.sit=seated
  const {pace,excited,woof,pant,tracking,sniff,inhale,lift,sweep}=puppy
  dog?.animate(puppy)
  toto.position.copy(g.pet)
  toto.rotation.x=0
  turn(toto,g.petYaw,wake?1:1-Math.exp(-14*dt))
  const bounce=excited?.38*abs(sin(t*9)):.075*pace*(1-.63*tracking)*abs(sin(puppy.stride))
  toto.position.y+=bounce
  if(rest){
   // Trot to the open side of the other chair, spring up and tuck the paws.
   const {x,y,z,yaw}=rest.other
   const approach=MathUtils.smoothstep(elapsed,0,.38)
   const launch=rider.set(x+1.58*sin(yaw),y,z+1.58*cos(yaw))
   const bearing=Math.atan2(g.pet.x-launch.x,g.pet.z-launch.z)
   const heading=bearing+Math.atan2(sin(yaw-bearing),cos(yaw-bearing))*approach
   toto.position.lerp(launch,approach)
   ride(toto,rest.other,t,hop,.712,.08,heading)
   toto.position.y+=2.84*hop*(1-hop)
   toto.rotation.x+=.32*sin(2*Math.PI*hop)
  }
  // A play bow drops his chest while his back paws stay planted. Moving
  // the head forward keeps the little nose ahead of the front paws.
  companionBody.position.set(.07*sweep,.009*sin(t*4)+.03*woof-.045*tracking+.019*lift-.036*seated,-.074*tracking-.04*seated)
  companionBody.rotation.set(-.17*tracking+.059*lift+.128*seated,.37*sweep,.024*sin(5*t)+.042*checkIn+.13*sweep)
  const dx=sin(toto.rotation.y),dz=cos(toto.rotation.y)
  paws.forEach((p,i)=>{
   const phase=puppy.stride+(i===1||i===2?Math.PI:0)
   const hind=i%2,side=i<2?-1:1
   p.position.x=side*(.17+(hind?.128:-.056)*seated)
   p.position.z=(hind?.31-.349*seated:-.16-.083*tracking-.134*seated)+.115*pace*cos(phase)
   p.rotation.set(hind?1.24*seated:0,hind?-.32*side*seated:0,0,'YXZ')
   const {x,z}=p.position
   const slope=rest||g.lift?0:g.groundAt(g.pet.x+x*dz+z*dx,g.pet.z+z*dz-x*dx)-g.pet.y
   p.position.y=.15-(hind?.036:0)*seated+MathUtils.clamp(slope,-.075,.075)+.108*pace*max(0,sin(phase))
  })
  wag.position.set(-.218*seated,.437-.17*seated,.394-.091*seated)
  wag.rotation.z=design.pet?.38+.35*seated+.28*sin(2.6*t):
   .99*seated+(.51+.32*checkIn+.27*Number(excited)+.14*sniff)*(1-.58*seated)*sin(12*t+.77*sin(3*t))
  const tip=(.057*cos(t*2.1)+.23*checkIn+.129*woof+.022*pant)*(1-tracking)
  muzzle.position.set(0,.677-.047*tracking-.013*inhale+.107*lift,-.23-.181*tracking-.021*inhale+.114*lift)
  muzzle.rotation.set(tip-.33*tracking-.034*inhale+.289*lift+.07*sniff,-.38*checkIn+sweep,
   (.105*sin(t*2)-.24*checkIn)*(1-pace)+pace*.036*sin(puppy.stride)+.31*sweep,'YXZ')
  if(g.petResting){
   const breath=.009*sin(t*2.7)
   companionBody.position.set(0,-.091+breath,0)
   companionBody.rotation.set(0,0,0)
   muzzle.position.set(0,.492+breath,-.31)
   muzzle.rotation.set(-.23,0,.109)
   wag.rotation.z=.94
   for(const [i,paw] of paws.entries()){
    paw.position.z=i%2?.226:-.366
    paw.position.y=.077
   }
  }
  if(tracking){
   // The nose is almost a metre ahead of his paws. Sample the slope there
   // so he can trace the ground, then lift toward the chosen blossom.
   muzzle.localToWorld(nose.set(0,-.06,-.445))
   const trail=ground(nose.x,nose.z)+.176-.024*inhale
   const bloom=g.pet.y+g.sniffHeight-.031*inhale+.021*cos(t*6)
   const goal=max(trail,MathUtils.lerp(trail,bloom,sniff*(.68+.29*sin(t*5.4))))
   // The chest and neck have already dipped. Limit the extra reach on
   // downhill trails so he can't tuck his head into his front paws.
   muzzle.position.y+=tracking*MathUtils.clamp(goal-nose.y,-.064,.128)
  }
  pawShade(g.pet,g.lift??bounce,toto.visible&&!rest,g)
 }
}
