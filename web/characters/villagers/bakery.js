import {
 Color,DoubleSide,LatheGeometry,MathUtils,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,
 PointLight,SphereGeometry,TorusGeometry,Vector2,Vector3
} from 'three'
import {group,box,cyl,mesh,limb} from '../../../world.js'
import {bakeCycle} from '../../gameplay/neighbors.js'
import {turntable,worktable} from './display.js'
import {batch} from '../../rendering/batch.js'

const {sin,cos,PI}=Math
const wood=0xae5832,honey=0xf4ae56,flour=0xffebc2,iron=0x434460
const finish=new MeshStandardMaterial({vertexColors:true,roughness:.51})
const bake=g=>batch(g,()=>finish)
const up=new Vector3(0,1,0)
const ease=(t,a,b)=>MathUtils.smoothstep(t,a,b)
const sphere=new SphereGeometry(1,26,16)
function oval(p,color,x,y,z,w,h,d){
 const o=mesh(p,sphere,color,x,y,z)
 o.scale.set(w,h,d)
 return o
}

// One clock drives the hands, pan, oven and crust. The first proof is in
// the bowl and the shaped dough gets a shorter second rise in the tin.
export function recipe(time){
 const t=time%bakeCycle
 const stoveTurn=2.47*(ease(t,24,26)-ease(t,27,29)+ease(t,35,37)-ease(t,38,40))
 const turn=stoveTurn
 const open=ease(t,23,24)-ease(t,27.2,28.2)+ease(t,34.5,35.5)-ease(t,38.4,39.4)
 return {t,turn,stoveTurn,open,brown:ease(t,28,35),proof:ease(t,18.7,20)}
}

// Follow the curved top of the loaf with both the tip and the growing mark.
function scorePoint(point,j,u,height){
 const x=(j-1)*.138+.082*(u-.5),z=.258*(u-.5)
 return point.set(x,height*Math.sqrt(1-(x/.318)**2-(z/.181)**2)+.004,z)
}
function scoring(parent,color){
 const cuts=[]
 for(let j=0;j<3;j++){
  const cut=mesh(parent,new PlaneGeometry(1,1,1,18),color)
  cut.name='Score '+(j+1)
  cut.frustumCulled=false
  cuts.push(cut)
 }
 const p=new Vector3()
 return (height,time)=>{
  cuts.forEach((cut,j)=>{
   const u=ease(time,20+j*.92,20.55+j*.92)
   cut.visible=u>0
   if(!cut.visible)return
   const coords=cut.geometry.attributes.position
   for(let k=0;k<=18;k++){
    const f=k/18*u
    scorePoint(p,j,f,height)
    const width=.023*sin(PI*f)**.63
    coords.setXYZ(k*2,p.x-width,p.y,p.z)
    coords.setXYZ(k*2+1,p.x+width,p.y,p.z)
   }
   coords.needsUpdate=true
   cut.geometry.computeVertexNormals()
   cut.geometry.computeBoundingSphere()
  })
 }
}
function breadKnife(bench){
 const knife=group(bench)
 knife.name='Bread knife'
 oval(knife,0xe4f5ff,.145,.036,0,.154,.047,.016)
 box(knife,0x91a6c0,.199,.064,0,.182,.05,.032)
 cyl(knife,honey,.292,.057,0,.028,.028,.126)
 limb(knife,wood,[.293,.057,0],[.567,.057,0],.046,.055)
 for(const x of [.341,.492])oval(knife,honey,x,.057,-.048,.013,.013,.007)
 bake(knife)
 return knife
}

export function bakery(root,left,right,studio=false){
 // Objects left on the bench stay in place when Pip turns to the oven.
 const bench=group(root)
 if(studio)worktable(bench,1.095,-.946,2.56,1.074)
 const bowl=group(bench)
 const profile=[[0,0],[.155,0],[.281,.111],[.322,.237],[.318,.25],[.285,.25],[.252,.142],[.12,.035],[0,.035]]
 mesh(bowl,new LatheGeometry(profile.map(([x,y])=>new Vector2(x,y)),32),0x288b94)
 mesh(bowl,new TorusGeometry(.306,.023,8,40),honey,0,.248,0).rotation.x=PI/2
 bake(bowl)
 const starter=oval(bowl,flour,0,.175,0,.265,.058,.265)
 const spoon=group(bench)
 limb(spoon,wood,[0,0,0],[.11,.483,0],.027,.034)
 oval(spoon,honey,0,0,0,.075,.096,.045)
 bake(spoon)
 const roller=group(bench)
 limb(roller,wood,[-.46,0,0],[.46,0,0],.038)
 limb(roller,honey,[-.296,0,0],[.296,0,0],.084,.084,20)
 for(const s of [-1,1])limb(roller,wood,[s*.26,0,0],[s*.28,0,0],.086)
 bake(roller)
 const tin=group(bench)
 box(tin,iron,0,.016,0,.72,.032,.405)
 for(const s of [-1,1]){
  box(tin,iron,0,.083,s*.193,.734,.148,.027)
  box(tin,iron,s*.355,.083,0,.027,.148,.406)
  box(tin,honey,s*.406,.134,0,.109,.035,.207)
 }
 bake(tin)
 const dough=oval(bench,new MeshStandardMaterial({color:flour}),0,0,0,1,1,1)
 const pale=new Color(flour),crust=new Color(0xcc6120)
 const knife=breadKnife(bench)
 const cutGroup=group(bench)
 const incision=new MeshStandardMaterial({color:0xc67834,side:DoubleSide})
 const mark=scoring(cutGroup,incision)
 const rawScore=new Color(0xa25c2e),bakedScore=new Color(0xffc361)
 const loaf=group(bench)
 loaf.name='Cooling loaf'
 oval(loaf,crust,0,0,0,.318,.214,.181)
 scoring(loaf,bakedScore)(.214,23)
 bake(loaf)
 // Stock two shelves in turn. Keep the display independent of the next batch.
 const stock=[1,2].map(row=>{
  const bread=loaf.clone()
  bread.name='Shelf loaf '+row
  const base=(.214+.64*row-.008)/.87
  const rack=turntable(bench,'Bread rack '+row,3.12/.87,base,-4.32/.87,-PI/2,.76,.61,.215)
  rack.tray.parent.visible=!studio
  rack.tray.add(bread)
  bread.position.y=.214
  return {bread,base,turn:rack.turn}
 })
 const held=new Vector3()
 const steam=Array.from({length:5},()=>oval(bench,new MeshBasicMaterial({
  color:0xfff6cd,transparent:true,depthWrite:false}),0,0,0,1,1,1))
 const oven=group(bench)
 oven.visible=!studio
 const grip=new Vector3()
 // The oven shelf is offset toward the doorway, in view past Pip's shoulder.
 const hatch=group(oven,-1.033,1.09,.966)
 box(hatch,iron,0,.305,0,1.11,.61,.05)
 box(hatch,0x7d3727,0,.307,-.033,.907,.45,.025)
 box(hatch,honey,0,.515,-.094,.59,.054,.076)
 bake(hatch)
 const fire=new PointLight(0xff8326,0,1.9)
 fire.position.set(-1.03,1.33,1.19)
 oven.add(fire)
 return (time,rotation,chat,baker)=>{
  const {t,stoveTurn,open,proof,brown}=recipe(time)
  hatch.rotation.x=-open*PI*.49
  fire.intensity=.28+open*.84+.06*sin(time*10)
  // Coordinates are in Pip's scale, just above the oak tabletop.
  const y=1.095,z=-.837
  const mix=t<4.7,knead=t>=6&&t<10
  const lift=ease(t,4.7,5.35)-ease(t,5.7,6.35)
  const aside=ease(t,4.7,6.35)-ease(t,57,58)
  bowl.position.set(.835*aside,y+.304*lift,z)
  bowl.rotation.z=1.48*lift
  starter.visible=t<5.52
  starter.scale.y=.055+.027*ease(t,1,5)
  const stir=1-ease(t,4,4.7)
  spoon.position.set(.155*cos(t*5)*stir,y+.133,z+.116*sin(t*5)*stir)
  spoon.rotation.z=.21*sin(t*5)*stir-.27*(1-stir)
  spoon.position.x+=.835*aside
  spoon.visible=t<4.8||t>=6.35
  const roll=ease(t,13.6,14.2)-ease(t,17,17.55)
  const push=sin((t-14)*PI*2)
  const press=knead?(.5+.5*sin(t*8))*ease(t,6,6.25)*(1-ease(t,9.7,10)):0
  const shape=ease(t,17,18.7)
  const rise=ease(t,10,13.5)
  const flat=ease(t,14,15.3)
  const h=.14-.056*press+.079*rise-.148*flat
  // Follow the rounded top of the dough even at the end of the stroke.
  const travel=.127*push
  const radius=.19+.072*flat
  const surface=h*(1+Math.sqrt(1-(travel/radius)**2))
  roller.position.set(0,y+.086+surface*roll,-1.236+roll*(.399+travel))
  roller.rotation.x=(roller.position.z+1.236)/.084

  // Keep the tray on the table or shelf while the baker turns away.
  const carry=ease(t,23,24)-ease(t,26,27)+ease(t,37,38)-ease(t,40,41)
  const intoOven=ease(t,26,27)-ease(t,37,38)
  const angle=t>=27&&t<37?2.47:stoveTurn
  const parked=1-ease(t,17.4,18.2)+ease(t,57,58)
  tin.position.set(-.837*sin(angle)-.812*parked,y+.21*carry,-.837*cos(angle))
  tin.position.z-=.315*ease(parked,0,.45)
  tin.position.x+=(-1.033-tin.position.x)*intoOven
  tin.position.z+=(1.244-tin.position.z)*intoOven
  tin.rotation.y=angle+(PI-2.47)*(ease(t,25,27)-ease(t,37,39))
  const batchNumber=Math.floor(time/bakeCycle)
  const shelf=stock[batchNumber%stock.length]
  const place=ease(t,48.7,49.45)
  const raise=ease(t,41,41.55)
  const age=t-41
  held.set(0,y+.253+.14*raise,z+.17*raise)
  held.y+=(shelf.base+.214-held.y)*place+.095*sin(PI*place)
  held.z+=(-.82/.87-held.z)*place
  loaf.visible=t>=41&&t<49.45
  if(loaf.visible){
   bench.worldToLocal(baker.localToWorld(loaf.position.copy(held)))
   loaf.rotation.y=rotation
  }
  // Turn both rows together just before the next pair of loaves arrives.
  const pairTime=time%(2*bakeCycle)
  const swap=batchNumber>=2&&pairTime<41
  stock.forEach(({bread,turn},i)=>{
   turn(swap?ease(pairTime,37,40):0)
   bread.visible=swap||pairTime>=49.45+i*bakeCycle
  })
  dough.visible=t>=5.52&&t<41
  if(t<18.7){
   dough.scale.set(.23+.055*press+.057*flat+.031*shape,h+.025*shape,.19+.051*press+.072*flat-.081*shape)
   dough.position.set(0,y+dough.scale.y+.039*shape+.29*sin(PI*shape)+.215*(1-ease(t,5.52,6)),z)
  }else{
   const height=.096+.072*proof+.046*brown
   dough.scale.set(.318,height,.181)
   dough.position.copy(tin.position)
   dough.position.y+=.039+height
  }
  dough.rotation.y=tin.rotation.y
  dough.material.color.copy(pale).lerp(crust,brown)
  cutGroup.visible=t>=20&&t<41
  if(cutGroup.visible){
   cutGroup.position.copy(dough.position)
   cutGroup.rotation.y=dough.rotation.y
   incision.color.copy(rawScore).lerp(bakedScore,brown)
   mark(dough.scale.y,t)
  }
  const hold=ease(t,19,19.72)-ease(t,22.55,23)
  const stroke=MathUtils.clamp((t-20)/.92,0,2.6)
  const j=Math.floor(stroke),timeInStroke=t-20-j*.92
  const travelTip=ease(timeInStroke,0,.55)
  const between=ease(timeInStroke,.55,.92)
  const tip=scorePoint(knife.position,j,travelTip,dough.scale.y)
  if(j<2)tip.lerp(scorePoint(grip,j+1,0,dough.scale.y),between)
  tip.add(dough.position)
  tip.y+=.155*(1-ease(timeInStroke,-.18,0)+ease(timeInStroke,.55,.74)*(1-ease(timeInStroke,.74,.92)))
  tip.lerp(grip.set(.512,y+.034,-1.094),1-hold)
  tip.y+=.23*sin(hold*PI)
  knife.rotation.set((1-hold)*PI/2,-PI/2*(1-hold),.48*hold,'YZX')
  steam.forEach((m,j)=>{
   const f=(time+j*.2)%1
   m.visible=t>38&&t<48
   m.position.copy(t>=41?loaf.position:dough.position)
   m.position.x+=.16*sin(j*7+t)
   m.position.y+=.19+f*.51
   m.scale.setScalar(.023+.055*f)
   m.material.opacity=.33*(1-f)*(t>=38&&t<41?1:1-ease(age,3,7))
  })
  if(chat)return 0
  if(mix){
   left(-.31,y+.203,z)
   right(spoon.position.x+.078-.34*spoon.rotation.z,y+.46,spoon.position.z)
  }else if(t<6){
   left(bowl.position.x-.27,y+.2+.25*lift,z)
   right(bowl.position.x+.21,y+.2+.39*lift,z)
  }else if(knead){
   left(-.115,y+.325-.105*press,z+.035)
   right(.115,y+.325-.105*press,z+.035)
  }else if(roll){
   left(-.369,roller.position.y,roller.position.z)
   right(.369,roller.position.y,roller.position.z)
  }else if(t>=17.55&&t<18.7){
   left(-.235,dough.position.y,z)
   right(.235,dough.position.y,z)
  }else if(t>=18.7&&t<23){
   left(-.406,y+.148,z)
   grip.set(.425,.057,0).applyQuaternion(knife.quaternion).add(knife.position)
   right(grip.x,grip.y,grip.z)
  }else if((t>=23&&t<27)||(t>=37&&t<41)){
   for(const sign of [-1,1]){
    grip.set(.405*sign,.127,0).applyAxisAngle(up,tin.rotation.y)
    grip.add(tin.position).applyAxisAngle(up,-rotation)
    const hand=sign===-1?left:right
    hand(grip.x,grip.y,grip.z)
   }
  }else if(t>=41&&t<50){
   const release=ease(t,49.45,50)
   for(const sign of [-1,1]){
    const hand=sign===-1?left:right
    hand(sign*.301,held.y,held.z,{relax:release})
   }
  }else{
   left()
   right()
  }
  return -.19-.081*press+.03*push
 }
}
