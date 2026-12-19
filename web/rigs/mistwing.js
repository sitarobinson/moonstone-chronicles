import {Group,Vector3} from 'three'
import {group} from '../../world.js'

export function createMistwingRig(){
 const root=new Group()
 const body=group(root),skin=group(body),tail=group(body,0,.34,-.34)
 const wings=[],eyes=[],paws=[],arms=[]
 for(const s of [-1,1]){
  wings.push(group(body,s*.49,.77,-.32))
  const eye=group(body,s*.397,1.17,.606)
  eye.rotation.y=s*.48
  eye.rotation.z=-s*.25
  eyes.push(eye)
  const paw=group(body)
  paw.name=s<0?'Left flight paw':'Right flight paw'
  paws.push(paw)
  arms.push({side:s,shoulder:new Vector3(s*.395,.794,.296),elbow:new Vector3(),wrist:paw.position})
 }
 return {root,body,skin,tail,wings,eyes,paws,arms}
}
