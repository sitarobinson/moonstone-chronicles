import {MathUtils,MeshBasicMaterial,SphereGeometry} from 'three'
import {group,mesh} from '../world.js'
import {smile,storyEyes} from './splashers.js'
import {mushroomModel} from './wilderness.js'
import {shellRadius} from './reaches.js'

const {sin,cos,PI}=Math
const smooth=MathUtils.smoothstep
const globe=new SphereGeometry(1,28,18)
const light=new MeshBasicMaterial({color:0xfffee1})
function oval(p,color,x,y,z,w,h,d){
 const m=mesh(p,globe,color,x,y,z)
 m.scale.set(w,h,d)
 return m
}

export function bramblecap(parent,bake,moon){
 const root=group(parent),pivot=group(root),body=group(pivot),skin=group(body)
 const feet=[],paws=[],eyes=[]
 const cap=group(pivot),crown=group(cap,-.19,-.98,.06)
 crown.scale.set(2.46,2.26,2.38)
 mushroomModel(crown,0x9566dc,moon,true)
 oval(skin,0x564467,0,.03,-.17,.62,.51,.51)
 oval(skin,0x666399,0,-.424,.101,.412,.394,.401)
 oval(skin,0xa9e2df,0,-.438,.35,.33,.288,.225)
 oval(skin,0x9695cb,0,.127,.22,.766,.474,.609)
 for(const s of [-1,1]){
  // Layered flanks flare out to frame the cheeks when the shell opens.
  for(let j=0;j<3;j++){
   const flap=group(skin,s*(.671-.103*j),.207-j*.251,-.09)
   flap.rotation.z=s*(.52-.37*j)
   oval(flap,[0x916977,0x76596b,0x5d4a67][j],0,0,0,.172,.302,.385)
  }
  const eye=group(body,s*.374,.103,.752)
  eye.rotation.y=s*.39
  eye.rotation.z=-s*.16
  oval(eye,0x392d47,0,0,0,.167,.196,.066)
  oval(eye,0x928755,0,-.006,.022,.139,.167,.058)
  oval(eye,0xe1d889,0,-.061,.047,.117,.102,.038)
  oval(eye,light,-s*.047,.068,.084,.049,.067,.019)
  oval(eye,light,s*.063,-.075,.086,.019,.018,.008)
  bake(eye)
  eyes.push(eye)
  const paw=group(body,s*.328,-.275,.446)
  oval(paw,0x716b9d,0,0,0,.156,.166,.18)
  oval(paw,0x615781,.01*s,-.067,.067,.129,.101,.119)
  bake(paw)
  paws.push(paw)
  const foot=group(body,s*.218,-.784,.15)
  oval(foot,0x433954,0,0,0,.166,.124,.217)
  for(const k of [-1,1])oval(foot,0xafa5c5,k*.072,-.026,.182,.046,.042,.078)
  bake(foot)
  feet.push(foot)
 }
 smile(skin,-.003,.826,.15)
 bake(cap)
 bake(skin)
 const expression=storyEyes(eyes)
 root.userData.pose=(f,g)=>{
  expression(f.mood)
  const roll=f.roll,age=roll?g.t-roll.at:0,phase=roll?.phase
  const rise=phase==='open'?smooth(age,0,.42):phase==='rest'?1-smooth(age,.42,.85):roll?1:0
  const pop=phase==='open'?sin(PI*smooth(age,0,.55)):0
  const swing=sin(f.stride)*f.pace*rise
  const dip=phase==='windup'?sin(PI*smooth(age,0,.72)):0
  const land=phase==='rest'?sin(PI*smooth(age,0,.32)):0
  const squash=.19*dip+.17*land
  const angle=roll?.angle??0,t=angle/(2*PI),air=4*t*(1-t)
  const bounce=.046*swing*swing+.008*sin(g.t*3)
  root.rotation.y=f.yaw
  // Keep the feet planted through the crouch, then rotate about the belly.
  pivot.scale.set(1+.4*squash,1-squash,1+.4*squash)
  pivot.position.y=(shellRadius+.19*pop+bounce)*pivot.scale.y+1.04*air
  pivot.rotation.x=angle-.18*dip+.13*land
  body.scale.setScalar(.55+.45*rise)
  body.position.y=-.4*(1-rise)
  cap.position.y=(f.mood==='angry'?.124:0)-1.04*(1-rise)+.052*pop+.019*swing*swing
  cap.rotation.z=.036*swing
  for(let j=0;j<2;j++){
   const side=j?1:-1,step=side*swing
   feet[j].position.y=-.784+Math.max(0,step)*.113-bounce
   feet[j].position.z=.15+.144*step-.23*air
   feet[j].position.x=side*(.218+.09*air)
   paws[j].position.x=side*(.328+.166*air)
   paws[j].position.z=.446-.072*step-.19*air
   paws[j].position.y=-.26+.065*step+.105*pop+.16*air
   eyes[j].scale.y=1-.55*dip-.94*Math.max(0,cos(g.t*2+f.index))**90*(1-dip)
  }
 }
 return root
}
