import {crossesCoin} from './coins.js'
import {clearing} from './sites.js'

// The open lid extends behind the box. Leave another metre for Toto's
// ears and nose when he leans into a sniff, even before the lid moves.
export const chestSpace={x:clearing.x,z:clearing.z-.22,r:1.96}
export function nearChest(x,z){
 return (x-chestSpace.x)**2+(z-chestSpace.z)**2<chestSpace.r**2
}

// Search once per visit. A clear path back to the heroine is as important
// as getting to the flower. Never head through a door, even if it's open.
function clear(g,chests,from,x,z,avoidHero){
 const count=Math.ceil(Math.hypot(x-from.x,z-from.z)/.15)
 // A blocked following position can leave Toto unusually close to her.
 // Allow him to step away, while keeping clear on subsequent approaches.
 const radius=avoidHero?Math.min(.96,.86*Math.hypot(from.x-g.pos.x,from.z-g.pos.z)):0
 for(let i=1;i<=count;i++){
  const u=from.x+(x-from.x)*i/count,v=from.z+(z-from.z)*i/count
  if(g.solid(u,v,i===1?.22:.27,true))return false
  // Only Toto walks the outward route. The traveler can stand closer.
  if(avoidHero&&nearChest(u,v)||crossesCoin(g.pickups,from,u,v))return false
  if(Math.hypot(u-g.pos.x,v-g.pos.z)<radius)return false
  for(const c of chests){
   const gap=Math.hypot(u-c.x,v-c.z)
   if(gap<.82&&gap<Math.hypot(from.x-c.x,from.z-c.z))return false
  }
 }
 return true
}

export function chooseScent(g,chests,ground){
 const {pet,pos,yaw,visits}=g
 const angle=yaw+.23+2.4*visits
 const aimX=pos.x+3.21*Math.cos(angle),aimZ=pos.z+3.21*Math.sin(angle)
 const nearby=g.flowers.filter(p=>Math.abs(p.x-pos.x)<5.6&&Math.abs(p.z-pos.z)<5.6)
 let best=null,score=Infinity
 function consider(a,b,y){
  const dx=a-pet.x,dz=b-pet.z,length=Math.hypot(dx,dz)
  if(length<1.8||length>5.6)return
  // Stop a muzzle's length short of the blossom, accounting for the slope.
  const x=a-.92*dx/length,z=b-.92*dz/length
  const radius=Math.hypot(x-pos.x,z-pos.z)
  if(radius<1.55||radius>3.86)return
  const level=ground(x,z),height=y===undefined?.2:y-level
  if(height<.18||height>.57)return
  let rank=Math.hypot(x-aimX,z-aimZ)+.22*length+3*Math.abs(height-.30)
  if(rank>=score)return
  // Favor the edges of a patch so taller flowers don't hide his face.
  if(y!==undefined)for(const p of nearby){
   if(p.y>level+.32&&(p.x-a)**2+(p.z-b)**2<.75**2)rank+=.24
  }
  if(rank>=score||!clear(g,chests,pet,x,z,true)||!clear(g,chests,pos,x,z,false))return
  best={x,z,height,yaw:Math.atan2(-dx,-dz),started:g.t,arrived:0}
  score=rank
 }
 for(const {x,y,z} of nearby)consider(x,z,y)
 // Bare stretches of cobbles, hillsides and the edges of the village.
 if(!best)for(let i=0;i<16;i++){
  const a=angle+i*2.4,r=i%2?2.7:3.68
  consider(pos.x+r*Math.cos(a),pos.z+r*Math.sin(a))
 }
 return best
}
