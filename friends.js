import {group,scene} from './world.js'
export const toto=group(scene),pup=group(toto)
export const muzzle=group(pup,0,.677,-.23),wag=group(pup,0,.437,.394),paws=[]
toto.name='Toto'
for(const x of [-.17,.17])for(const z of [-.16,.31]){
 paws.push(group(toto,x,.15,z))
}
