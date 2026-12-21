import {TorusGeometry} from 'three'
import {box,cyl,group,mesh,orb} from '../../world.js'
import {crossings,gateShrubs,approachLength} from '../gameplay/crossings.js'
import {origin,trailheads} from '../gameplay/reaches.js'
import {bake,moon,star} from './materials.js'

const {cos,sin,PI}=Math
const gold=0xffc45a,night=0x242043,stone=0x485884

// The hinges sit on the town side of the piers, clear of the bridge rails.
// Bake each leaf on its own so its bars, crest and hardware travel together.
function leaf(frame,side,glint){
 const door=group(frame,side*1.55,0,.54)
 const center=-side*.775
 for(let j=0;j<5;j++){
  const x=-side*(.07+j*.35),h=3.37+.56*j/4
  box(door,night,x,h/2+.06,0,.091,h-.12,.105)
  cyl(door,gold,x,h,0,.083,.083,.12,8)
  orb(door,gold,x,h+.16,0,.107,.21,.107,true)
  if(j===0||j===4)box(door,gold,x,h/2,.062,.034,h-.18,.035)
 }
 for(const y of [.41,3.13]){
  box(door,night,center,y,0,1.53,.21,.18)
  box(door,gold,center,y,.094,1.53,.054,.038)
  cyl(door,gold,0,y,0,.131,.131,.38,12)
  for(let j=1;j<5;j++)orb(door,gold,-side*(.07+j*.35),y,.128,.052)
 }
 for(const y of [1.18,2.39]){
  box(door,gold,center,y,.08,1.42,.064,.07)
  box(door,gold,center,y,.09,.32,.32,.08).rotation.z=PI/4
 }
 const crest=group(door,center,1.79,.13)
 cyl(crest,stone,0,0,0,.5,.5,.143,32).rotation.x=PI/2
 mesh(crest,new TorusGeometry(.48,.047,8,32),gold,0,0,.074)
 for(let j=0;j<4;j++){
  const a=j*PI/2
  orb(crest,gold,.28*sin(a),.28*cos(a),.088,.076,.17,.063,true).rotation.z=-a
 }
 orb(crest,glint,0,0,.124,.145,.231,.094,true)
 return bake(door)
}

// A short lantern-lined deck shows where the path continues beyond the wall.
export function trailGate(parent,i){
 const v=trailheads[i]
 if(!v)return
 const x=v.x-(i?origin:0),deck=group(parent,x,v.y,v.z)
 for(let j=0;j<=Math.ceil(approachLength/.45);j++){
  const z=-.45*j
  box(deck,j%2?0x975746:0x78483e,0,-.07,z,3.26,.21,.44)
  for(const s of [-1,1]){
   box(deck,gold,s*1.34,.042,z,.075,.016,.075)
   if(j%5===2){
    cyl(deck,night,s*1.58,.48,z,.112,.15,1.25,8)
    cyl(deck,gold,s*1.58,1.08,z,.16,.16,.13,8)
    orb(deck,i===2?moon:star,s*1.58,1.36,z,.15,.26,.15,true)
   }
  }
 }
 for(const s of [-1,1]){
  box(deck,night,s*1.58,.76,-approachLength/2,.14,.15,approachLength)
 }
 for(const {x,z,w,h,d} of gateShrubs)orb(deck,crossings[i].turf,x,.2,z,w,h,d)
 bake(deck)

 const frame=group(parent,x,v.y,v.z)
 frame.name=crossings[i].name+' gate'
 const glint=i===0?star:moon
 for(const s of [-1,1]){
  for(let j=0;j<7;j++)box(frame,j%2?stone:night,s*2,.32+j*.62,0,.86,.61,.96)
  for(const h of [.22,3.96])box(frame,gold,s*2,h,0,1.05,.18,1.15)
  orb(frame,glint,s*2,4.72,0,.38,.75,.38,true)
 }
 bake(frame)
 const left=leaf(frame,-1,glint),right=leaf(frame,1,glint)
 return amount=>{
  left.rotation.y=-1.84*amount
  right.rotation.y=1.84*amount
 }
}
