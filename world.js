import * as T from 'three'
export const scene=new T.Scene()
export const V=T.Vector3, pi=Math.PI, {sin,cos}=Math
let seed=371
export function rand(){return (seed=seed*16807%2147483647)/2147483647}
export function group(p,x=0,y=0,z=0){
 const g=new T.Group();p.add(g);g.position.set(x,y,z);return g
}
const materials=new Map()
export function mesh(p,geo,c,x=0,y=0,z=0){
 // A temporary color or a caller-owned finish must not grow the palette forever.
 let material=c
 if(!c.isMaterial){
  const key=c.isColor?c.getHex():c
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:c,roughness:.72}))
  material=materials.get(key)
 }
 const m=new T.Mesh(geo,material)
 m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m
}
const cube=new T.BoxGeometry(), ball=new T.DodecahedronGeometry(1), gem=new T.OctahedronGeometry(1)
export const sharedPrimitives=new Set([cube,ball,gem])
export function box(p,c,x,y,z,a,b,d){let m=mesh(p,cube,c,x,y,z);m.scale.set(a,b,d);return m}
export function orb(p,c,x,y,z,a,b=a,d=a,sharp=false){let m=mesh(p,sharp?gem:ball,c,x,y,z);m.scale.set(a,b,d);return m}
export function cyl(p,c,x,y,z,r,s,h,n=8){return mesh(p,new T.CylinderGeometry(r,s,h,n),c,x,y,z)}
export function limb(p,c,a,b,r,s=r,n=7){
 const A=new V(...a),B=new V(...b),M=A.clone().lerp(B,.5)
 const m=cyl(p,c,...M,s,r,A.distanceTo(B),n)
 m.quaternion.setFromUnitVectors(new V(0,1,0),B.sub(A).normalize());return m
}
export function faces(p,c,points){
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.computeVertexNormals()
 let m=mesh(p,geo,c);m.material.side=T.DoubleSide;return m
}
