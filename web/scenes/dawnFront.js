import {
 AdditiveBlending,CircleGeometry,Color,CylinderGeometry,ExtrudeGeometry,Float32BufferAttribute,
 MeshBasicMaterial,Shape,ShapeGeometry,SphereGeometry,TorusGeometry
} from 'three'
import {box,cyl,group,limb,mesh,orb} from '../../world.js'
import {batch} from '../rendering/batch.js'
import {facadeWindows,sun} from './dawnHall.js'
import {lamp} from './materials.js'
import {flower} from './wilderness.js'

const {PI,sin,cos}=Math
const sides=[-1,1]
const gold=0xf1b450,brass=0xa95829,ivory=0xffdfab,blue=0x2b4a6b,ink=0x392337
const mortar=0xa8694d,clay=0xb9482f
const ashlar=[0xe9b07a,0xf0bd88,0xe2a470,0xf3c795,0xdb9a69,0xecb682]
const tiles=[0xc05233,0xad4230,0xca6039]
const glow=lamp(0xffc866),bright=lamp(0xffe59a)
const rays=[0xffb84a,0xe8553f,0xff8a3d,0xc33a5c].map(lamp)

// Staggered courses with uneven tints. Leave out the stones that the
// window surrounds would cover.
function stonework(p){
 for(const s of sides){
  box(p,mortar,4.3*s,2,-.86,5.4,8,1.82)
  for(let j=0;j<10;j++){
   const y=.78+j*.46
   for(let k=0;k<=6;k++){
    const left=Math.max(0,k-j%2*.5),right=Math.min(6,k+1-j%2*.5)
    if(right<=left)continue
    const a=1.72+left*.87,b=1.72+right*.87
    if(a>3.5&&b<5.1&&y>1.25&&y<4.1)continue
    const n=(j*5+k*(j+3)+s+7)%6
    box(p,ashlar[n],s*(a+b)/2,y,.05,b-a-.035,.425,.15+.012*n)
   }
  }
  // Close the flanks between the front and the rear chamber.
  box(p,mortar,4.55*s,2,-3.28,4.88,8,3.2)
  for(let j=0;j<10;j++)for(let k=0;k<7;k++){
   const z=-.72-k*1.5-j%2*.42
   box(p,ashlar[(j*3+k*5+s+1)%6],6.98*s,.78+j*.46,z,.1,.425,1.46)
  }
  for(const [y,h,w,c] of [[-.55,1.9,.2,ink],[.42,.11,.27,gold],[.51,.09,.21,ivory]]){
   box(p,c,4.35*s,y,-5.2,5.32+w,h,10.6+w)
  }
 }
}

function column(p,x){
 const z=.08
 box(p,ink,x,-.1,z,.98,1,.96)
 box(p,gold,x,.43,z,1.02,.08,1)
 for(const [y,r,h,c] of [[.54,.47,.14,ivory],[.66,.43,.1,brass],[.76,.45,.1,ivory],
  [4.42,.38,.1,gold],[4.53,.42,.12,blue],[4.64,.46,.1,gold]])cyl(p,c,x,y,z,r,r+.02,h,16)
 cyl(p,0xf5cf9f,x,2.6,z,.325,.385,3.6,16)
 // Raised flutes catch the low sun and throw narrow shadows.
 for(let k=-3;k<=3;k++){
  const a=k*PI/7
  limb(p,ivory,[x+.38*sin(a),.84,z+.38*cos(a)],[x+.322*sin(a),4.36,z+.322*cos(a)],.045,.038,6)
 }
 for(const s of sides)orb(p,ivory,x+.33*s,4.75,z+.34,.13,.13,.09)
 orb(p,bright,x,4.77,z+.4,.09,.13,.07,true)
 box(p,gold,x,4.93,z,1.02,.13,.98)
}

function entablature(p){
 for(const s of sides){
  for(const [y,h,out,c] of [[5.09,.2,.12,ivory],[5.22,.07,.2,gold],[5.52,.54,.08,blue],[5.82,.08,.2,gold]]){
   box(p,c,4.4*s,y,-5.2,5.2+out*2,h,10.6+out*2)
  }
  for(let k=0;k<5;k++){
   const x=s*(2.55+k*1.01),z=.21
   cyl(p,gold,x,5.52,z,.19,.19,.05,20).rotation.x=PI/2
   cyl(p,bright,x,5.52,z+.03,.09,.09,.05,16).rotation.x=PI/2
   for(let j=0;j<8;j++){
    const a=j*PI/4
    orb(p,ivory,x+.14*sin(a),5.52+.14*cos(a),z+.03,.022,.045,.02,true).rotation.z=-a
   }
   if(k<4)for(const d of [-.06,.06])box(p,ivory,x+s*.505+d,5.52,z-.01,.055,.46,.05)
  }
 }
 // Dentils sit under a projecting cornice on every visible side.
 for(let k=-17;k<=17;k++)box(p,ivory,k*.42,5.96,.3,.2,.19,.24)
 for(const s of sides)for(let k=0;k<25;k++)box(p,ivory,7.27*s,5.96,-k*.42,.24,.19,.2)
 box(p,brass,0,5.98,-5.2,14.5,.22,10.9)
 box(p,ivory,0,6.15,-5.2,15.1,.17,11.6)
 box(p,gold,0,6.27,-5.2,15.3,.08,11.8)
}

// The doorway remains square below a rising sun and its carved archway.
function portal(p){
 box(p,ink,0,5,-.75,4.2,2,1.85)
 for(const s of sides){
  box(p,mortar,s*1.79,2,-.68,.42,4,1.68)
  box(p,gold,s*1.62,2,.21,.07,4,.1)
 }
 const arch=group(p,0,4.3,.2)
 const colors=9
 for(let k=0;k<colors;k++){
  const a=k*PI/colors+.025,b=(k+1)*PI/colors-.025
  const pane=new Shape()
  pane.absarc(0,0,1.45,a,b,false)
  pane.absarc(0,0,.64,b,a,true)
  pane.closePath()
  mesh(arch,new ShapeGeometry(pane,8),rays[[0,1,2,3][Math.abs(k-4)%4]],0,0,.03)
 }
 mesh(arch,new CircleGeometry(.56,32,0,PI),bright,0,0,.05)
 for(const [r,w] of [[.6,.045],[1.48,.055],[1.98,.05]]){
  mesh(arch,new TorusGeometry(r,w,8,40,PI),gold,0,0,r>1.9?.24:.07)
 }
 for(let k=0;k<13;k++){
  const stone=new Shape(),a=k*PI/13+.008,b=(k+1)*PI/13-.008
  stone.absarc(0,0,1.93,a,b,false)
  stone.absarc(0,0,1.52,b,a,true)
  stone.closePath()
  const block=mesh(arch,new ExtrudeGeometry(stone,{depth:.2,bevelSize:.012,bevelThickness:.012,bevelSegments:1,curveSegments:4}),
   k===6?gold:k%2?ivory:ashlar[0],0,0,.02)
  if(k===6)block.scale.set(1.05,1.05,1.3)
 }
 box(p,ivory,0,4.13,.24,4.1,.26,.42)
 box(p,gold,0,4.28,.26,4.24,.07,.5)
 box(p,gold,0,4,.25,4.14,.05,.44)
}

function pediment(p){
 const w=2.75,h=1.65,y=6.31
 const face=new Shape()
 face.moveTo(-w,0);face.lineTo(w,0);face.lineTo(0,h);face.closePath()
 mesh(p,new ExtrudeGeometry(face,{depth:3.4,bevelEnabled:false}),blue,0,y,-3.1)
 const length=Math.hypot(w,h)+.3,slope=Math.atan2(h,w)
 for(const s of sides){
  for(const [d,depth,t,c] of [[.05,3.75,.17,ivory],[.17,3.9,.08,gold]]){
   const rail=box(p,c,s*(w/2+d*sin(slope)),y+h/2+d*cos(slope),-1.3,length,t,depth)
   rail.rotation.z=-s*slope
  }
  orb(p,gold,s*1.55,y+.29,.33,.32,.12,.05,true)
 }
 sun(p,0,y+.63,.36,.49)
 cyl(p,gold,0,y+h+.27,.35,.1,.2,.28)
 orb(p,bright,0,y+h+.68,.35,.19,.37,.19,true)
}

function hip(p,c,y,h,a,b,top){
 // Split the vertices so each slope keeps a crisp, flat normal.
 const geometry=new CylinderGeometry(top,1,h,4,1).rotateY(PI/4).toNonIndexed()
 geometry.computeVertexNormals()
 mesh(p,geometry,c,0,y+h/2,-5.2).scale.set(a/Math.SQRT2,1,b/Math.SQRT2)
}
function roof(p){
 const y=6.3,h=1.05,top=.62,a=14.8,b=11.3
 hip(p,clay,y,h,a,b,top)
 // Rolls of terracotta converge towards the drum.
 for(const s of sides){
  for(let k=-17;k<=17;k++){
   const x=k/17*a/2
   limb(p,tiles[(k+18)%3],[x,y+.03,s*b/2-5.2],[x*top,y+h+.03,s*b/2*top-5.2],.12,.085,5)
  }
  for(let k=-13;k<=13;k++){
   const z=k/13*b/2
   limb(p,tiles[(k+15)%3],[s*a/2,y+.03,z-5.2],[s*a/2*top,y+h+.03,z*top-5.2],.12,.085,5)
  }
  // Lanterns crown the front corners of the cornice.
  const x=s*7.05
  box(p,ivory,x,6.52,.08,.62,.45,.62)
  box(p,gold,x,6.78,.08,.74,.09,.74)
  orb(p,bright,x,7.15,.08,.2,.35,.2,true)
 }
}

function dome(p){
 const tower=group(p,0,7.1,-5.2)
 cyl(tower,ivory,0,.12,0,4.25,4.4,.5,32)
 cyl(tower,gold,0,.4,0,4.3,4.3,.09,32)
 cyl(tower,ashlar[1],0,1.25,0,3.85,3.9,1.7,32)
 const pane=new Shape()
 pane.moveTo(-.3,0);pane.lineTo(.3,0);pane.lineTo(.3,.75)
 pane.absarc(0,.75,.3,0,PI,false);pane.closePath()
 const shape=new ShapeGeometry(pane,8)
 for(let k=0;k<12;k++){
  const bay=group(tower)
  bay.rotation.y=k*PI/6
  mesh(bay,shape,ink,0,.62,3.91).scale.set(1.4,1.2,1)
  mesh(bay,shape,glow,0,.72,3.94)
  box(bay,gold,0,1.22,3.96,.045,1,.03)
  box(bay,gold,0,1.3,3.96,.6,.045,.03)
  const pier=group(tower)
  pier.rotation.y=(k+.5)*PI/6
  cyl(pier,ivory,0,1.22,3.94,.15,.17,1.55,10)
  cyl(pier,gold,0,1.96,3.94,.23,.18,.13,10)
 }
 cyl(tower,ivory,0,2.16,0,4.24,4.08,.22,32)
 cyl(tower,gold,0,2.32,0,4.3,4.3,.1,32)
 const cap=mesh(tower,new SphereGeometry(4,40,14,0,2*PI,0,PI/2),clay,0,2.34,0)
 cap.scale.y=.86
 for(let k=0;k<12;k++){
  const rib=mesh(tower,new TorusGeometry(4.02,.075,6,16,PI/2),gold,0,2.34,0)
  rib.scale.y=.86
  rib.rotation.y=(k+.5)*PI/6
 }
 // An open lantern lifts the gold sun clear of the dome.
 cyl(tower,gold,0,5.78,0,.72,.9,.16,16)
 cyl(tower,glow,0,6.18,0,.36,.36,.72,12)
 for(let k=0;k<6;k++)cyl(tower,ivory,.55*sin(k*PI/3),6.18,.55*cos(k*PI/3),.065,.075,.72)
 cyl(tower,gold,0,6.59,0,.77,.77,.11,16)
 cyl(tower,clay,0,6.91,0,.08,.7,.54,16)
 cyl(tower,gold,0,7.27,0,.06,.1,.34)
 const crest=group(tower,0,7.98,0)
 mesh(crest,new TorusGeometry(.55,.075,8,40),gold)
 orb(crest,bright,0,0,0,.31)
 for(let k=0;k<12;k++){
  const a=k*PI/6
  orb(crest,gold,.75*sin(a),.75*cos(a),0,.065,k%2?.13:.21,.065,true).rotation.z=-a
 }
}

function wallLantern(p,x){
 const y=2.95,z=.42
 box(p,brass,x,y+.35,.17,.2,.5,.07)
 limb(p,gold,[x,y+.5,.17],[x,y+.5,z],.035)
 cyl(p,gold,x,y+.38,z,.05,.2,.18,6)
 cyl(p,bright,x,y+.08,z,.125,.095,.42,6)
 for(let k=0;k<6;k++){
  const a=k*PI/3
  limb(p,ink,[x+.105*sin(a),y-.14,z+.105*cos(a)],[x+.14*sin(a),y+.3,z+.14*cos(a)],.014,.014,5)
 }
 cyl(p,gold,x,y-.17,z,.13,.07,.08,6)
}
// Vertex colours fade each halo to nothing. This keeps the night glow
// without adding shadow lights to the village.
function halos(building){
 const halo=group(building)
 halo.name='Dawn lantern glow'
 const geometry=new CircleGeometry(1,32),n=geometry.attributes.position.count
 const colors=new Float32Array(n*3)
 new Color(0xff9a3c).multiplyScalar(.42).toArray(colors)
 geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
 const light=new MeshBasicMaterial({
  vertexColors:true,transparent:true,blending:AdditiveBlending,depthWrite:false,fog:false
 })
 for(const x of [-5.72,-2.88,2.88,5.72])mesh(halo,geometry,light,x,3.03,.36).scale.set(.95,1.25,1)
 batch(halo)
}
function planter(p,x){
 box(p,clay,x,.56,.42,1.75,.28,.36)
 box(p,gold,x,.7,.42,1.83,.06,.42)
 for(let k=0;k<7;k++){
  const a=x+(k-3)*.25
  orb(p,k%2?0x4d8b45:0x6ba84c,a,.75,.46,.17,.13+.03*sin(k*2),.15)
  if(k%2===0)flower(p,a,.83,.56,.24,false)
 }
}

export function dawnFront(building,shell,depth){
 stonework(shell)
 for(const s of sides)for(const x of [2.1,6.5])column(shell,s*x)
 entablature(shell)
 portal(shell)
 facadeWindows(building,shell,depth,mortar)
 for(const x of [-5.72,-2.88,2.88,5.72])wallLantern(shell,x)
 for(const s of sides)planter(shell,s*4.3)
 pediment(shell)
 roof(shell)
 dome(shell)
 halos(building)
}
