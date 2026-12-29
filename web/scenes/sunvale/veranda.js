import {ExtrudeGeometry,Shape} from 'three'
import {batch} from '../../rendering/batch.js'
import {box,cyl,group,limb,mesh,orb,pi,cos,sin} from '../../../world.js'
import {ranchDepth,porchWidth,porchDepth} from '../../gameplay/sites.js'
import {rockRadius as radius,rockAngle,chairs,teaTable,seatSide,postLine,porchPosts} from '../../gameplay/porch.js'
import {bevel,ring} from './homes.js'
import {brace,ivy} from './cottageExterior.js'

const beam=0x58322b,oak=0x91502e,cedar=0xc57842,honey=0xe29952,gold=0xf8b752,cream=0xffebc5
const roofs=[[],[0x61396d,0x874d95,0x79428a],[0x174943,0x359880,0x268474],[0x782f26,0xd06439,0xbc492e]]

// The arc under each chair and its rolling contact share the same radius.
function runner(){
 const path=new Shape()
 const rise=z=>radius-Math.sqrt(radius*radius-z*z)+.014
 path.moveTo(-.96,rise(-.96))
 for(let j=1;j<=30;j++){
  const z=-.96+j*.06
  path.lineTo(z,rise(z))
 }
 path.quadraticCurveTo(.952,rise(.84)+.07,.84,rise(.84)+.092)
 for(let j=29;j>=0;j--){
  const z=-.96+j*.06
  path.lineTo(z,rise(z)+.092)
 }
 path.quadraticCurveTo(-1.073,rise(-.96)+.093,-.96,rise(-.96))
 const shape=new ExtrudeGeometry(path,{depth:.094,bevelThickness:.014,bevelSize:.014,bevelSegments:2,curveSegments:5})
 return shape.translate(0,0,-.047).rotateY(pi/2)
}
const rail=runner()

function rocker(g,c,i){
 const fabric=(...args)=>{
  const part=bevel(g,...args)
  part.userData.fabric=true
  return part
 }
 for(const s of [-1,1]){
  mesh(g,rail,oak,s*.48,0,0)
  for(const z of [-.8,.924]){
   const y=radius-Math.sqrt(radius*radius-z*z)+.059
   orb(g,gold,s*.48,y,z,.068,.031,.031)
  }
  for(const t of [-1,1]){
   const x=s*.48,z=t*.39
   cyl(g,oak,x,.481,z,.066,.084,.805)
   for(const y of [.238,.442,.77])cyl(g,honey,x,y,z,.092,.091,.058)
   orb(g,cedar,x,.711,z,.085,.132,.085)
  }
  bevel(g,cedar,s*.532,.91,.01,.206,.109,1.119,.054)
  orb(g,gold,s*.53,.916,.566,.034,.034,.019)
  brace(g,oak,[s*.513,.517,-.369],[s*.56,1.76,-.671],.104,.122)
  orb(g,honey,s*.56,1.79,-.671,.079,.112,.079)
 }
 for(const z of [-.39,.39])limb(g,cedar,[-.48,.235,z],[.48,.235,z],.049)
 bevel(g,oak,0,.493,0,1.152,.149,1.052,.058)
 const back=group(g,0,.614,-.402)
 back.rotation.x=-.23
 for(let j=-3;j<=3;j++){
  const height=1.407-.024*j*j
  bevel(back,j%2?honey:cedar,j*.149,height/2,0,.143,height,.083,.04)
 }
 for(const y of [.23,.925])box(back,oak,0,y,-.065,1.126,.1,.086)
 fabric(c,0,.632,.039,1.025,.19,.975,.094)
 fabric(cream,0,.64,.047,1.036,.037,.987,.018)
 const cushion=group(g,0,1.075,-.211)
 cushion.rotation.x=-.28
 const pillow=bevel(cushion,cream,0,0,0,.835,.729,.277,.135)
 pillow.userData.fabric=true
 // A stitched motif in each household's roof color.
 if(i===1){
  orb(cushion,c,0,0,.143,.205,.207,.022)
  orb(cushion,cream,.076,.053,.155,.174,.171,.016)
  orb(cushion,gold,.097,.027,.175,.056,.085,.023,true)
 }else{
  const count=i===2?5:8
  for(let k=0;k<count;k++){
   const a=2*pi*k/count
   orb(cushion,c,.134*sin(a),.134*cos(a),.143,i===2?.071:.044,.092,.018,i===3).rotation.z=-a
  }
  orb(cushion,gold,0,0,.152,.084,.084,.02)
 }
 return cushion
}

function tea(g,c){
 for(const [y,r,s,h,color] of [[.063,.238,.329,.105,oak],[.231,.101,.232,.241,cedar],
  [.44,.119,.085,.268,oak],[.595,.219,.102,.131,honey],[.685,.455,.412,.102,oak],
  [.742,.462,.462,.026,gold],[.777,.474,.465,.062,cedar],[.815,.328,.328,.019,cream]])
  cyl(g,color,0,y,0,r,s,h,24)
 for(const s of [-1,1]){
  cyl(g,c,s*.242,.848,.157,.112,.087,.028,16)
  cyl(g,cream,s*.242,.926,.157,.09,.06,.148,16)
  cyl(g,oak,s*.242,1.001,.157,.075,.075,.007,16)
  ring(g,cream,s*.333,.946,.157,.043,.014)
 }
 orb(g,c,0,1.006,-.108,.208,.19,.208)
 ring(g,c,.209,1.054,-.108,.115,.028)
 limb(g,c,[-.136,1.008,-.108],[-.324,1.173,-.108],.084,.037)
 cyl(g,cream,0,1.178,-.108,.087,.15,.052,16)
 orb(g,gold,0,1.238,-.108,.048)
}

// Lay the deck with the frame so the paving ends at the same board in both stages.
export function porchDeck(root){
 const g=group(root,0,0,ranchDepth)
 const w=porchWidth,d=porchDepth
 box(g,beam,0,-.182,d/2,2*w,.18,d)
 for(let j=0;j<10;j++){
  const z=(j+.5)*d/10
  box(g,[0xad6036,0xb86b3e,0xa75c34][j%3],0,-.043,z,2*w,.098,d/10-.009)
  for(const x of [-w+.17,-1.49,1.49,w-.17])cyl(g,beam,x,.009,z,.021,.021,.008,6)
 }
 box(g,oak,0,-.091,d,2*w,.19,.069)
 box(g,honey,0,-.022,d+.02,2*w,.044,.062)
 return g
}

export function veranda(root,i){
 const g=porchDeck(root),side=seatSide(i),[trim,tint,c]=roofs[i]
 const w=porchWidth,d=porchDepth
 // A woven mat marks the unobstructed route from the lane to the door.
 for(const [y,width,depth,color] of [[.017,1.63,.895,trim],[.03,1.53,.79,cream],[.039,1.45,.715,c]])
  box(g,color,0,y,.919,width,.015,depth)
 for(let j=-2;j<=2;j++)box(g,j?cream:gold,j*.269,.052,.919,.14,.012,.14).rotation.y=pi/4
 for(const s of [-1,1]){
  const end=porchPosts[1]*s
  for(const x of porchPosts){
   const post=group(g,s*x,0,postLine)
   box(post,beam,0,1.69,0,.207,3.4,.207)
   for(const y of [.22,.524,2.97,3.205]){
    box(post,y===.22?0xcba888:oak,0,y,0,.341,y===.22?.45:.109,.341)
    box(post,y===.524?gold:honey,0,y+.078,0,.295,.045,.295)
   }
   brace(post,oak,[0,2.65,0],[0,3.48,-.725],.144)
   brace(post,oak,[0,2.686,0],[(x>2?-s:s)*.682,3.328,0],.135)
   ivy(post,0,3.24,.167,s*.173,.77,i+s*x)
  }
  // Open front edge and turned balusters at either end of the porch.
  for(const y of [.218,.935])bevel(g,oak,end,y,1.139,.135,.117,2.119)
  bevel(g,honey,end,1.02,1.139,.213,.079,2.136)
  for(let j=0;j<7;j++){
   const z=.335+j*.259
   cyl(g,cedar,end,.578,z,.044,.045,.682)
   orb(g,honey,end,.607,z,.072,.168,.072)
  }
  box(g,beam,end,3.375,1.244,.162,.2,2.654).rotation.x=.19
 }
 box(g,beam,0,3.29,postLine,2*w+.26,.214,.207)
 box(g,honey,0,3.309,postLine+.09,2*w+.265,.048,.05)
 for(let j=0;j<5;j++){
  const z=.235+j*.535
  box(g,j%2?tint:c,0,3.926-.204*z,z,2*w+.48,.141,.61).rotation.x=.201
  box(g,trim,0,3.811-.204*z,z+.287,2*w+.493,.071,.064)
 }
 // Project the central gable past the eave to frame the entrance.
 const peak=group(g,0,3.286,d+.175)
 for(const s of [-1,1]){
  brace(peak,oak,[s*1.702,0,0],[0,1.014,0],.187,.138)
  brace(peak,cream,[s*1.682,.033,.068],[0,1.044,.068],.057,.037)
  box(peak,c,s*.841,.606,-.616,2.075,.117,1.414).rotation.z=-s*.535
 }
 box(peak,cedar,0,.485,-.079,.122,.89,.111)
 orb(peak,gold,0,.666,.071,.164,.257,.078,true)
 orb(peak,tint,0,.666,.125,.103,.162,.055,true)
 tea(group(g,side*teaTable[0],0,teaTable[1]),c)
}

// Batch each moving seat separately from the porch floor and tea table.
export function rockingChairs(root,i,paint){
 const side=seatSide(i)
 return chairs.map(([x,z,yaw])=>{
  const base=group(root,x*side,0,ranchDepth+z)
  base.rotation.y=yaw*side
  const seat=group(base)
  seat.name='Porch rocking chair'
  const cushion=rocker(seat,roofs[i][2],i)
  seat.remove(cushion)
  batch(seat,paint,true)
  batch(cushion,paint,true)
  seat.add(cushion)
  return {seat,cushion}
 })
}

export function rockChair({seat,cushion},t,phase,occupied){
 cushion.visible=!occupied
 const angle=rockAngle(t,phase)
 seat.rotation.x=angle
 seat.position.set(0,.007+radius*(1-cos(angle)),radius*(angle-sin(angle)))
}
