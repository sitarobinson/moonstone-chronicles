// Small shapes shared by the villagers' clothes, faces and hair.
import {LatheGeometry,SphereGeometry,Vector2} from 'three'
import {mesh} from '../../../world.js'

const sphere=new SphereGeometry(1,22,16)
export function puff(p,c,x,y,z,w,h=w,d=w){
 const m=mesh(p,sphere,c,x,y,z)
 m.scale.set(w,h,d)
 return m
}
export function tailored(parent,color,profile,depth=1){
 const curve=profile.map(p=>new Vector2(...p))
 mesh(parent,new LatheGeometry(curve,24),color).scale.z=depth
}
