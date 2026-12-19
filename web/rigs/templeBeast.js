import {Group} from 'three'
import {group} from '../../world.js'

// Rivals, guardians and the Orchid Wisp share a breathing body and planted feet.
export function createTempleBeastRig({width,height,winged,fluffy,armored}){
 const root=new Group()
 const body=group(root),skin=group(body),tail=group(body,0,-.68,-.417)
 body.name='Breath'
 tail.name='Tail'
 const fan={},eyes=[],arms=[],feet=[]
 for(const s of [-1,1]){
  fan[s]=group(body,s*.53,winged?-.032:-.041,winged?-.4:-.067)
  fan[s].name=winged?'Wing':'Mantle'
  const eye=group(body,s*.386,.145,.662)
  eye.rotation.y=s*.37
  eyes.push(eye)
  feet.push(group(root,s*width*(fluffy?.371:.319),-1.05*height,.071))
  arms.push(group(body,s*(fluffy?.589:.529),-.352,armored?.408:.293))
 }
 return {root,body,skin,tail,fan,eyes,arms,feet}
}
