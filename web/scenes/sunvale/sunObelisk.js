import {box,cyl,group,faces,orb,pi,sin,cos} from '../../../world.js'
import {court} from '../../gameplay/sites.js'
import {batch} from '../../rendering/batch.js'
import {star} from '../materials.js'
import {bevel} from './homes.js'
import {flower,hoop,ivy} from './cottageExterior.js'

const gold=0xf8b752,cream=0xffe4b2,stone=0xd19f73,shade=0x855a48
const slate=0x273855,blue=0x436580,teal=0x257978
const {x,y,z,width,length,depth,run,steps,rim,plinth}=court

// The cover bears the same eight-rayed sun as the bell and the chest.
function seal(g,u,h,v,r){
 const emblem=group(g,u,h,v)
 hoop(emblem,gold,0,0,0,r*.82,r*.06)
 for(let i=0;i<8;i++){
  const a=i*pi/4
  orb(emblem,gold,r*.76*sin(a),r*.76*cos(a),0,r*.14,r*(i%2?.36:.51),r*.12,true).rotation.z=-a
 }
 orb(emblem,star,0,0,.012,r*.52,r*.52,r*.26)
 return emblem
}

function pedestal(g){
 bevel(g,slate,0,.16,0,width-.15,.32,plinth,.075)
 bevel(g,gold,0,.32,0,width-.16,.055,plinth-.12)
 bevel(g,blue,0,.42,0,width-.22,.17,plinth-.19,.055)
 for(const s of [-1,1]){
  for(let i=0;i<3;i++){
   const u=s*(.88+.21*i)
   orb(g,gold,u,.18,plinth/2,.065,.085,.025,true)
  }
  ivy(g,s*1.35,.52,.96,s*.27,.39,1.3*s)
  flower(g,s*1.53,.56,.88,.074,0xf69c64)
 }
}

// The road slopes downhill here. Align the sun with the uphill shop roofs
// in world space so the steps and plinth can stay level with the court.
const sunHeight=9.25-y,radius=1.4
function obelisk(g){
 // Square stone courses with clipped corners. Keep the gilded frames
 // parallel to the taper on all four faces.
 function course(color,base,top,foot,head){
  const ring=(r,h)=>[[-.8*r,h,r],[.8*r,h,r],[r,h,.8*r],[r,h,-.8*r],
   [.8*r,h,-r],[-.8*r,h,-r],[-r,h,-.8*r],[-r,h,.8*r]]
  const a=ring(foot,base),b=ring(head,top),points=[]
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   points.push(a[i],a[j],b[j],a[i],b[j],b[i],b[i],b[j],[0,top,0])
  }
  faces(g,color,points)
 }
 course(shade,.5,.59,.89,.89)
 course(stone,.59,.78,.88,.73)
 course(gold,.78,.83,.74,.74)
 course(slate,.83,1.03,.71,.71)
 course(cream,1.03,1.14,.74,.69)
 const top=sunHeight-radius-.15,shaft=top-1.14
 course(stone,1.14,top,.68,.4)
 course(gold,top,top+.08,.43,.43)
 course(blue,top+.08,top+.18,.46,.46)
 course(cream,top+.18,top+.54,.46,.125)
 for(let j=0;j<4;j++){
  const face=group(g)
  face.rotation.y=j*pi/2
  const inlay=group(face,0,(1.14+top)/2,.54)
  inlay.rotation.x=-Math.atan(.28/shaft)
  bevel(inlay,slate,0,0,0,.54,shaft-.14,.036,.017)
  for(const s of [-1,1]){
   box(inlay,gold,s*.245,0,.022,.017,shaft-.2,.015)
   orb(inlay,gold,0,s*shaft*.22,.025,.14,shaft*.17,.025,true)
   orb(inlay,teal,0,s*shaft*.22,.045,.092,shaft*.14,.023,true)
   orb(inlay,gold,0,s*shaft*.435,.025,.083,.144,.025,true)
  }
  orb(inlay,gold,0,0,.031,.174,.232,.034,true)
  orb(inlay,star,0,0,.058,.106,.157,.038,true)
  for(let k=-2;k<=2;k++)orb(face,gold,k*.21,.93,.718,.052,.069,.024,true)
 }
 // A sun in the round, with alternating long and short rays around a
 // luminous core. Both sides have a gold rim and a raised centre.
 cyl(g,gold,0,top+.69,0,.115,.139,.42,16)
 const sun=group(g,0,sunHeight,0)
 sun.rotation.y=-.48
 sun.scale.setScalar(radius/.93)
 for(let i=0;i<8;i++){
  const ray=group(sun)
  ray.rotation.z=i*pi/4
  const tip=i%2?.73:.93
  orb(ray,gold,0,(tip+.27)/2,0,.151,(tip-.27)/2,.117,true)
  for(const s of [-1,1])orb(ray,0xffd880,0,(tip+.33)/2,s*.061,.074,(tip-.43)/2,.068,true)
 }
 orb(sun,gold,0,0,0,.471,.471,.226)
 for(const s of [-1,1]){
  hoop(sun,0xffd880,0,0,.11*s,.414,.042)
  orb(sun,star,0,0,.124*s,.349,.349,.16)
 }
}

function stairwell(g){
 const w=width/2,rise=depth/steps,tread=run/steps
 // The stone lips overlap the cut edges of the terrain on all four sides.
 bevel(g,stone,-.17,-.138,0,.4,.278,width)
 for(let j=0;j<steps;j++){
  const u=(j+.5)*tread,h=-(j+.5)*rise
  bevel(g,shade,u,h-.205,0,tread+.018,.38,width)
  bevel(g,j%2?0xe5c193:0xdcb486,u,h-.043,0,tread+.064,.086,width,.023)
  for(const s of [-1,1])box(g,gold,u,h+.003,s*(w-.32),tread,.008,.061)
 }
 box(g,slate,(length+run)/2,-depth-.17,0,length-run+.3,.28,width)
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const d=(length-run)/4
  bevel(g,(i+j)%2?0x83959b:0x93a3a6,run+(i+.5)*d,-depth-.047,(j-1.5)*width/4,d-.008,.094,width/4-.008,.015)
 }
 box(g,slate,length+plinth/2,-depth/2,0,plinth,depth+.03,width)
 bevel(g,blue,length+plinth/2,-.038,0,plinth,.18,width)
 for(let i=-2;i<=2;i++)bevel(g,blue,length,-depth/2,i*width/5,.11,depth,width/5-.018)
 for(const s of [-1,1]){
  const v=s*(w+rim/2),span=length+plinth
  box(g,shade,span/2,-depth/2,v,span,depth+.25,rim)
  for(let j=0;j<10;j++){
   const u=span*(j+.5)/10
   bevel(g,j%2?stone:0xe3be93,u,.135,v,span/10-.008,.245,rim+.06)
   for(let k=0;k<4;k++)
    bevel(g,(j+k)%2?0x657788:0x617281,u,-(k+.5)*depth/4,s*w,span/10-.009,depth/4-.009,.08,.015)
  }
  box(g,gold,span/2,.26,v,span,.025,.067)
  for(const u of [.23,length-.31]){
   const post=group(g,u,0,v)
   bevel(post,slate,0,.34,0,.49,.61,.49)
   bevel(post,gold,0,.66,0,.53,.073,.53)
   cyl(post,slate,0,.742,0,.168,.25,.104)
   orb(post,star,0,.946,0,.138,.226,.138,true)
  }
  const moss=group(g,length-.086,.056,s*1.37)
  moss.rotation.y=-pi/2
  ivy(moss,0,0,0,s*.21,.84,s)
  ivy(moss,-s*.18,0,0,-s*.17,.48,-s)
  // Amber lanterns flank the chest, even when the village is asleep.
  const light=group(g,length-.215,-depth+.69,s*1.16)
  cyl(light,star,0,0,0,.104,.131,.34)
  cyl(light,gold,0,.202,0,.05,.169,.088)
  cyl(light,slate,0,-.211,0,.163,.08,.105)
 }
}

// The cover recedes into the back wall just behind the moving plinth.
// The obelisk and the chest keep their proportions throughout the reveal.
export function obeliskCourt(root,finish){
 const site=group(root,x,y,z)
 const base=group(site),statue=group(site),cover=group(site,length,0,0)
 stairwell(base)
 statue.name='Sun obelisk'
 statue.rotation.y=-pi/2
 pedestal(statue)
 const shaft=group(site)
 obelisk(shaft)
 cover.name='Stair cover'
 box(cover,slate,-length/2,-.035,0,length,.132,width)
 for(let j=0;j<6;j++){
  const u=-(j+.5)*length/6
  bevel(cover,j%2?blue:0x506e85,u,.016,0,length/6-.022,.087,width-.08)
  for(const s of [-1,1])box(cover,gold,u,.061,s*(width/2-.26),length/6-.018,.013,.028)
 }
 seal(cover,-1.94,.078,0,.61).rotation.x=-pi/2
 for(const part of [base,statue,shaft,cover])batch(part,finish)
 statue.add(shaft)
 return (slide,p,cam)=>{
  statue.position.x=plinth/2+length*slide
  // Looking back up the steps, cut away just the shaft if it stands
  // between the player and the lens. The plinth stays on the tracks.
  const dx=cam.position.x-p.x,dz=cam.position.z-p.z
  const u=x+statue.position.x-p.x,v=z-p.z
  const t=(dx*u+dz*v)/Math.max(.001,dx*dx+dz*dz)
  shaft.visible=cam.isOrthographicCamera||t<=0||t>1.25||
   Math.hypot(u-t*dx,v-t*dz)>1.35||p.y+1.6+(cam.position.y-p.y-1.6)*t>y+sunHeight+radius+.6
  cover.visible=slide<1
  cover.scale.x=Math.max(.001,1-slide)
 }
}
