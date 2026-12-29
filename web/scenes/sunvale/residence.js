// Local +Z faces the street. Each house is one floor, including the rear rooms.
import {Group} from 'three'
import {box,cyl,group,orb,pi,cos,sin} from '../../../world.js'
import {lane,ranchWidth as w,ranchDepth as d,floor} from '../../gameplay/sites.js'
import {partitions,passages} from '../../gameplay/lane.js'
import {frostblade} from '../../characters/heroes.js'
import {batch} from '../../rendering/batch.js'
import {backyard} from './backyard.js'
import {porchDeck,veranda} from './veranda.js'
import {bevel,entryDoor} from './homes.js'
import {roof,gable,foundation,entrance,chimney,brace,ivy,window,lintel,hoop} from './cottageExterior.js'

const oak=0x864828,beam=0x563022,honey=0xd98b48,gold=0xf8b752,ivory=0xffe9be
const ceiling=3.78

function lot(i){
 const [x,z,yaw]=lane[i],root=new Group()
 root.position.set(x,floor(x,z),z)
 root.rotation.y=yaw
 return root
}

function dormer(parent,x,tint){
 const g=group(parent,x,4.06,4.7)
 box(g,ivory,0,.48,-.86,1.78,1.03,1.72)
 for(const side of [-1,1]){
  const s=group(g);s.scale.x=side
  brace(s,beam,[0,1.57,.12],[1.12,.78,.12],.16,.23)
  for(let j=0;j<6;j++){
   const u=.1+.18*j
   box(s,tint,u,1.59-.7*u,-1.12,.255,.13,2.57).rotation.z=-.61
  }
  box(s,oak,.855,.5,.05,.105,1,.14)
 }
 box(g,beam,0,.05,.1,2,.16,.25)
 cyl(g,ivory,0,.89,-.88,.62,.62,1.76,4).rotation.x=pi/2
 const glass=cyl(g,0x83b2ba,0,.68,.085,.51,.51,.09,24)
 glass.rotation.x=pi/2
 glass.userData.litGlass=true
 hoop(g,beam,0,.68,.129,.516,.079)
 hoop(g,honey,0,.68,.174,.456,.033)
 for(let j=0;j<2;j++)box(g,oak,0,.68,.16,.91,.057,.064).rotation.z=j*pi/2
 orb(g,gold,0,.68,.2,.09,.112,.05,true)
}

function porch(g,i,c){
 const frame=group(g,0,0,d-3)
 entrance(frame,i+5,c)
 for(const s of [-1,1])lintel(frame,s)
 veranda(g,i)
 if(i===1)return
 const prop=group(g,3.06,0,d+.56)
 if(i===2){
  for(const s of [-1,1]){
   for(const t of [-1,1]){
    const wheel=group(prop,s*.4,.185,t*.309)
    hoop(wheel,beam,0,0,0,.155,.043)
    for(let j=0;j<3;j++)box(wheel,honey,0,0,0,.31,.029,.027).rotation.z=j*pi/3
    orb(wheel,gold,0,0,0,.056)
   }
   box(prop,0xaf2d21,.56*s,.53,0,.077,.34,.59)
   box(prop,0xe34a32,0,.53,.29*s,1.16,.34,.075)
  }
  box(prop,oak,0,.37,0,1.09,.068,.56)
  brace(prop,beam,[-.54,.42,0],[-.83,1,0],.055)
  box(prop,0xc63429,-.83,1,0,.085,.068,.33)
  for(let j=-1;j<=1;j++)orb(prop,j?0xf8bd49:0x5e99c4,j*.316,.688,0,.203)
 }else{
  for(let j=0;j<3;j++)for(let k=0;k<4-j;k++){
   const x=(k-1.5+.5*j)*.331,y=.18+j*.288
   cyl(prop,beam,x,y,0,.169,.17,.71,11).rotation.x=pi/2
   for(const r of [.144,.087,.043])cyl(prop,r===.087?oak:honey,x,y,.36-.077*r,r,r,.024,11).rotation.x=pi/2
  }
 }
}

function rooms(g,c){
 for(const [x,z,a,b] of partitions){
  box(g,0xffefd2,x,ceiling/2,z,a,ceiling,b)
  box(g,oak,x,.11,z,a+.045,.22,b+.045)
  box(g,honey,x,.237,z,a+.053,.036,b+.053)
 }
 for(const [j,x] of passages.entries()){
  box(g,0xffefd2,x,3.375,-.5,1.72,.81,.16)
  box(g,beam,x,2.986,-.5,2.03,.157,.267)
  box(g,honey,x,3.096,-.5,2.14,.086,.289)
  for(const s of [-1,1]){
   box(g,oak,x+s*.893,1.477,-.5,.132,2.96,.246)
   brace(g,oak,[x+s*.88,2.64,-.5],[x+s*.56,2.96,-.5],.116,.2)
  }
  // Painted lintel medallions distinguish the four doors.
  const paint=[c,0x438893,0x78955e,c][j]
  orb(g,paint,x,3.145,-.345,.204,.204,.053)
  orb(g,gold,x,3.145,-.294,.093,.153,.026,true)
 }
 for(let j=-2;j<=2;j++)box(g,beam,j*2.92,3.634,0,.19,.214,2*d)
 for(const x of [-4.2,3.6]){
  cyl(g,beam,x,3.416,2,.024,.024,.536)
  cyl(g,c,x,3.016,2,.151,.416,.316,14)
  cyl(g,gold,x,2.864,2,.424,.424,.05,14)
  orb(g,0xffef94,x,2.87,2,.181).userData.litGlass=true
 }
}

export function ranch(i){
 const root=lot(i),id=5+i,c=lane[i][4]
 const plaster=[0,0xffdb9f,0xffefd2,0xffdb9f][i]
 box(root,0x89715e,0,-.36,0,2*w+.18,.52,2*d+.18)
 for(let j=0;j<36;j++)box(root,[0xc77f48,0xd68e55,0xcb834c][j%3],-7+j*.4,-.06,0,.397,.12,2*d)
 box(root,0xf3d7ac,0,ceiling,0,w*2,.16,d*2)
 for(const s of [-1,1]){
  const facade=group(root,0,0,d*s)
  if(s<0)facade.rotation.y=pi
  foundation(facade,w,s>0,id)
  box(facade,beam,0,3.671,.08,2*w+.18,.198,.247)
  if(s<0)box(facade,plaster,0,1.89,0,1.8,ceiling,.19)
  else box(facade,plaster,0,3.39,0,1.8,.78,.19)
  for(const sign of [-1,1]){
   for(const [x,y,width,h] of [[2.555,1.89,3.31,ceiling],[6.455,1.89,1.49,ceiling],[4.96,.48,1.5,.96],[4.96,3.275,1.5,1.01]])
    box(facade,plaster,x*sign,y,0,width,h,.19)
   window(facade,sign*4.96,0,0,c,id)
   for(const x of [3.31,7.13]){
    box(facade,beam,sign*x,2.137,.091,.197,3.19,.21)
    brace(facade,oak,[sign*x,2.76,.126],[sign*(x-.83),3.64,.126],.133)
    ivy(facade,x*sign,3.63,.229,-sign*.3,1+sin(x+i)*.43,x+i)
   }
  }
  const side=group(root,w*s,0,0)
  side.rotation.y=s*pi/2
  foundation(side,d,false,id)
  box(side,plaster,0,1.89,0,2*d,ceiling,.19)
  box(side,oak,0,.116,-.092,2*d,.232,.124)
  for(const x of [-2.42,0,2.42])box(side,beam,x,2,.09,.16,3.48,.198)
 }
 const top=group(root)
 top.rotation.y=pi/2
 top.scale.set(1.36,.935,2.4)
 roof(top,id)
 for(const front of [false,true])gable(top,id,plaster,front)
 chimney(group(root,i===3?-7.74:3.02,-.25,.81),1)
 for(const x of i===2?[-3.84,3.84]:[0])dormer(root,x,c)
 porch(root,i,c)
 backyard(root,i,c)
 rooms(root,c)
 return {root,door:entryDoor('Ranch'+i,c,d)}
}

// Mounted clear of the walking path, with no pickup or interaction attached.
export function trophy(){
 const panel=new Group()
 panel.name='Frostblade display'
 panel.position.set(0,1.849,-.39)
 bevel(panel,beam,0,0,0,1.024,2.38,.088,.04)
 bevel(panel,gold,0,0,.049,.96,2.31,.038)
 bevel(panel,0x354164,0,0,.076,.898,2.249,.044)
 for(const s of [-1,1]){
  for(const y of [-1,1])orb(panel,gold,s*.369,y*1.04,.119,.04)
  for(const y of [-.5,.44])box(panel,honey,s*.232,y,.192,.34,.056,.18)
 }
 const {wand,sheath}=frostblade(panel)
 for(const blade of [wand,sheath]){
  batch(blade)
  blade.rotation.z=pi
  blade.scale.setScalar(1.39)
 }
 wand.position.set(-.142,.418,.321)
 sheath.position.set(.214,.117,.259)
 return panel
}

export function constructionSite(){
 const g=lot(1)
 g.name='Cottage construction'
 porchDeck(g)
 box(g,0x988474,0,-.245,0,2*w,.464,2*d)
 for(let j=-4;j<=4;j++){
  const x=j*1.75
  for(const s of [-1,1]){
   if(j)box(g,oak,x,1.9,d*s,.179,3.8,.179)
   brace(g,honey,[x,3.8,s*5.58],[x,5.98,0],.139)
   if(Math.abs(j)===4)for(let k=0;k<12;k++)
    box(g,k%2?oak:honey,x,k*.275+.15,s*2.5,.122,.263,5)
  }
 }
 for(const s of [-1,1]){
  box(g,beam,0,3.76,s*d,14.39,.211,.236)
  brace(g,oak,[s*3.5,.1,d+.1],[s*7,3.77,d+.1],.14)
  for(let k=0;k<6;k++)box(g,k%2?honey:oak,s*3.88,.09+.175*k,3,5.22,.166,.927)
  box(g,beam,s*1.32,.712,d,.14,1.42,.15)
  orb(g,gold,s*1.32,1.52,d,.11,.16,.11,true)
 }
 box(g,beam,0,5.924,0,14.72,.26,.233)
 for(const y of [.41,1.02]){
  box(g,honey,0,y,d+.1,3,.245,.1)
  for(let k=-4;k<5;k++)box(g,ivory,k*.31,y,d+.16,.128,.259,.017).rotation.z=-.42
 }
 return g
}
