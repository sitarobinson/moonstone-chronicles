import {Group} from 'three'
import {group} from '../../world.js'

export const dragon=new Group()
export const wings=[group(dragon,0,.45,-.5),group(dragon,0,.45,.5)]

// Each segment follows the rotation of the one before it.
export const tail=[]
for(let j=0;j<9;j++)tail.push(group(j?tail[j-1]:dragon,j?.59:1.13))
