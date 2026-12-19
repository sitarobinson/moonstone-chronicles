import {MeshBasicMaterial,MeshStandardMaterial} from 'three'
import {batch} from '../rendering/batch.js'

export const paint=new MeshStandardMaterial({vertexColors:true})
const glow=new MeshBasicMaterial({vertexColors:true})
export const bake=g=>batch(g,m=>m.material.isMeshBasicMaterial?glow:paint)
export const lamp=c=>new MeshBasicMaterial({color:c})
export const moon=lamp(0x47ffed),fire=lamp(0xff622f),star=lamp(0xffed8b)
