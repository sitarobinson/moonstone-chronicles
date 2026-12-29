import {Vector3} from 'three'
import {height} from './sites.js'
import {origin,summit} from './reaches.js'

// One coin per group of alternatives, in each region's local coordinates.
// Sunvale comes first to preserve the five pickup flags from older saves.
export const coinSites=[
 [[-5,19],[-3,22]],[[3,8],[5,11]],[[-5,-1],[-5,2]],
 [[5,-12],[4,-13]],[[-7,-18],[-6,-18]]
]

export const coinRoutes=[
 coinSites,
 [ // Gloamwood
  [[-13,18],[-17,15],[-9,18]],[[17,13],[10,18],[17,9]],
  [[-17,-1],[-10,-1],[-19,-5]],[[7,-6],[13,-6],[17,-4]]
 ],
 [ // Orchid Wilds
  [[-9,19],[-17,13],[-14,19]],[[7,14],[16,19],[11,19]],
  [[-14,0],[-7,-1],[-6,6]],[[6,-8],[3,-7],[6,-14]]
 ],
 [ // Cloudspire
  [[-8,15],[-18,10],[-15,15]],[[8,15],[17,12],[14,15]],
  [[-12,3],[-6,-2],[-17,1]],[[-17,-16],[-11,-18],[-14,-18]]
 ]
]
export const coinCount=Math.max(...coinRoutes.map(row=>row.length))

export function scatterCoins(taken,choices){
 let index=0
 return coinRoutes.map((groups,area)=>groups.map(options=>{
  const saved=choices?.[index]
  const choice=Number.isInteger(saved)&&saved>=0&&saved<options.length?saved:Math.floor(Math.random()*options.length)
  const [x,z]=options[choice]
  const y=area===3?summit(z):area?0:height(x,z)
  const coin=new Vector3(area?origin+x:x,y,z)
  coin.choice=choice
  coin.taken=!!taken?.[index]
  index++
  return coin
 }))
}

// The visible coin and the companion's nose both extend beyond their
// centres. A pet spawned inside this gap can still walk out of it.
export const coinSpace=1.04
export function crossesCoin(spots,from,x,z){
 for(let i=0;i<spots.length;i++){
  const c=spots[i]
  if(c.taken)continue
  const d=(x-c.x)**2+(z-c.z)**2
  if(d<coinSpace**2&&d<(from.x-c.x)**2+(from.z-c.z)**2)return true
 }
 return false
}
