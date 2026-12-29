import {ranchWidth,backFence,sideEnd} from './sites.js'

// Local centres and footprints, shared by the scenery and movement.
export const gardens=[
 [],
 [['flowers',-4.35,-10.53,3.36,1.48],['bench',3.98,-11.46,3.1,1.08]],
 [['flowers',4.36,-10.65,3.2,1.5],['sandpit',-3.75,-10.28,3.6,2.6]],
 [['pear',4.24,-10.24,.92,.92],['bench',-3.67,-11.36,3.1,1.08]]
]
export function backyardBlocked(i,u,v,r,camera){
 const x=Math.abs(u)
 if(x>ranchWidth+.16+r||v> -sideEnd+.16+r||v< -backFence-.16-r)return false
 if(!camera&&(v< -backFence+.16+r||x>ranchWidth-.16-r))return true
 return gardens[i].some(([kind,a,b,w,d])=>kind==='pear'?Math.hypot(u-a,v-b)<w/2+r:
  !camera&&Math.abs(u-a)<w/2+r&&Math.abs(v-b)<d/2+r)
}
