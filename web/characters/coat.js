import {Color,MeshPhysicalMaterial} from 'three'
import {coatFields,pigment} from './character.js'

// The sculpt blends these three weights into each vertex. Keep an untouched
// copy after batching so changing a swatch never rebuilds the animated rig.
export const baseFur=new Color(1,0,0),marking=new Color(0,1,0),blush=new Color(0,0,1)
export const furFinish=new MeshPhysicalMaterial({
 vertexColors:true,roughness:.71,sheen:.51,sheenColor:0xf9dcb1,sheenRoughness:.72
})
export function coatDye(root,design){
 const {pattern,base,marks}=coatFields[design.pet]
 const cheek=new Color(design.pet?0xff8e99:0xff8a68)
 const patches=[]
 root.traverse(m=>{
  if(m.material!==furFinish)return
  const color=m.geometry.attributes.color
  patches.push({color,weights:color.array.slice()})
 })
 let last
 return next=>{
  if(last&&last[pattern]===next[pattern]&&last[base]===next[base]&&last[marks]===next[marks])return
  last=next
  const main=new Color(pigment(next,base))
  const accent=next[pattern]?new Color(pigment(next,marks)):main
  for(const {color,weights} of patches){
   for(let i=0;i<weights.length;i+=3){
    const a=weights[i],b=weights[i+1],c=weights[i+2]
    color.setXYZ(i/3,a*main.r+b*accent.r+c*cheek.r,a*main.g+b*accent.g+c*cheek.g,a*main.b+b*accent.b+c*cheek.b)
   }
   color.needsUpdate=true
  }
 }
}
