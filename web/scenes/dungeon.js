import {Color,ExtrudeGeometry,Group,MeshBasicMaterial,Shape,ShapeGeometry} from 'three'
import {box,cyl,group,limb,mesh,orb} from '../../world.js'
import {altar} from '../gameplay/reaches.js'
import {door,innerGate,layout} from '../gameplay/temples.js'

const {PI,sin,cos}=Math
const brass=0xe7a756,ink=0x261d36
const sides=[-1,1]
// Wall stone, floor, carved limestone, fabric, stained glass and lantern light.
const finishes=[
 [0x874341,0xb9795c,0xf2bb83,0xa42243,0xff7851,0xffdf8a],
 [0x392d62,0x565080,0x988bc6,0x3d1e63,0x8056d7,0x78ffe1],
 [0x245759,0x458276,0x92c692,0x145761,0x40cc9d,0xffce69],
 [0x395688,0x7294b7,0xc3e5f5,0x334397,0x63baff,0xc8fdff]
].map(([rock,floor,stone,cloth,color,lamp])=>({rock,floor,stone,cloth,
 glass:new MeshBasicMaterial({color}),lit:new MeshBasicMaterial({color:lamp})}))

function carve(shape,depth,bevel=.026){
 return new ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:12})
}
const flag=new Shape()
for(let k=0;k<8;k++){
 const a=(.5+Math.floor(k/2))*PI/2+(k%2?1:-1)*.084
 const x=1.039*cos(a),y=1.039*sin(a)
 if(k)flag.lineTo(x,y)
 else flag.moveTo(x,y)
}
const tile=carve(flag,.084)
function floor(p,i,room){
 const {floor,rock,stone}=finishes[i]
 box(p,rock,0,-.18,0,20,.27,20)
 const shades=Array.from({length:8},(_,k)=>new Color(floor).multiplyScalar(.83+k*.044))
 for(let x=-6;x<6;x++)for(let z=-6;z<6;z++){
  const n=(x*43+z*31+x*z*7+2352)%8
  const slab=mesh(p,tile,shades[n],(x+.5)*5/3,-.11,(z+.5)*5/3)
  slab.rotation.x=-PI/2
  if(x>-6&&z>-6)box(p,stone,x*5/3,-.017,z*5/3,.154,.031,.154).rotation.y=PI/4
 }
 // A continuous stone border follows each wall. Leave the centre legible
 // underneath the attack telegraphs, including when the floor is seen from above.
 for(let j=0;j<4;j++){
  const rail=group(p)
  rail.rotation.y=j*PI/2
  for(const x of [7.72,8.12])box(rail,brass,x,.009,0,.042,.016,16.26)
  box(rail,rock,7.92,.007,0,.33,.017,15.42)
  for(let k=-11;k<=11;k++){
   box(rail,k%2?stone:brass,7.92,.016,k*.657,.181,.012,.181).rotation.y=PI/4
  }
 }
 const count=i===3?6:i===2?5:8
 for(let j=0;j<count;j++){
  const ray=group(p)
  ray.rotation.y=2*PI*j/count
  const r=(room===2?1.36:.98)*(i===0&&j%2?.67:1)
  for(const s of sides){
   const panel=new Shape()
   panel.moveTo(0,.24);panel.lineTo(s*.48,.99);panel.lineTo(0,2.68*r);panel.closePath()
   const inlay=mesh(ray,new ShapeGeometry(panel),s<0?rock:stone,0,.012,0)
   inlay.rotation.x=-PI/2
  }
  orb(ray,brass,0,.012,-2.68*r-.24,.114,.017,.22,true)
 }
 cyl(p,brass,0,.016,0,.405,.405,.018,8)
 cyl(p,rock,0,.028,0,.279,.279,.01,8)
}

// Separate risers, projecting noses and sloped stone stringers. Place the
// first rise beyond the transition line so it never cuts into the party.
const steps=7,rise=.152,run=.384
export function stairs(p,i,z){
 const {rock,stone,lit}=finishes[i]
 for(let k=0;k<steps;k++){
  const h=(k+1)*rise,b=z-(k+.5)*run
  box(p,rock,0,h/2,b,3.32,h,run+.01)
  box(p,stone,0,h-.034,b+.019,3.21,.072,run+.036)
  box(p,brass,0,h-.089,b+run/2+.009,2.77,.023,.02)
  for(const s of sides)box(p,brass,1.17*s,h+.005,b,.082,.01,run-.02)
 }
 const end=z-steps*run
 for(const s of sides){
  const x=s*1.527
  box(p,rock,s*1.837,2.85,(end+z)/2,.48,6,steps*run+.1)
  for(const [c,w,y] of [[stone,.265,0],[brass,.276,.117]]){
   box(p,c,x,.24+steps*rise/2+y,(end+z)/2,w,.156,Math.hypot(run,rise)*steps+.16).rotation.x=Math.atan(rise/run)
  }
  for(const k of [0,steps-1]){
   const h=k*rise,b=z-(k+.48)*run
   box(p,stone,x,h+.331,b,.333,.662,.362)
   box(p,brass,x,h+.656,b,.37,.081,.398)
   orb(p,lit,x,h+.795,b,.109,.197,.109,true)
  }
 }
 return {z:end,y:steps*rise}
}

function arch(p,c,x,y,z,r,w,depth){
 const shape=new Shape()
 shape.absarc(0,0,r+w,0,PI,false)
 shape.absarc(0,0,r,PI,0,true)
 shape.closePath()
 mesh(p,carve(shape,depth,.012),c,x,y,z)
}
function lamp(p,f,x,y,z){
 const {lit,rock}=f
 cyl(p,brass,x,y+.61,z,.025,.025,.74)
 cyl(p,rock,x,y+.344,z,.064,.302,.191)
 cyl(p,lit,x,y,z,.231,.19,.529)
 for(const s of sides){
  cyl(p,brass,x,y+.249*s,z,.285,.285,.064)
  box(p,brass,x+.136*s,y,z+.151,.028,.495,.039)
 }
 orb(p,brass,x,y-.334,z,.124,.185,.124,true)
}
function column(p,i,x){
 const f=finishes[i],z=-9.86
 cyl(p,f.stone,x,3.44,z,.333,.452,5.93,12)
 for(const y of [.166,.558,5.998,6.38]){
  cyl(p,f.rock,x,y,z,.632,.693,.348,8)
  cyl(p,brass,x,y+.172,z,.662,.657,.064,8)
 }
 cyl(p,brass,x,1.15,z,.47,.47,.093,12)
 if(i===1){
  limb(p,brass,[x,5.92,z],[x,5.45,z+.84],.054)
  limb(p,brass,[x,5.45,z+.84],[x,4.48,z+.84],.024)
  lamp(p,f,x,3.52,z+.84)
 }else if(i===2){
  for(let j=0;j<16;j++){
   const a=j*.633,y=5.93-j*.332
   const leaf=orb(p,j%2?0x52b962:0x197659,x+.45*sin(a),y,z+.443*cos(a),.263,.438,.133)
   leaf.rotation.set(.46,a,.58,'YXZ')
  }
  for(let j=0;j<5;j++){
   const a=j*PI*.4
   orb(p,0xff5894,x+.212*sin(a),1.24+.212*cos(a),z+.507,.141,.26,.114).rotation.z=-a
  }
  orb(p,f.lit,x,1.24,z+.604,.118)
 }else if(i===3){
  for(let j=-2;j<=2;j++){
   const h=1.24-.21*Math.abs(j)
   orb(p,j%2?f.glass:f.stone,x+j*.25,.527+h*.32,z+.498-.051*Math.abs(j),.246,h,.226,true).rotation.z=-j*.259
  }
 }else{
  cyl(p,brass,x,2.14,z+.517,.337,.124,.32)
  for(const s of [-1,0,1])orb(p,s?f.glass:f.lit,x+s*.122,2.48,z+.505,.128,s?.269:.489,.147,true).rotation.z=-s*.38
 }
}

function windowBay(p,f,x,banner){
 const z=-10.085
 arch(p,f.stone,x,4.67,z,1.22,.185,.173)
 arch(p,brass,x,4.67,z+.162,1.185,.047,.087)
 for(const s of sides)box(p,f.stone,x+s*1.304,2.7,z+.075,.179,3.98,.18)
 box(p,f.rock,x,2.613,z,2.393,4.14,.11)
 box(p,f.stone,x,.835,z+.12,2.97,.188,.435)
 if(banner){
  const shape=new Shape()
  shape.moveTo(-.86,0);shape.lineTo(.86,0);shape.lineTo(.86,-3.36)
  shape.lineTo(0,-4.08);shape.lineTo(-.86,-3.36);shape.closePath()
  mesh(p,carve(shape,.038),f.cloth,x,5.424,z+.21)
  for(const s of sides){
   box(p,brass,x+s*.73,3.754,z+.28,.047,3.34,.046)
   limb(p,brass,[x+s*.73,2.104,z+.29],[x,1.513,z+.29],.025)
  }
  limb(p,brass,[x-1.09,5.427,z+.271],[x+1.09,5.427,z+.271],.063)
  orb(p,brass,x,3.694,z+.307,.553,1.08,.076,true)
  orb(p,f.lit,x,3.694,z+.378,.283,.721,.078,true)
 }else{
  for(let k=-1;k<=1;k++){
   const h=k?3.76:4.18,a=x+k*.662
   box(p,k?f.glass:f.lit,a,1.27+h/2,z+.094,.564,h,.061)
   for(const s of sides){
    const y=s<0?1.27:1.27+h
    orb(p,k?f.glass:f.lit,a,y,z+.091,.281,.32,.054,true)
   }
   for(let j=0;j<3;j++)box(p,brass,a,1.962+j*1.11,z+.161,.591,.066,.066)
  }
  orb(p,f.rock,x,3.114,z+.242,.694,1.28,.082,true)
  orb(p,brass,x,3.114,z+.318,.584,1.049,.088,true)
  orb(p,f.glass,x,3.114,z+.407,.383,.782,.071,true)
  orb(p,f.lit,x,3.114,z+.471,.198,.497,.071,true)
 }
}

function passage(p,i,north){
 const f=finishes[i],z=north?innerGate.z:-door.z-.43
 const h=3.65
 for(const s of sides){
  // Returns and stepped capitals frame a real opening through the masonry.
  box(p,f.rock,2.112*s,3.19,(z-10.66)/2,.934,6.38,z+10.66)
  for(let j=0;j<6;j++)box(p,j%2?f.stone:f.floor,1.969*s,(j+.5)*h/6,z,.651,h/6-.016,.564)
  for(const y of [.174,h])box(p,brass,2.017*s,y,z,.869,.162,.772)
  box(p,brass,1.727*s,h/2,z+.302,.071,h,.065)
  lamp(p,f,2.042*s,2.47,z+.526)
 }
 // Spandrel above the vault, inset under the carved sandstone and brass.
 const top=new Shape()
 top.absarc(0,0,1.73,PI,0,true)
 top.lineTo(1.73,2.97);top.lineTo(-1.73,2.97);top.closePath()
 mesh(p,carve(top,.41),f.rock,0,h,z-.452)
 arch(p,f.stone,0,h,z-.205,1.69,.632,.525)
 for(const r of [1.687,2.228])arch(p,brass,0,h,z+.327,r,.079,.072)
 for(let j=1;j<12;j++){
  const a=j*PI/12
  box(p,j===6?brass:f.rock,1.974*cos(a),h+1.974*sin(a),z+.34,j===6?.809:.502,j===6?.364:.034,.059).rotation.z=a
 }
 orb(p,f.lit,0,h+1.98,z+.43,.125,.285,.092,true)
 const threshold=north?stairs(p,i,z):{z:z-1.89,y:.02}
 if(!north){
  for(const s of sides)box(p,f.stone,s*1.455,.016,z+.74,.115,.032,2.95)
  for(let j=0;j<4;j++)box(p,f.floor,0,0,z-.244-j*.483,3.26,.04,.468)
 }
 // Only the arch facing the camera has a live view of the next room.
 // Continue the passage behind the other thresholds into a lit arcade.
 const hall=group(p,0,threshold.y,threshold.z)
 for(let k=0;k<5;k++)box(hall,k%2?f.rock:f.floor,0,-.092,-.44-k*.88,3.36,.178,.87)
 for(const s of sides){
  box(hall,f.rock,1.79*s,2.58,-2.18,.32,5.36,4.48)
  for(const d of [1.53,3.72])box(hall,f.floor,s*1.533,1.51,-d,.24,3.02,.25)
  lamp(hall,f,s*1.32,2.48,-1.45)
 }
 for(const d of [1.53,3.72])arch(hall,f.floor,0,3.01,-d,1.43,.205,.219)
 return threshold
}
export function grille(parent,i,z){
 const p=group(parent,0,0,z+.084),f=finishes[i]
 for(let j=-3;j<=3;j++){
  const x=.455*j,h=3.71+Math.sqrt(1.74**2-x*x)
  cyl(p,ink,x,h/2,0,.062,.076,h)
  for(const y of [1.14,3.34])orb(p,brass,x,y,.063,.105,.193,.086,true)
 }
 for(const y of [.29,1.14,3.34])box(p,brass,0,y,0,3.35,.077,.111)
 box(p,f.rock,0,2.228,.109,.81,.81,.115).rotation.z=PI/4
 box(p,brass,0,2.228,.181,.69,.69,.048).rotation.z=PI/4
 orb(p,f.lit,0,2.228,.253,.276,.402,.09,true)
 return p
}

export function chamber(p,i,room){
 const build=buildChamber(p,i,room)
 let step=build.next()
 while(!step.done)step=build.next()
 return step.value
}

export function* buildChamber(p,i,room){
 const f=finishes[i],walls=[]
 floor(p,i,room)
 yield
 // The stolen Moonstone leaves an empty lantern pedestal in the crypt.
 if(i===1&&room===2){
  const base=group(p,0,0,altar.z)
  cyl(base,f.rock,0,.12,0,1,1.11,.24,12)
  cyl(base,brass,0,.26,0,.83,1,.08,12)
  cyl(base,f.stone,0,.53,0,.75,.75,.53,12)
  for(let j=0;j<12;j++){
   const inset=group(base)
   inset.rotation.y=(j+.5)*PI/6
   orb(inset,brass,0,.53,.73,.14,.24,.064,true)
   orb(inset,f.lit,0,.53,.78,.083,.16,.041,true)
  }
  cyl(base,brass,0,.82,0,.99,.78,.12,12)
  cyl(base,f.rock,0,.92,0,1,.99,.095,12)
  cyl(base,f.lit,0,.974,0,.72,.72,.021,32)
 }
 for(let j=0;j<4;j++){
  const wall=new Group(),opening=layout[room][j]!==null
  wall.rotation.y=j*PI/2
  walls.push(wall)
  // The preview hides only the wall facing its camera. Keep all four in play.
  for(const s of sides){
   const cut=opening?1.65:0,w=10.66-cut,x=s*(cut+w/2)
   box(wall,f.rock,x,3.332,-10.561,w,6.754,.754)
   for(const y of [.32,6.413]){
    box(wall,f.floor,x,y,-10.304,w,.613,.977)
    box(wall,brass,x,y+.29,-10.193,w,.062,1.08)
   }
   for(const k of [3.16,6.406,9.66])column(wall,i,k*s)
   for(const k of [4.78,8.03])windowBay(wall,f,k*s,(k<6)===(room===1))
  }
  box(wall,f.stone,0,6.941,-10.264,21.54,.334,1.432)
  box(wall,brass,0,7.164,-10.264,21.57,.116,1.552)
  if(opening)wall.userData.threshold=passage(wall,i,j!==2)
  else{
   windowBay(wall,f,0,false)
   for(const s of sides){
    box(wall,f.floor,s*2.13,3.26,-10.04,.983,5.48,.392)
    lamp(wall,f,s*2.13,3.8,-9.53)
   }
  }
  yield
 }
 return walls
}
