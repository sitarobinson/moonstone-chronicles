import {
 CatmullRomCurve3,Color,Float32BufferAttribute,MathUtils,MeshBasicMaterial,
 SphereGeometry,TubeGeometry,Vector3
} from 'three'
import {group,mesh} from '../../../world.js'

export const mint=0x98d8e1,ink=0x313254,peach=0xffe1cf
const cream=0xffeee4
export const globe=new SphereGeometry(1,28,18)
export const shine=new MeshBasicMaterial({color:0xfffbea})
export function oval(p,c,x,y,z,w,h,d){
 const m=mesh(p,globe,c,x,y,z)
 m.scale.set(w,h,d)
 return m
}
// Tapered curves keep the crest and tail rounded even at close range.
export function sweep(p,color,points,radii){
 const path=new CatmullRomCurve3(points.map(v=>new Vector3(...v)))
 const n=(points.length-1)*6,sections=16
 const geo=new TubeGeometry(path,n,1,sections)
 const a=geo.attributes.position
 for(let j=0;j<=n;j++){
  const o=path.getPointAt(j/n),k=Math.min(radii.length-2,Math.floor(j/6))
  const r=MathUtils.lerp(radii[k],radii[k+1],j/6-k)
  for(let l=0;l<=sections;l++){
   const i=j*(sections+1)+l
   a.setXYZ(i,o.x+(a.getX(i)-o.x)*r,o.y+(a.getY(i)-o.y)*r,o.z+(a.getZ(i)-o.z)*r)
  }
 }
 geo.computeVertexNormals()
 return mesh(p,geo,color)
}

// Paint along the curve so the colours wrap around each horn and tail.
export function plume(p,points,radii,base,tip,start){
 const m=sweep(p,base,points,radii),geo=m.geometry
 const colors=[],a=new Color(base),b=new Color(tip)
 for(let j=0;j<geo.attributes.position.count;j++){
  const t=geo.attributes.uv.getX(j)
  colors.push(...a.clone().lerp(b,MathUtils.smoothstep(t,start,1)))
 }
 geo.setAttribute('color',new Float32BufferAttribute(colors,3))
}
// A single outline from the feet through the cheeks to the crown.
// Each control point gives the half-width, height and depth of a ring.
export function roundedBody(fire,flying=false){
 const crown=fire?[[.61,1.62,.54],[.29,1.89,.28],[0,2.12,0]]:
  [[.63,1.63,.55],[.34,1.79,.31],[0,1.84,0]]
 // Round the haunches, tuck in behind the paws, then flare out at
 // cheek height. Keep the muzzle depth fixed for the mouth and eyes.
 const profile=new CatmullRomCurve3([
  [0,.081,0],[.34,.116,.34],[.525,.254,.49],[.588,.435,.56],
  [.56,.655,.54],[.6,.77,.564],[.765,.94,.646],
  [.83,1.15,.696],[.779,1.42,.657],...crown
 ].map(p=>new Vector3(...p)))
 const sides=64,rows=48,geo=new SphereGeometry(1,sides,rows)
 const vertices=geo.attributes.position,colors=[]
 const base=new Color(flying?0xa6a0d7:fire?peach:mint),low=new Color(flying?0x666da4:fire?0xffb8b9:0x78bbd0)
 const bib=new Color(fire?0xe6e6f6:cream)
 for(let j=0;j<=rows;j++){
  const {x:w,y,z:d}=profile.getPointAt(1-j/rows)
  const back=.063*(1-MathUtils.smoothstep(y,.38,.95))
  const coat=low.clone().lerp(base,MathUtils.smoothstep(y,.16,1.1))
  for(let k=0;k<=sides;k++){
   const a=k*Math.PI*2/sides,x=-w*Math.cos(a),z=d*Math.sin(a)-back
   const patch=Math.hypot(x/(fire?.33:.391),(y-.445)/.36)
   const amount=z>0?1-MathUtils.smoothstep(patch,.92,1.06):0
   const rib=fire?.5+.5*Math.cos((y-.28)*34):0
   const color=coat.clone().lerp(bib,amount).multiplyScalar(1-.13*amount*rib**4)
   vertices.setXYZ(j*(sides+1)+k,x,y,z+amount*(.024-.021*rib**3))
   colors.push(...color)
  }
 }
 geo.setAttribute('color',new Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}

// One continuous curve keeps the middle of the smile closed at every angle.
export function smile(skin,y,z,width){
 return sweep(skin,ink,[[-width,y+.008,z-.015],[-width*.5,y-.022,z-.008],
  [0,y,z],[width*.5,y-.022,z-.008],[width,y+.008,z-.015]],[.006,.014,.012,.014,.006])
}

// Keep the mouth out of the static skin so it can flip about its own
// centre. The round attack lips take over during a breath.
export function roamingFace(eyes,y,z,width){
 const look=storyEyes(eyes)
 const mouth=smile(eyes[0].parent,0,0,width)
 mouth.name='Resting mouth'
 mouth.position.set(0,y,z)
 return (f,blowing=false)=>{
  const mood=f.mood??(f.alert||f.jet?'angry':null)
  look(mood)
  mouth.visible=!blowing
  mouth.scale.y=mood==='angry'?-1:1
  return mood
 }
}

// The lids and brows are ink on the face. Keep the face's depth for the
// contact shading pass so it can't trace a second arc around each eye.
const lidInk=new MeshBasicMaterial({color:0x29233e,depthWrite:false})
export function storyEyes(eyes){
 const lids=eyes.map((eye,j)=>{
  const lid=group(eye.parent,...eye.position)
  lid.rotation.y=eye.rotation.y
  const s=j?1:-1
  const brow=sweep(lid,lidInk,[[-s*.148,.235,.068],[s*.016,.298,.026],[s*.158,.337,-.019]],[.024,.032,.009])
  const grin=sweep(lid,lidInk,[[-.15,0,.006],[0,.079,.012],[.15,0,.006]],[.009,.031,.009])
  for(const stroke of [brow,grin]){
   stroke.castShadow=stroke.receiveShadow=false
   stroke.renderOrder=1
  }
  return {lid,brow,grin,eye}
 })
 return mood=>{
  for(const {lid,brow,grin,eye} of lids){
   lid.visible=!!mood
   grin.visible=mood==='happy'
   brow.visible=!grin.visible
   eye.visible=!grin.visible
  }
 }
}
