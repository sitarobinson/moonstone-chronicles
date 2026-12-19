import {BufferGeometry,Float32BufferAttribute} from 'three'
import {mesh,V} from '../../world.js'

// Round a closed quad surface with Catmull-Clark subdivision. Adjacent
// patches share both the new edge points and the final shading normals.
function smooth({points,faces}){
 const next=points.map(()=>new V()),count=points.map(()=>0),edges=new Map(),quads=[]
 for(const face of faces){
  const center=new V()
  for(const i of face)center.add(points[i])
  const middle=next.push(center.multiplyScalar(.25))-1
  const sides=face.map((a,j)=>{
   const b=face[(j+1)%4],key=Math.min(a,b)*points.length+Math.max(a,b)
   if(!edges.has(key))edges.set(key,next.push(points[a].clone().add(points[b]).multiplyScalar(.25))-1)
   const edge=edges.get(key)
   next[edge].addScaledVector(center,.25)
   next[a].add(points[b]).add(center)
   count[a]++
   return edge
  })
  face.forEach((v,j)=>quads.push([v,sides[j],middle,sides[(j+3)%4]]))
 }
 points.forEach((v,i)=>{
  const n=count[i]
  next[i].addScaledVector(v,n*(n-2)).multiplyScalar(1/(n*n))
 })
 return {points:next,faces:quads}
}

// Sections from the wrist to the fingertips. The three poses share the
// same surface, so the fingers can curl without opening seams at the palm.
const curls=[
 [[.05,-.066,.55],[0,-.102,1.54],[-.055,-.078,2.44],[-.076,-.018,3.04]],
 [[.025,-.068,0],[.025,-.116,0],[.024,-.158,.04],[.023,-.178,.06]],
 [[.068,-.065,-.19],[.08,-.11,.12],[.068,-.154,.55],[.026,-.185,1.08]]
]
function sculpt(side,pose){
 const resting=pose===1
 const points=[],faces=[]
 function section(x,z,angle,thickness,width,y=0,steps=8){
  const row=[[],[]],c=Math.cos(angle),s=Math.sin(angle)
  for(let j=0;j<=steps;j++){
   const v=2*j/steps-1
   const radius=thickness*(1-.26*v*v-.22*v**4)
   for(let k=0;k<2;k++){
    const r=k?radius:-radius
    row[k].push(points.push(new V(side*(x+r*c),y+width*v,z-r*s))-1)
   }
  }
  return row
 }
 function join([a,b],[c,d],thumb=false){
  const end=a.length-1
  for(let i=0;i<end;i++){
   faces.push([b[i],d[i],d[i+1],b[i+1]])
   if(!thumb||i<5)faces.push([a[i],a[i+1],c[i+1],c[i]])
  }
  faces.push([a[0],c[0],d[0],b[0]],[a[end],b[end],d[end],c[end]])
 }
 function cap([a,b]){
  for(let i=1;i<a.length;i++)faces.push([a[i-1],a[i],b[i],b[i-1]])
 }
 const wrist=section(0,.122,0,.042,.062)
 const base=resting?section(.01,.077,0,.061,.08):section(0,.077,0,.078,.086)
 const palm=section(resting?.018:.033,.014,0,resting?.052:.07,.11)
 const knuckleX=resting?.025:.053
 const knuckles=section(knuckleX,-.025,0,.046,.106)
 cap([wrist[1],wrist[0]])
 join(wrist,base)
 join(base,palm,true)
 join(palm,knuckles)
 // Each finger starts on two adjacent palm faces. Sharing the boundary
 // vertices lets the grooves taper off without a seam across the hand.
 for(let j=0;j<4;j++){
  let row=knuckles.map(edge=>edge.slice(2*j,2*j+3))
  const y=(j-1.5)*.05,length=[.8,.96,1,.92][j]
  curls[pose].forEach(([x,z,angle],i)=>{
   const reach=1-(1-length)*(i+1)/4
   const tip=resting&&i===3
   const next=section(knuckleX+(x-knuckleX)*reach,-.025+(z+.025)*reach,angle,
    tip?.018:.038-.003*i,tip?.015:.028-i*.001,y*(1-.014*i),2)
   join(row,next)
   row=next
  })
  cap(row)
 }
 // Grow the thumb out of the opening on the inner side of the palm.
 const root=[base[0].slice(5),palm[0].slice(5)]
 // A free thumb lies alongside the index finger. It only opposes the
 // fingers when the hand closes around a handle or supports a page.
 const pad=resting?section(-.025,.042,.71,.044,.046,.077,3):section(-.086,.044,1.05,.049,.052,.064,3)
 const thumb=resting?section(-.009,-.024,-.16,.039,.044,.117,3):section(-.091,-.008,.12,.042,.046,.066,3)
 const end=resting?section(.002,-.093,-.12,.022,.025,.128,3):
  section(pose===2?-.076:-.055,pose===2?-.096:-.067,-.49,.026,.031,.067,3)
 join(root,pad)
 join(pad,thumb)
 join(thumb,end)
 cap(end)
 const surface=smooth(smooth({points,faces}))
 const geo=new BufferGeometry()
 geo.setAttribute('position',new Float32BufferAttribute(surface.points.flatMap(p=>p.toArray()),3))
 geo.setIndex(surface.faces.flatMap(([a,b,c,d])=>side>0?[a,b,c,a,c,d]:[a,c,b,a,d,c]))
 geo.computeVertexNormals()
 return geo
}

const shapes=new Map()
export function modelHand(parent,side,tone=0xdab6ea){
 if(!shapes.has(side)){
  const [closed,...poses]=curls.map((_,i)=>sculpt(side,i))
  for(const key of ['position','normal'])closed.morphAttributes[key]=poses.map(g=>g.attributes[key])
  shapes.set(side,closed)
 }
 return mesh(parent,shapes.get(side),tone)
}
export function poseHand(hand,relax,open=0){
 hand.morphTargetInfluences[0]=relax*(1-open)
 hand.morphTargetInfluences[1]=open
}
