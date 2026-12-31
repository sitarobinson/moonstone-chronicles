import {Box3,Ray,Vector3} from 'three'
import {clockSite,court,sites,lane,grove,cottageTrees,ranchDepth,ranchWidth,porchDepth,porchWidth,overhang,roofRun,floor,height} from './sites.js'
import {fruitTrees} from './neighbors.js'
import {awning,statueSlide} from './sunstones.js'
import {positionAt} from './patrol.js'

// Only solid cover counts. Use the village layout even when the camera
// has cut away a wall, and let a high pass clear a low roof or a crate.
function bounds(x,z,halfX,halfZ,bottom,top,box=new Box3()){
 box.min.set(x-halfX,bottom,z-halfZ)
 box.max.set(x+halfX,top,z+halfZ)
 return box
}
const cover=[]
for(const [x,z,,,,width=1] of [...sites,lane[0]]){
 const y=floor(x,z)
 cover.push(bounds(x,z,3,3.6*width,y-.5,y+4),
  bounds(x,z,overhang,roofRun*width,y+4,y+4.28),
  bounds(x,z,overhang,2*width,y+4,y+5.5),
  bounds(x,z,overhang,.78*width,y+5.5,y+6.8))
}
function cottage([x,z]){
 const y=floor(x,z),porch=x-Math.sign(x)*(ranchDepth+porchDepth/2)
 return [bounds(x,z,ranchDepth,ranchWidth,y-.5,y+5),
  bounds(porch,z,porchDepth/2,porchWidth,y+3,y+3.35)]
}
cover.push(...lane.slice(2).flatMap(cottage))
cover.push(bounds(clockSite.x,clockSite.z,2.26,2.24,-3,13),
 bounds(awning.x,awning.z,awning.w/2,awning.d/2,awning.y-.18,awning.y))

function trunk([x,z]){
 const y=height(x,z)
 return bounds(x,z,.46,.46,y-.4,y+4)
}
cover.push(...grove.map(trunk),...fruitTrees.map(trunk))
const westTrees=cottageTrees.map(trunk),westHome=cottage(lane[1])
const ray=new Ray(),hit=new Vector3(),obstacle=new Box3()

// Stop at the target. A wall farther down the same line is behind it.
export function blockedBreath(g,time,point,lift=0){
 positionAt(time,ray.origin)
 ray.direction.copy(point).sub(ray.origin)
 ray.direction.y+=lift
 const range=ray.direction.lengthSq()
 ray.direction.normalize()
 const blocks=box=>ray.intersectBox(box,hit)&&hit.distanceToSquared(ray.origin)<range
 if(cover.some(blocks)||(g.cottageStarted?westHome:westTrees).some(blocks))return true
 const x=court.x+court.plinth/2+court.length*statueSlide(g)
 if(blocks(bounds(x,court.z,.68,.68,court.y,8,obstacle)))return true
 for(const box of g.crates){
  if(blocks(bounds(box.x,box.z,box.w/2,box.d/2,box.y-box.h,box.y,obstacle)))return true
 }
 return false
}
