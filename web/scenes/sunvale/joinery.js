import {Color} from 'three'
import {orb,box,cyl,pi,group} from '../../../world.js'

// The finish changes wood, trim, upholstery and the silhouette of each set.
// Keep the detailing above the feet so all finishes fit the same floor plan.
const gold=0xffd572
const woods={
 Sunpetal:{dark:0x692e27,oak:0xae5e32,pine:0xe99b58},
 Starlight:{dark:0x281d44,oak:0x4b365e,pine:0x735082},
 Harbor:{dark:0x325267,oak:0xd6c5a1,pine:0xffefd3}
}
export function joinery({style,paint}){
 const tint=new Color(paint).lerp(new Color(0xfff2d4),.42).getHex()
 const sun=style==='Sunpetal',star=style==='Starlight'
 // Place a carved flower, a compass star or paired sailor stripes on a panel.
 function inlay(parent,x,y,z,size,flat=false){
  const g=group(parent,x,y,z)
  if(flat)g.rotation.x=-pi/2
  g.scale.setScalar(size)
  if(sun){
   for(let j=0;j<6;j++){
    const petal=group(g)
    petal.rotation.z=j*pi/3
    orb(petal,0xfff1ce,0,.58,0,.24,.42,.085)
   }
   orb(g,gold,0,0,.028,.33,.33,.12)
  }else if(star){
   for(let j=0;j<4;j++){
    const point=box(g,gold,0,0,0,.18,j%2?1.31:2,.074)
    point.rotation.z=j*pi/4
   }
   orb(g,0xfff3dc,0,0,.048,.28,.28,.095)
  }else{
   for(const s of [-1,1])box(g,0xfff9e4,0,s*.29,0,1.95,.22,.056)
   box(g,0x315578,0,0,.048,.61,.61,.077).rotation.z=pi/4
  }
 }
 function crown(g,width,y,z){
  if(sun){
   for(const s of [-1,0,1])orb(g,paint,s*width*.28,y,z,width*.207,s?.16:.25,.096)
  }else if(star){
   for(const s of [-1,1]){
    cyl(g,gold,s*width*.43,y,z,.044,.044,.29)
    orb(g,gold,s*width*.43,y+.16,z,.079)
   }
   box(g,paint,0,y,z,width*.84,.18,.115)
  }else{
   for(const s of [-1,1])box(g,s<0?paint:tint,0,y+.077*s,z,width,.15,.142)
  }
 }
 return {...woods[style],sun,star,paint,tint,inlay,crown}
}
