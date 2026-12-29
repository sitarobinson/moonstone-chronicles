// Collapse sculpted pieces into one draw per finish, in their joint's local
// space. Keep source triangles indexed and transform normals separately.
import {BufferAttribute,BufferGeometry,LOD,Matrix3,Matrix4,Mesh,SphereGeometry,Vector3} from 'three'
import {surfaceCoordinates} from './grain.js'

const round=new SphereGeometry(1,14,9)

// Distant berries, buttons and similar rounded details can cover fewer
// pixels than they contain triangles. Skip alternate rings on full spheres
// while retaining the same UVs, colours, normals, seam and poles.
const sparseRings=new Map()
function distantSphere(g,transform){
 if(g.type!=='SphereGeometry')return
 const {widthSegments:w,heightSegments:h,radius,thetaLength,phiLength}=g.parameters
 if(radius*transform.getMaxScaleOnAxis()>.32||thetaLength!==Math.PI||phiLength!==2*Math.PI||w<14||h<8)return
 const key=w+','+h
 if(sparseRings.has(key))return sparseRings.get(key)
 const indices=[]
 for(let y=0;y<h;y+=2){
  const next=Math.min(y+2,h)
  for(let x=0;x<w;x+=2){
   const right=Math.min(x+2,w)
   const top=y*(w+1),bottom=next*(w+1)
   if(y)indices.push(top+right,top+x,bottom+right)
   if(next<h)indices.push(top+x,bottom+x,bottom+right)
  }
 }
 sparseRings.set(key,indices)
 return indices
}

export function batch(root,finish,atlas=false,detailDistance=0){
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
  const distant=detailDistance?new indices.constructor(m):null
  let base=0,cursor=0,far=0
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
   const start=cursor
   for(let i=0;i<(index?.count??a.position.count);i++)indices[cursor++]=base+(index?index.getX(i):i)
   if(distant){
    const rings=distantSphere(part.geometry,transform)
    if(rings)for(const i of rings)distant[far++]=base+i
    else{
     distant.set(indices.subarray(start,cursor),far)
     far+=cursor-start
    }
   }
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
  if(!distant||m-far<3000){
   root.add(mesh)
   continue
  }
  const coarse=new BufferGeometry()
  for(const key in shape.attributes)coarse.setAttribute(key,shape.attributes[key])
  coarse.setIndex(new BufferAttribute(distant.slice(0,far),1))
  coarse.boundingSphere=shape.boundingSphere.clone()
  const detail=new LOD(),farMesh=new Mesh(coarse,material)
  farMesh.castShadow=mesh.castShadow
  farMesh.receiveShadow=mesh.receiveShadow
  farMesh.visible=false
  // Measure from the nearest edge so walking up to a window or a tree
  // restores full detail before small objects occupy the foreground.
  detail.position.copy(shape.boundingSphere.center)
  mesh.position.copy(detail.position).negate()
  farMesh.position.copy(mesh.position)
  detail.addLevel(mesh,0)
  detail.addLevel(farMesh,detailDistance+shape.boundingSphere.radius,.10)
  root.add(detail)
 }
 return root
}
