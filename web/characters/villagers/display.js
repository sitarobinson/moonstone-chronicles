import {MeshStandardMaterial} from 'three'
import {group,box,cyl,pi,sin,cos} from '../../../world.js'
import {batch} from '../../rendering/batch.js'

const oak=0x884528,trim=0xf1b656
const finish=new MeshStandardMaterial({vertexColors:true,roughness:.48})
// A freestanding worktop for studio clips that normally use a shop counter.
export function worktable(parent,y,z,width,depth){
 const table=group(parent,0,0,z)
 box(table,oak,0,y-.075,0,width,.15,depth)
 box(table,trim,0,y-.095,0,width+.01,.021,depth+.01)
 for(const s of [-1,1])for(const side of [-1,1]){
  const x=s*(width/2-.115),dz=side*(depth/2-.108)
  cyl(table,oak,x,y/2-.065,dz,.083,.062,y-.13,12)
  cyl(table,trim,x,.075,dz,.072,.072,.038,12)
 }
 batch(table,()=>finish)
}
// A double-sided cabinet insert. The partition hides the retiring goods
// as the empty face comes around. Both faces share the same trim.
export function turntable(parent,name,x,y,z,yaw,w,h,depth){
 const pivot=group(parent,x-depth*sin(yaw),y,z-depth*cos(yaw))
 pivot.name=name
 const frame=group(pivot)
 cyl(frame,oak,0,0,0,w*.5,w*.5,.026,32)
 cyl(frame,trim,0,.012,0,w*.49,w*.49,.009,32)
 box(frame,oak,0,h*.5,0,w,h,.048)
 for(const s of [-1,1]){
  box(frame,trim,0,h*.5+s*(h*.5-.043),0,w,.024,.054)
  box(frame,trim,s*(w*.5-.022),h*.5,0,.022,h,.056)
  box(frame,trim,0,h*.58,s*.026,.068,.068,.013).rotation.z=pi/4
 }
 batch(frame,()=>finish)
 const tray=group(pivot,0,0,depth)
 return {tray,turn(progress){
  pivot.rotation.y=yaw+pi*progress
  tray.visible=progress<1
 }}
}
