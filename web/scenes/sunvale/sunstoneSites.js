import {MathUtils,Vector3} from 'three'
import {pool,droplets} from '../../rendering/water.js'
import {box,cyl,group,limb,orb,pi,sin,cos} from '../../../world.js'
import {chests,chestYaw,well,crates,awning} from '../../gameplay/sunstones.js'
import {height} from '../../gameplay/sites.js'
import {batch} from '../../rendering/batch.js'
import {bevel} from './homes.js'
import {brace,flower,hoop,ivy} from './cottageExterior.js'

const oak=0x99532c,cedar=0xb87542,beam=0x59302b,brass=0xf8b752,rope=0xe3ae68
const teal=0x217279,rose=0xb33963,cream=0xffe9af
const stones=[0xb7a18e,0xe3c59b,0xd7b68b,0xc69372]

function grove(root){
 const c=chests[0]
 // Loose wildflowers grow out of the hillside around the two rear corners.
 for(const [dx,dz] of [[-.94,.1],[-.82,-.27],[-.74,-.5],[-.4,-.65],[.46,-.7],[.79,-.47],[.88,-.19]]){
  const x=c.x+dx,z=c.z+dz,y=height(x,z)
  limb(root,0x507d46,[x,y-.05,z],[x,y+.19,z],.016)
  flower(root,x,y+.19,z,.088,dz<-.4?cream:0xe97d66)
 }
}

// The bucket is a flat cradle. Two lines beside the hinges leave room
// for both the lid and the sunstone as they rise.
function oldWell(root,finish,time,wetFinish){
 const c=chests[well],base=group(root,c.x,c.y-1.19,c.z)
 base.rotation.y=chestYaw[well]
 const stone=group(base)
 cyl(stone,0x473749,0,.16,0,1.26,1.27,.56,24)
 const water=pool(base,time,0,.788,0,1.04,0x187c92)
 const drain=wellRunoff(base,water)
 for(let row=0;row<4;row++){
  const cap=row===3
  for(let j=0;j<14;j++){
   const a=(j+(row%2)*.5)*pi/7
   const block=bevel(stone,stones[cap?1:(3*j+row)%4],1.16*sin(a),cap?1:.15+.30*row,1.16*cos(a),
    cap?.54:.51,cap?.23:.31,cap?.45:.37,.047)
   block.rotation.y=a
  }
 }
 for(const side of [-1,1]){
  const x=1.25*side
  bevel(stone,beam,x,2.34,0,.25,2.68,.28)
  bevel(stone,oak,x,2.4,.126,.16,2.42,.074)
  for(const y of [1.19,1.42,3.47])bevel(stone,brass,x,y,0,.32,.095,.35)
  brace(stone,oak,[x,3.04,0],[x-side*.56,3.67,0],.135)
  // A short gabled canopy with scalloped tiles.
  const slope=group(stone,.83*side,4.03,0)
  slope.rotation.z=-side*.52
  bevel(slope,beam,0,0,0,1.98,.16,1.98)
  for(let r=0;r<4;r++)for(let j=-3;j<=3;j++){
   bevel(slope,[teal,0x338382,0x19626b][Math.abs(j+r)%3],
    side*(r-1.5)*.49,.18-.025*r,j*.303,.58,.14,.30,.06)
  }
  for(const s of [-1,1])bevel(slope,cedar,0,.012,s,2.04,.21,.11)
  ivy(stone,side*1.57,3.64,.91,-side*.29,.64,side*3)
  flower(stone,side*1.52,3.51,.99,.1,rose)
 }
 bevel(stone,beam,0,3.64,0,3.52,.16,.31)
 bevel(stone,brass,0,4.61,0,.24,.18,2.23)
 orb(stone,brass,0,4.06,1.04,.32,.34,.08,true)
 orb(stone,teal,0,4.06,1.1,.184,.2,.05,true)
 batch(stone,finish)
 const axleY=3.14,shaft=group(base,0,axleY,0),tray=group(base)
 cyl(shaft,oak,0,0,0,.11,.11,3.18,16).rotation.z=pi/2
 for(const s of [-1,1]){
  for(let k=-2;k<=2;k++)cyl(shaft,rope,s*.73+.052*k,0,0,.173,.173,.047,12).rotation.z=pi/2
  for(const x of [.58,.88,1.44])cyl(shaft,brass,x*s,0,0,.21,.21,.061,12).rotation.z=pi/2
  bevel(tray,brass,s*.724,0,.04,.086,.19,.22)
 }
 const wheel=group(shaft,1.54,0,0)
 wheel.rotation.y=pi/2
 hoop(wheel,oak,0,0,0,.42,.063)
 hoop(wheel,brass,0,0,.045,.42,.026)
 for(let j=0;j<3;j++)bevel(wheel,brass,0,0,0,.83,.065,.06).rotation.z=j*pi/3
 limb(wheel,beam,[0,-.42,0],[0,-.42,.37],.066)
 orb(wheel,brass,0,-.42,.37,.09)
 for(let j=-2;j<=2;j++)bevel(tray,j%2?cedar:oak,0,-.063,j*.18,1.58,.126,.18)
 batch(shaft,finish)
 batch(tray,wetFinish)
 const lines=[-1,1].map(s=>cyl(base,rope,s*.73,0,.14,.032,.032,1))
 return (raised,age)=>{
  shaft.rotation.x=raised*1.9/.17
  tray.position.y=1.19-(1-raised)*1.9
  drain(age,tray.position.y)
  for(const line of lines){
   line.position.y=(axleY+tray.position.y)/2
   line.scale.y=axleY-tray.position.y
  }
 }
}

// Measure from the crank start. Seeking or pausing the game keeps the
// beads on the brass straps, latch, ropes and cradle in sync with the lift.
function wellRunoff(base,water){
 const spray=droplets(base,64),level=water.position.y
 const {impacts,wake}=water.material.userData
 const edges=[[-.67,.448],[.52,.448],[.782,-.17],[-.32,-.448]]
 const beads=[[-.414,.51,.387],[.414,.51,.387],[0,.343,.44],
  [-.73,.33,.14],[.73,.28,.14],[-.594,.49,-.14],[.594,.43,.19]]
 return (age,y)=>{
  const wet=age>.45&&age<7
  wake.value=wet?MathUtils.smoothstep(age,.45,.94)*(1-MathUtils.smoothstep(age,1.38,2.59)):0
  spray(drop=>{
   for(const hit of impacts)hit.z=-1
   if(!wet)return
   const fade=1-MathUtils.smoothstep(age,3,7)
   for(const [i,[x,h,z]] of beads.entries()){
    const t=age-.82-.041*i
    if(t<0||fade<.095*i)continue
    const cycle=t%(.57+.094*i)
    const fall=Math.max(0,cycle-.21)
    const top=y+h-4.9*fall*fall
    const size=.027*fade*Math.min(1,cycle/.17)
    if(top>Math.max(y,level))drop(x,top,z,size,size*(1.24+3*fall))
   }
   for(const [i,[x,z]] of edges.entries()){
    const t=age-1.37-.092*i
    if(t<0)continue
    const cycle=t%(.73+.07*i),fall=Math.max(0,cycle-.16)
    const h=y-.123-level,hit=fall-Math.sqrt(Math.max(0,h)/4.9)
    const size=.032*fade*Math.min(1,cycle/.13)
    if(hit<0&&h>0)drop(x,y-.123-4.9*fall*fall,z,size,size*(1.28+fall*3))
    if(hit>=0&&hit<.58&&fade>.15){
     impacts[i].set(x,z,hit)
     if(hit<.19)for(const sign of [-1,1]){
      drop(x+sign*hit*.39,level+hit*(.95-4.9*hit),z+.22*hit,size*.46)
     }
    }
   }
   // A short crown of spray as the arched lid breaks the surface.
   for(let i=0;i<24;i++){
    const t=age-.63-.34*(i%7)/6
    if(t<0||t>.52)continue
    const h=t*(1.38+.25*(i%5)-4.9*t),angle=i*2.4
    if(h>0)drop((.55+t*.76)*sin(angle),level+h,(.32+t*.94)*cos(angle),.018,.035)
   }
  })
 }
}

// The origin is the walking surface. Recessed boards sit behind a heavy
// timber frame, with crossed battens on the lid and each long face.
function shippingCrate(root,{w,d,h},i,finish){
 const model=group(root),g=group(model,0,-h/2,0)
 model.name='Delivery crate '+(i+1)
 const iron=0x4e4041,stud=0xbd9156
 const pine=[0xd59553,0xe2a663,0xd99a58][i]
 const boards=[0xac6838,0xb97640,0x9f5b31,0xc48148,0xb36c37,0xa56132]
 box(g,0x603420,0,0,0,w-.21,h-.18,d-.21)
 for(let j=0;j<4;j++){
  const side=group(g)
  side.rotation.y=j*pi/2
  const width=j%2?d:w,z=(j%2?w:d)/2
  const n=Math.ceil(h/.32),thick=(h-.24)/n
  for(let k=0;k<n;k++){
   const y=(k-(n-1)/2)*thick
   bevel(side,boards[(k+j)%boards.length],0,y,z-.105,width-.18,thick-.014,.067,.012)
   const u=.26*sin(31*k+9*j)
   box(side,0x90562e,u,y+.044,z-.071,.33,.009,.003)
   if(k%2===1)orb(side,0x79442b,-u,y-.039,z-.071,.054,.018,.004)
  }
  for(const a of [-1,1]){
   bevel(side,pine,0,a*(h/2-.079),z-.086,width-.022,.158,.148,.016)
   bevel(side,pine,a*(width/2-.09),0,z-.072,.158,h-.3,.132,.014)
   // Offset the crossing planks by one board thickness.
   const u=width/2-.15,v=h/2-.15,face=z-.031+.028*a
   brace(side,pine,[-u,-v*a,face],[u,v*a,face],.126,.051)
   for(const b of [-1,1]){
    const x=a*(width/2-.094),y=b*(h/2-.093)
    bevel(side,iron,x,y,z,.176,.175,.035,.012)
    cyl(side,stud,x,y,z+.024,.036,.041,.028,8).rotation.x=pi/2
   }
  }
 }
 // Inset slats and a flush X make the top readable from the game camera.
 for(let j=-2;j<=2;j++)bevel(g,boards[j+2],j*(w-.26)/5,h/2-.089,0,(w-.26)/5-.014,.077,d-.26,.01)
 for(const a of [-1,1]){
  const x=w/2-.113,z=d/2-.113,y=h/2-.016+.022*a
  brace(g,pine,[-x,y,-z*a],[x,y,z*a],.042,.145)
 }
 return batch(model,finish)
}

function canopy(root){
 const {x,y,z,w,d}=awning,g=group(root,x,y,z)
 const drop=y-height(x,z)+.42
 bevel(g,beam,0,-drop/2-.03,0,w-.28,drop,d-.19)
 for(let k=-3;k<=3;k++){
  const u=k*w/7,c=k%2?cream:rose
  box(g,c,u,-.072,0,w/7,.142,d)
  bevel(g,c,u,-.19,d/2-.057,w/7,.36,.123,.048)
  orb(g,c,u,-.355,d/2-.057,w/14,.108,.061)
  if(k%2)bevel(g,teal,u,-1.48,d/2-.095,.34,1.97,.117)
 }
 for(const s of [-1,1]){
  bevel(g,oak,(w/2-.125)*s,-drop/2,d/2-.143,.153,drop,.19)
  bevel(g,brass,(w/2-.125)*s,-.548,d/2-.143,.188,.116,.21)
 }
}

export function createSunstoneSites(scene,finish,time,wetFinish){
 const root=group(scene),stall=group(root)
 grove(stall)
 const up=new Vector3(0,1,0),normal=new Vector3()
 const models=crates.map((box,i)=>shippingCrate(root,box,i,finish))
 canopy(stall)
 batch(stall,finish)
 const lift=oldWell(root,finish,time,wetFinish)
 return (raised,upstairs,age,boxes,grip)=>{
  models.forEach((model,i)=>{
   const box=boxes[i]
   const lift=grip?.box===box?grip.lift:0
   normal.set(-box.slopeX,1,-box.slopeZ).normalize()
   model.quaternion.setFromUnitVectors(up,normal)
   model.rotateY(box.yaw)
   model.position.set(box.x,box.y+lift-box.h/2,box.z).addScaledVector(normal,box.h/2)
  })
  root.visible=!upstairs
  lift(raised,age)
 }
}
