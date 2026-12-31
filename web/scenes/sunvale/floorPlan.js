import {Color,DirectionalLight,HemisphereLight,MeshStandardMaterial,OrthographicCamera,Scene} from 'three'
import {group,box} from '../../../world.js'
import {ranchWidth as w,ranchDepth as d} from '../../gameplay/sites.js'
import {partitions,passages} from '../../gameplay/furniture.js'
import {batch} from '../../rendering/batch.js'
import {positionItem} from './household.js'

// Build this roofless view on first use. Clones share the actual batched
// furniture geometry and finishes, while previews have independent transforms.
export function createFloorPlan(model,render){
 const scene=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,.1,36)
 scene.background=new Color(0x231e39)
 camera.position.y=18
 camera.up.set(0,0,-1)
 camera.lookAt(0,0,0)
 const sun=new DirectionalLight(0xffead6,1.66)
 sun.position.set(-4,7,5)
 scene.add(sun,new HemisphereLight(0xfff7fd,0xffdfeb,1.83))
 const floor=group(scene),oak=0x6b3932,gold=0xf4bd66
 box(floor,oak,0,-.21,0,2*w+.42,.28,2*d+.42)
 for(let j=0;j<36;j++){
  const x=-w+.2+j*.4
  box(floor,[0xbd8056,0xca9261,0xc58958][j%3],x,-.06,0,.394,.12,2*d)
  for(let i=0;i<3;i++)box(floor,0x985734,x,.001,-4+i*3.33+(j%3)*.96,.394,.002,.018)
 }
 const walls=[...partitions,[0,-d,w*2,.2]]
 for(const sign of [-1,1]){
  walls.push([sign*w,0,.2,d*2],[sign*(w+.89)/2,d,w-.89,.2])
  for(const end of [-d,d])box(floor,gold,sign*w,.26,end,.28,.06,.28)
 }
 for(const [x,z,width,depth] of walls){
  box(floor,oak,x,.1,z,width+.078,.2,depth+.078)
  box(floor,0xffdeac,x,.215,z,width,.045,depth)
 }
 for(const x of passages)box(floor,gold,x,.012,-.5,1.72,.02,.17)
 box(floor,gold,0,.012,d,1.78,.02,.17)
 box(floor,0x563e63,0,.19,-.22,1.04,.1,.39)
 box(floor,gold,0,.25,-.22,.86,.04,.055)
 const finish=new MeshStandardMaterial({vertexColors:true})
 batch(floor,()=>finish)
 const pieces=group(scene)
 let current,selected,preview
 return ({left,top,width,height},placed,id,pose)=>{
  if(placed!==current||selected!==id){
   current=placed
   selected=id
   pieces.clear()
   placed.forEach((p,i)=>{
    if(!p||i===id)return
    const item=model(i).clone()
    positionItem(item,p)
    pieces.add(item)
   })
   preview=model(id).clone()
   pieces.add(preview)
  }
  positionItem(preview,pose)
  const scale=width/(w*2+.8),cx=left+width/2,cy=top+height/2
  camera.left=-cx/scale
  camera.top=cy/scale
  camera.right=(innerWidth-cx)/scale
  camera.bottom=(cy-innerHeight)/scale
  camera.updateProjectionMatrix()
  render(0,18,camera,scene)
 }
}
