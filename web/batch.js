// Collapse sculpted pieces into one draw per finish, in their joint's local
// space. Keep source triangles indexed and transform normals separately.
import {BufferAttribute,BufferGeometry,Matrix3,Matrix4,Mesh,SphereGeometry,Vector3} from 'three'
import {surfaceCoordinates} from './grain.js'

const round=new SphereGeometry(1,14,9)
export function batch(root,finish,atlas=false){
 root.updateWorldMatrix(true,true)
 const inverse=root.matrixWorld.clone().invert(), buckets=new Map()
 root.traverse(part=>{
  if(!part.isMesh||part===root)return
  const material=finish?finish(part):part.material
  if(!buckets.has(material))buckets.set(material,[])
  if(part.geometry.type==='DodecahedronGeometry')part.geometry=round
  buckets.get(material).push(part)
 })
 root.clear()
 for(const [material,parts] of buckets){
  let n=0,m=0
  for(const part of parts){
   const g=part.geometry
   n+=g.attributes.position.count
   m+=g.index?.count??g.attributes.position.count
  }
  const positions=new Float32Array(3*n),normals=new Float32Array(3*n),colors=new Float32Array(3*n)
  const indices=n>65534?new Uint32Array(m):new Uint16Array(m)
  const uv=atlas?new Uint16Array(n*2):material.map?new Float32Array(n*2):null
  const transform=new Matrix4(),normal=new Matrix3(),v=new Vector3()
  let base=0,cursor=0
  for(const part of parts){
   const {attributes:a,index}=part.geometry
   transform.multiplyMatrices(inverse,part.matrixWorld)
   normal.getNormalMatrix(transform)
   if(atlas)uv.set(surfaceCoordinates(part,base,root.name.startsWith('door')).coords,base*2)
   else if(uv&&a.uv)uv.set(a.uv.array,base*2)
   for(let i=0;i<a.position.count;i++){
    const at=3*(base+i)
    v.fromBufferAttribute(a.position,i).applyMatrix4(transform).toArray(positions,at)
    v.fromBufferAttribute(a.normal,i).applyMatrix3(normal).normalize().toArray(normals,at)
    if(a.color)v.fromBufferAttribute(a.color,i).toArray(colors,at)
    else part.material.color.toArray(colors,at)
   }
   for(let i=0;i<(index?.count??a.position.count);i++)indices[cursor++]=base+(index?index.getX(i):i)
   base+=a.position.count
  }
  const shape=new BufferGeometry()
  shape.setIndex(new BufferAttribute(indices,1))
  shape.setAttribute('position',new BufferAttribute(positions,3))
  shape.setAttribute('normal',new BufferAttribute(normals,3))
  shape.setAttribute('color',new BufferAttribute(colors,3))
  if(uv)shape.setAttribute('uv',new BufferAttribute(uv,2,atlas))
  shape.computeBoundingSphere()
  const mesh=new Mesh(shape,material)
  mesh.castShadow=mesh.receiveShadow=!material.isMeshBasicMaterial
  root.add(mesh)
 }
 return root
}
