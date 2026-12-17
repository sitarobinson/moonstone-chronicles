// Rigid animation pivots are shared by the Three.js scene and the offline exporter.
import {scene,group} from './world.js'

export const hero=group(scene),body=group(hero),head=group(body)
export const pack=group(body),scarf=group(head)
export const legs=[group(hero),group(hero)],arms=[group(body),group(body)]
export const dragon=group(scene),wings=[group(dragon,0,.45,-.5),group(dragon,0,.45,.5)]
export const tail=[]
for(let j=0;j<9;j++)tail.push(group(j?tail[j-1]:dragon,j?.59:1.13))
