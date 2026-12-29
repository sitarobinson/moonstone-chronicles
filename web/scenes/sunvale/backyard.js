import {box,cyl,group,limb,orb,pi,cos,sin} from '../../../world.js'
import {ranchWidth,backFence,sideEnd} from '../../gameplay/sites.js'
import {gardens} from '../../gameplay/backyards.js'

const cream=0xffe2ae,cedar=0x95542e,oak=0xd8914b,honey=0xf6b967,green=0x488740
const sides=[-1,1]

function fence(p,length,sections,tint){
 for(const y of [.33,.84])box(p,oak,0,y,0,length,.113,.11)
 const span=length/sections
 for(let k=0;k<=sections;k++){
  const x=k*span-length/2
  box(p,cream,x,.57,0,.243,1.26,.243)
  box(p,tint,x,1.16,0,.304,.095,.304)
  cyl(p,tint,x,1.283,0,.06,.227,.166,4).rotation.y=pi/4
  if(k===sections)break
  for(let j=1;j<6;j++){
   const u=x+j*span/6,h=.94+.18*cos(j*pi/3)
   box(p,cream,u,h/2,0,.228,h,.145)
   box(p,cream,u,h,0,.161,.161,.145).rotation.z=pi/4
  }
 }
}

function bench(p,w,d,c){
 for(const s of sides){
  for(const t of sides)box(p,cedar,s*1.28,.275,t*.35,.16,.604,.17)
  box(p,cedar,s*1.28,.916,-.405,.144,1.12,.15).rotation.x=-.114
  box(p,c,s*1.34,.777,.292,.112,.55,.112)
  box(p,oak,s*1.34,1,.02,.19,.11,.96)
 }
 for(let j=0;j<4;j++)box(p,j%2?oak:honey,0,.604,(j-1.5)*d/4,w,.128,d/4-.018)
 for(let j=0;j<3;j++)box(p,c,0,.871+j*.245,-.3-j*.028,w,.219,.1).rotation.x=-.114
 for(const s of sides)orb(p,honey,s*1.3,1.492,-.47,.112)
}

function planter(p,w,d,flowers){
 const sand=0xffd894
 box(p,flowers?0x663929:sand,0,.165,0,w-.14,.35,d-.14)
 for(const s of sides){
  box(p,cedar,s*(w-.14)/2,.19,0,.14,.46,d)
  box(p,cedar,0,.19,s*(d-.14)/2,w,.46,.14)
  box(p,oak,s*(w-.14)/2,.427,0,.22,.085,d+.08)
  box(p,honey,0,.427,s*(d-.14)/2,w-.36,.085,.22)
 }
 if(!flowers){
  for(let j=0;j<3;j++){
   const x=.64*j-.36
   cyl(p,sand,x,.57,-.31,.188,.272,.56,10)
   cyl(p,sand,x,.87,-.31,.23,.232,.083,10)
  }
  cyl(p,0xe65441,-.98,.582,.45,.265,.196,.5,12)
  cyl(p,cream,-.98,.83,.45,.285,.285,.066,12)
  limb(p,0x307b97,[-.98,.78,.45],[-.79,1.27,.49],.041)
  orb(p,0x43badd,-.77,1.29,.5,.105,.14,.054)
  return
 }
 for(let j=0;j<10;j++){
  const x=(j%5-2)*.56,z=j<5?-.296:.263,y=.976+.162*sin(j*4)
  cyl(p,green,x,.6,z,.027,.034,.64)
  for(const s of sides)orb(p,s>0?0x65ac36:green,x+.16*s,.562,z,.134,.3,.137).rotation.z=-s*.809
  const bloom=group(p,x,y,z)
  bloom.rotation.set(-.68,.43*sin(j),j)
  for(let k=0;k<5;k++){
   const a=2*pi*k/5
   orb(bloom,[0xff838d,cream,0xb68ae8][j%3],.129*sin(a),.129*cos(a),0,.104,.144,.077).rotation.z=-a
  }
  orb(bloom,0xffbc28,0,0,.07,.088)
 }
}

function pear(p){
 limb(p,cedar,[0,-.1,0],[.06,2.82,0],.427,.181,10)
 for(let j=0;j<7;j++){
  const a=2.4*j,x=1.14*sin(a),z=1.14*cos(a),y=2.7+j*.187
  limb(p,cedar,[0,1.35+j*.158,0],[x,y,z],.178,.076)
  orb(p,[green,0x6da52c,0x95b935][j%3],x,y,z,1.167,1.054,1.154)
  for(const s of sides){
   const u=x+.69*sin(a+s),v=z+.69*cos(a+s)
   orb(p,0xfac439,u,y-.92,v,.164,.2,.164)
   orb(p,0xffd858,u,y-.777,v,.115,.18,.118)
   orb(p,green,u+.094,y-.64,v,.145,.042,.081).rotation.z=.36
  }
 }
 orb(p,0x81b333,0,4.25,0,1.49,1.143,1.56)
}

export function backyard(root,i,c){
 const lawn=group(root,0,-.092,0)
 fence(group(lawn,0,0,-backFence),2*ranchWidth,6,c)
 for(const s of sides){
  const rail=group(lawn,s*ranchWidth,0,-(backFence+sideEnd)/2)
  rail.rotation.y=pi/2
  fence(rail,backFence-sideEnd,2,c)
 }
 for(const [kind,x,z,w,d] of gardens[i]){
  const prop=group(lawn,x,0,z)
  if(kind==='pear')pear(prop)
  else if(kind==='bench')bench(prop,w,d,c)
  else planter(prop,w,d,kind==='flowers')
 }
}
