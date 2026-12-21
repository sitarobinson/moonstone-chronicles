import {coinCount} from '../gameplay/coins.js'
import {
 Color,CylinderGeometry,OctahedronGeometry,ExtrudeGeometry,Float32BufferAttribute,Group,MathUtils,Mesh,MeshBasicMaterial,
 MeshStandardMaterial,Shape,TorusGeometry,Vector2
} from 'three'
import {pickupDuration} from '../gameplay/sites.js'
import {group,mesh,box,orb,pi,sin,cos} from '../../world.js'

// Separate hinge and pickup nodes. Use an arched slatted lid fitted around
// the hinge axis and repeat the clock tower's eight-point star on its lock.
export function chest(add,i){
 const body=new Group(),lid=group(body,0,.72,-.44),sun=group(body,0,.349,-.047)
 // Lean the medallion back with its lower ray resting on the lining.
 poseSunstone(sun,0)
 const bronze=0x915120,gold=0xf2ac42,light=0xffd880,dark=0x401f29
 const wood=[0x8c3726,0x993723,0xb74722,0xaa3521,0xbc4825]
 // A recessed plank floor and four walls leave the whole opening clear.
 box(body,dark,0,.068,0,1.4,.13,.85)
 for(let j=-2;j<=2;j++)box(body,j%2?0x57262a:0x652d29,j*.244,.133,0,.237,.027,.69)
 for(const s of [-1,1]){
  box(body,dark,0,.37,s*.379,1.4,.66,.094)
  box(body,dark,s*.657,.37,0,.094,.68,.68)
  for(let j=0;j<5;j++){
   const y=.087+.14*j
   box(body,wood[j],0,y,s*.406,1.43,.127,.068)
   box(body,wood[j],s*.681,y,0,.068,.127,.75)
  }
  for(const y of [.11,.677]){
   box(body,bronze,0,y,s*.409,1.492,.098,.117)
   box(body,bronze,s*.686,y,0,.12,.098,.71)
   box(body,gold,0,y+.007,s*.452,1.502,.046,.045)
   box(body,gold,s*.728,y+.007,0,.046,.046,.87)
  }
 }
 for(let j=0;j<15;j++){
  const a=j*pi/14
  box(lid,wood[j%5],0,.44*sin(a),.44+.44*cos(a),1.46,.097,.073).rotation.x=-a
  for(const s of [-1,1]){
   for(const [d,w,c] of [[.461,.16,bronze],[.48,.116,gold]]){
    box(lid,c,s*.531,d*sin(a),.44+d*cos(a),w,.114,.032).rotation.x=-a
   }
   if(j%2===1)orb(lid,light,s*.531,.502*sin(a),.44+.502*cos(a),.026)
  }
 }
 for(const s of [-1,1]){
  const end=new Shape()
  end.absarc(0,0,.42,0,pi,false)
  end.closePath()
  const cap=new ExtrudeGeometry(end,{depth:.057,bevelEnabled:false})
  mesh(lid,cap,0x702c24,s*.695-.0285,0,.44).rotation.y=pi/2
  for(const face of [-1,1]){
   box(body,bronze,s*.531,.36,face*.44,.16,.72,.04)
   box(body,gold,s*.531,.36,face*.462,.114,.72,.035)
  }
  for(let j=0;j<4;j++)orb(body,light,s*.531,.134+.146*j,.479,.027)
  for(const a of [-1,1])box(body,bronze,.625*s,.064,a*.367,.246,.135,.23)
 }
 for(const [c,z,l] of [[bronze,.49,.324],[gold,.515,.275],[dark,.532,.216],[0x32daca,.549,.14]])
  box(body,c,0,.596,z,l,l,.042).rotation.z=pi/4
 mesh(sun,new TorusGeometry(.283,.012,5,36),0xff8c17)
 for(let j=0;j<8;j++){
  const a=j*pi*.25,d=j%2?.333:.376
  orb(sun,0xffac19,d*sin(a),d*cos(a),0,.058,j%2?.064:.125,.041,true).rotation.z=-a
 }
 orb(sun,0xffed6a,0,0,0,.193,.26,.159,true)
 add('chest'+i,body);add('lid'+i,lid,'chest'+i);add('sun'+i,sun,'chest'+i,2)
}

// Use simulation time so the stone and the camera pause together.
const {smoothstep}=MathUtils
export {pickupDuration}
export const stoneLift=t=>smoothstep(t,0,.63)+.12*smoothstep(t,.93,pickupDuration)

export function poseSunstone(sun,t){
 const lift=stoneLift(t)
 const turn=smoothstep(t,.18,.94)
 const vanish=smoothstep(t,1.02,pickupDuration)
 sun.position.set(0,.349+1.36*lift,-.047+.12*lift)
 sun.rotation.set(-.85+.31*lift,2*pi*turn,.12*sin(2*pi*turn),'XYZ')
 sun.scale.setScalar((.61+.19*lift+.075*sin(pi*smoothstep(t,.78,1.05)))*(1-vanish))
}

// Rounded points and a gold bevel keep the star legible against snow and foliage.
export function hiddenStar(){
 const shape=new Shape()
 const points=Array.from({length:10},(_,j)=>{
  const a=j*pi/5,r=j%2?.397:.893
  return new Vector2(r*sin(a),r*cos(a))
 })
 points.forEach((tip,j)=>{
  const start=tip.clone().lerp(points[(j+9)%10],.12)
  const end=tip.clone().lerp(points[(j+1)%10],.12)
  if(j)shape.lineTo(start.x,start.y)
  else shape.moveTo(start.x,start.y)
  shape.quadraticCurveTo(tip.x,tip.y,end.x,end.y)
 })
 shape.closePath()
 const geo=new ExtrudeGeometry(shape,{depth:.12,curveSegments:5,bevelSegments:4,bevelSize:.074,bevelThickness:.09})
 geo.translate(0,0,-.06)
 const pos=geo.attributes.position,colors=[]
 const amber=new Color(0xff920b),lemon=new Color(0xfff77c),rim=new Color(0xb55008)
 for(let j=0;j<pos.count;j++){
  const y=pos.getY(j),z=Math.abs(pos.getZ(j))
  const color=amber.clone().lerp(lemon,smoothstep(y,-.76,.58))
  color.lerp(rim,1-smoothstep(z,.06,.147))
  colors.push(...color)
 }
 geo.setAttribute('color',new Float32BufferAttribute(colors,3))
 const star=new Mesh(geo,new MeshStandardMaterial({
  vertexColors:true,roughness:.29,metalness:.18,emissive:0x703100
 }))
 const shine=new MeshBasicMaterial({color:new Color(2,1.9,1.1)})
 for(const [x,y,size] of [[-.245,.18,.122],[-.117,.32,.056]]){
  orb(star,shine,x,y,.16,size*.24,size,.012,true)
  orb(star,shine,x,y,.16,size*.78,size*.21,.012,true)
 }
 return star
}

// Reuse the same models as the player changes regions. Only the active
// region supplies positions, so overlapping maps never share collectibles.
export function createCoins(scene){
 const coin=new Group()
 coin.name='Loose coin'
 const gold=new MeshStandardMaterial({color:0xffb925,metalness:.4,roughness:.32})
 const shine=new MeshBasicMaterial({color:0xffe189})
 const rim=new Mesh(new CylinderGeometry(.217,.217,.072,32),gold)
 rim.rotation.x=pi/2
 coin.add(rim)
 const band=new TorusGeometry(.184,.017,8,32),gem=new OctahedronGeometry(.131)
 for(const side of [-1,1]){
  const border=new Mesh(band,shine),star=new Mesh(gem,shine)
  border.position.z=side*.039
  star.position.z=side*.043
  star.scale.set(.7,1,.34)
  coin.add(star,border)
 }
 const models=Array.from({length:coinCount},()=>coin.clone())
 scene.add(...models)
 return (g,camera)=>{
  const spots=g.pickups
  models.forEach((model,i)=>{
   const p=spots[i]
   model.visible=!!p&&!p.taken&&!g.upstairs&&(!camera.isOrthographicCamera||g.reaches.discovered(p))
   if(!model.visible)return
   model.position.copy(p)
   model.position.y+=.62+.09*sin(g.t*2+i)
   model.rotation.y=g.t*1.9+i
  })
 }
}
