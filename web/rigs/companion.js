import {Group} from 'three'
import {group} from '../../world.js'

// Toto uses the same joints for the dog and cat. The paws can stay
// planted while the body leans forward to sniff.
export const toto=new Group()
toto.name='Toto'
export const companionBody=group(toto)
export const muzzle=group(companionBody,0,.677,-.23)
export const wag=group(companionBody,0,.437,.394)
export const paws=[]
for(const x of [-.17,.17])for(const z of [-.16,.31]){
 paws.push(group(toto,x,.15,z))
}
