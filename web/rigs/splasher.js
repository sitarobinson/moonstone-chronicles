import {Group} from 'three'
import {group} from '../../world.js'

// Splasher and Ember share the same stride. Ember's nine plumes sway separately.
export function createSplasherRig(fire=false){
 const root=new Group()
 const body=group(root),skin=group(body),tail=group(body)
 if(fire)tail.position.set(0,.46,-.31)
 const tails=fire?Array.from({length:9},()=>group(tail)):[]
 const eyes=[],paws=[],feet=[]
 for(const s of [-1,1]){
  feet.push(group(root,(fire?.238:.294)*s,.135,.094))
  paws.push(group(body,.436*s,.756,.292))
  const eye=group(body,s*.4,1.164,.605)
  eye.rotation.y=.44*s
  eyes.push(eye)
 }
 const lips=group(body,0,1.024,.685)
 return {root,body,skin,tail,tails,eyes,paws,feet,lips}
}
