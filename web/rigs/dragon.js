import {Bone,Group,Vector3} from 'three'
import {group} from '../../world.js'

export const dragonHeadX=-1.65
export const breathOrigin=new Vector3()
export const dragon=new Group()
export const wings=[group(dragon,-.631,.174,-.45),group(dragon,-.631,.174,.45)]

// Each segment follows the rotation of the one before it.
export const tailStep=.394
export const tail=[]
for(let j=0;j<9;j++){
 const bone=new Bone()
 if(j){
  tail[j-1].add(bone)
  bone.position.x=tailStep
 }else{
  dragon.add(bone)
  bone.position.set(-.803,-.56,0)
 }
 tail.push(bone)
}
