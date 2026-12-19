import {Group} from 'three'
import {group} from '../../world.js'

// The body carries the head and arms. The legs follow the hero directly.
export const hero=new Group()
export const body=group(hero),head=group(body)
export const ponytail=group(head)
export const legs=[group(hero),group(hero)]
export const arms=[group(body),group(body)]
