import {Group} from 'three'
import {group} from '../../world.js'

// The cap turns with the whole creature while the body tucks underneath.
export function createBramblecapRig(){
 const root=new Group()
 const pivot=group(root),body=group(pivot),skin=group(body),cap=group(pivot)
 const feet=[],paws=[],eyes=[]
 for(const s of [-1,1]){
  const eye=group(body,s*.374,.103,.752)
  eye.rotation.y=s*.39
  eye.rotation.z=-s*.16
  eyes.push(eye)
  paws.push(group(body,s*.328,-.275,.446))
  feet.push(group(body,s*.218,-.784,.15))
 }
 return {root,pivot,body,skin,cap,feet,paws,eyes}
}
