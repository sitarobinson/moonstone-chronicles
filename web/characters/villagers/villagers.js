import {
 CatmullRomCurve3,Color,MathUtils,MeshStandardMaterial,
 TorusGeometry,TubeGeometry,Vector3
} from 'three'
import {group,mesh,cyl,limb,box} from '../../../world.js'
import {locals,nightClerk} from '../../gameplay/lane.js'
import {neighbors,beds} from '../../gameplay/neighbors.js'
import {ground} from '../../../game.js'
import {bakery,recipe} from './bakery.js'
import {createFace} from '../face.js'
import {modelHand} from '../hands.js'
import {createVillagerRig} from '../../rigs/villager.js'
import {brewing,gardenPose} from './brewing.js'
import {orchard,pickingPose} from './harvest.js'
import {partyDress,bow} from '../wardrobe.js'
import {batch} from '../../rendering/batch.js'
import {hairFinish,hairLocks,sidePart} from '../hair.js'
import {puff,tailored} from './details.js'
import {residents} from './residents.js'
import {worktable} from './display.js'

const {sin,cos,PI}=Math
const cream=0xffedcc,gold=0xffbc36,boot=0x582d38
const finish=new MeshStandardMaterial({vertexColors:true,roughness:.47})
const colors=[
 [0xac382a,0xffaf44,0x88331d,0xffdbb8],
 [0x243e7c,0x46bef3,0x555262,0xc27851],
 [0x186856,0x83d776,0x285054,0xffe2ca],
 [0xb01f55,0xff89af,0x81364d,0xffd5ba],
 [0x174e59,0xffc766,0x32223b,0xb97655],
 [0x477142,0xffbc39,0x994525,0xffce9b]
]
const workwear={
 Mapmaker:{fabric:0x293451,leather:0x743d31,collar:cream,satchel:true},
 Grocer:{fabric:0x345344,leather:0x854428,collar:0xfff6d8,shirt:cream,rolled:true}
}
function flower(parent,x,y,z){
 const bud=group(parent,x,y,z)
 for(let k=0;k<6;k++){
  const a=k*PI/3
  puff(bud,cream,.082*sin(a),.082*cos(a),0,.044,.084,.044).rotation.z=-a
 }
 puff(bud,gold,0,0,-.04,.069)
}
function croppedHair(locks,hair,older){
 const color=new Color(hair)
 const lock=hairLocks(locks,color,{detail:23})
 const temple=older?hairLocks(locks,new Color(0xb4b0bd),{detail:23}):lock
 // Keep the top tucked under the brim, with the ends free at the nape.
 puff(locks,hair,0,.091,.085,.418,.387,.387)
 sidePart(lock,{hat:true,glasses:older,shaggy:!older})
 for(const s of [-1,1]){
  lock([[.198*s,.323,-.133],[.374*s,.246,-.153],[.452*s,.137,-.072],[.525*s,.062,-.015]],.106,0x712464)
  temple([[.308*s,.274,-.074],[.383*s,.18,-.178],[.391*s,.033,-.177],[.338*s,-.153,-.166]],.086,0x873578)
  temple([[.356*s,.228,-.015],[.442*s,.087,-.076],[.452*s,-.029,.003],[.482*s,-.073,.089]],.067,0x6d245c)
  lock([[.33*s,.255,-.085],[.401*s,.164,-.145],[.483*s,.101,-.094],[.549*s,.129,-.057]],.079,0x873578)
  lock([[.342*s,.244,.084],[.436*s,.082,.125],[.47*s,-.042,.21],[.512*s,-.047,.288]],.092,0x823373)
 }
 for(let j=-6;j<=6;j++){
  const a=.259*j,x=sin(a),z=cos(a),flick=sin(1.98*j)
  lock([[x*.195,.402,.125+z*.14],[x*.383,.284,.103+z*.36],[x*.45,.107,.088+z*.42],
   [x*.425,-.052,.102+z*.406],[x*.424+.063*flick,-.12-.13*z-.027*flick,.081+z*.399]],
   .111,0x712464,{flat:.78,drape:true})
 }
}
function hairstyle(head,locks,i,hair,accent,coat){
 if(i===1||i===5)croppedHair(locks,hair,i===1)
 else{
  puff(locks,hair,0,.1,.134,.46,.47,.385)
  puff(locks,hair,0,.335,.018,.449,.24,.406)
  for(let j=-3;j<=3;j++){
   const x=j*.105
   const lock=puff(locks,j%2?hair:new Color(hair).multiplyScalar(1.35),x,.32-.012*j*j,-.358+.013*j*j,
    .111,.146+.032*cos(j+i),.11)
   lock.rotation.z=.45*sin(i+j*.6)+.24
  }
  for(const s of [-1,1]){
   puff(locks,hair,s*.393,.101,-.097,.084,.23,.16).rotation.z=s*.16
   if(i===0){
    for(let j=0;j<6;j++)puff(locks,hair,s*(.41+.063*sin(j)),.095-.065*j,.08+.12*cos(j),.124)
   }else if(i===4){
    puff(locks,hair,s*.389,-.043,.041,.114,.207,.158)
   }else if(i===3){
    puff(locks,hair,s*.434,.31,.08,.237,.244,.221)
    for(let j=0;j<5;j++){
     const a=j*1.257
     puff(locks,hair,s*.445+.094*sin(a),.322+.101*cos(a),-.043,.115)
    }
    bow(head,s*.435,.29,-.167,accent,.65)
    puff(locks,hair,s*.421,-.067,-.119,.091,.212,.094).rotation.z=-s*.22
   }else{
    for(let j=0;j<8;j++){
     const w=.127-.007*j
     puff(locks,hair,s*(.43+.046*sin(j*2)),.072-.076*j,.055-.031*j,w,w*1.3,w)
    }
    flower(head,s*.415,-.39,-.255)
   }
  }
 }
 if(i===0){
  cyl(head,cream,0,.438,0,.517,.493,.161,32)
  cyl(head,coat,0,.39,0,.515,.517,.051,32)
  for(let j=0;j<8;j++){
   const a=j*PI/4
   puff(head,cream,.349*sin(a),.61,.349*cos(a),.238,.231,.226)
  }
  puff(head,cream,0,.69,0,.434,.207,.434)
  flower(head,-.275,.439,-.463)
 }else if(i===1){
  for(const s of [-1,1]){
   mesh(head,new TorusGeometry(.157,.011,10,60),gold,s*.174,-.068,-.446).scale.y=.9
   limb(head,gold,[s*.33,-.062,-.446],[s*.414,.005,0],.011)
  }
  for(let j=-2;j<=2;j++){
   const tuft=puff(locks,j%2?0xbab7be:0xd5d2d3,j*.055,-.337+.009*j*j,-.315+.01*j*j,.064,.092-.008*Math.abs(j),.084)
   tuft.rotation.z=-j*.21
  }
  limb(head,gold,[-.027,-.06,-.446],[.027,-.06,-.446],.011)
  const cap=group(head,.023,.477,0)
  cap.rotation.z=-.17
  cyl(cap,accent,0,-.041,0,.507,.493,.095,48)
  puff(cap,coat,.053,.092,0,.595,.216,.54)
  puff(cap,gold,.084,.31,0,.061)
  for(let j=0;j<6;j++)puff(cap,cream,-.38-j*.031,.13+j*.05,-.32,.063,.114-j*.009,.034).rotation.z=.75
 }else if(i===4){
  puff(locks,hair,0,.33,.416,.314,.282,.247)
  bow(head,0,.453,.529,accent,1.25)
  for(let j=-3;j<=3;j++)puff(head,gold,j*.092,.458-.009*j*j,-.257,.041)
  flower(head,-.348,.321,-.231)
 }else if(i===5){
  puff(head,0xe6a652,0,.386,.034,.654,.066,.601)
  cyl(head,0xf4c36b,0,.498,.032,.382,.51,.257,32)
  cyl(head,coat,0,.455,.032,.493,.513,.084,32)
 }else if(i===3){
  for(let j=-4;j<=4;j++)puff(head,cream,j*.082,.531-.009*j*j,-.198,.044)
  flower(head,.253,.424,-.317)
 }else{
  puff(head,coat,0,.405,0,.647,.078,.593)
  cyl(head,coat,0,.611,0,.173,.461,.42,24)
  cyl(head,accent,0,.49,0,.422,.461,.101,24)
  limb(head,coat,[0,.81,0],[.28,.841,.043],.175,.032)
  puff(head,gold,.29,.84,.04,.059)
  for(const s of [-1,1])puff(head,accent,.33+s*.11,.539,-.347,.068,.172,.048).rotation.z=-s*.76
  flower(head,.325,.493,-.389)
 }
}
function arm(root,s,[coat,accent,,skin],outfit){
 const shirt=outfit?.shirt??coat,rolled=outfit?.rolled
 const upper=cyl(root,shirt,0,0,0,.11,.126,1,14)
 const lower=group(root)
 const sleeve=cyl(lower,rolled?skin:shirt,0,0,0,.086,.109,1,20)
 upper.name='Upper arm'
 lower.name='Forearm'
 const joint=puff(root,shirt,0,0,0,.111)
 const cuff=puff(root,rolled?outfit.collar:accent,0,0,0,rolled?.13:.113,rolled?.102:.057,rolled?.13:.113)
 const hand=modelHand(root,s,skin)
 hand.name=s<0?'Left hand':'Right hand'
 hand.scale.setScalar(1.09)
 return {upper,lower,sleeve,joint,cuff,hand,rolled}
}

const rollX=.359
export function parchment(root){
 const paper=group(root,-.045,1,-.59)
 paper.name='Parchment'
 paper.rotation.x=-.46
 box(paper,cream,0,0,0,.722,.026,.396)
 for(const s of [-1,1])limb(paper,0xe7af66,[s*rollX,0,-.22],[s*rollX,0,.22],.046)
 for(let j=0;j<10;j++)puff(paper,0x267981,j*.053-.24,.018,.072*sin(j),.029,.006,.011)
 batch(paper,()=>finish)
 return paper
}
// Hold the rolls from below. Readers on opposite sides use opposite ends.
export function mapGrip(paper,side,depth){
 const facing=depth<0?-1:1
 const grip=group(paper,side*facing*(rollX+.027),-.008,depth)
 grip.rotation.set(-1.45,facing<0?PI:0,-side*1.35,'YZX')
 return grip
}
function cartography(root,left,right){
 const paper=parchment(root),edge=mapGrip(paper,-1,.042)
 const pen=group(root),grip=new Vector3()
 pen.name='Mapmaker quill'
 limb(pen,boot,[0,0,0],[.26,.55,.005],.012,.024)
 for(let j=0;j<7;j++)puff(pen,0x5a9df5,.16+.026*j,.35+j*.055,0,.08-.007*j,.091,.026).rotation.z=-.66
 batch(pen,()=>finish)
 return t=>{
  const phase=t%5,rest=MathUtils.smoothstep(phase,3,3.5)*(1-MathUtils.smoothstep(phase,4.4,5))
  const x=-.072+.228*sin(t*1.257)+.026*sin(15*t),z=.08*cos(t*4)
  // Tilt the plume away from the lenses and lift it beside the page.
  pen.position.set(MathUtils.lerp(x,.42,rest),1.022+z*Math.tan(.46)+.17*rest,paper.position.z+z-.055*rest)
  pen.rotation.set(-.65-.14*rest,0,.104*sin(13*t)-.27*rest)
  grip.set(.078,.165,0).applyQuaternion(pen.quaternion).add(pen.position)
  left(0,0,0,{anchor:edge})
  right(...grip,{lift:.204})
  return -.32+.4*rest
 }
}

function sewing(root,left,right){
 const cloth=group(root)
 puff(cloth,0xff9bb7,0,0,0,.293,.047,.14)
 for(let j=-3;j<=3;j++)puff(cloth,cream,.063*j,-.017,-.106,.04)
 batch(cloth,()=>finish)
 return t=>{
  const stitch=.5+.5*sin(4*t)
  cloth.position.set(-.054,1.17,-.548)
  left(-.28,1.17,-.52)
  right(.14+.17*stitch,1.18+.29*stitch,-.54)
  return -.23+.048*stitch
 }
}

function reception(root,left,right,studio=false){
 if(studio){
  worktable(root,1.205,-.833,1.68,.845)
  box(root,boot,0,1.215,-.76,.92,.02,.49)
  for(const s of [-1,1])box(root,cream,s*.22,1.24,-.76,.432,.03,.46)
 }
 const quill=group(root)
 limb(quill,0x392233,[0,-.168,0],[.09,.256,0],.019,.012)
 puff(quill,cream,.095,.236,0,.068,.207,.019).rotation.z=-.42
 batch(quill,()=>finish)
 return t=>{
  quill.position.set(.19+.096*sin(t*3),1.427+.022*sin(t*9),-.739)
  left(-.312,1.346,-.731)
  right(...quill.position)
  return -.21+.16*sin(t*1.45)
 }
}

// Each trouser leg follows its own hip pivot, with a fold above the boot.
function trouserLeg(leg,{fabric,leather}){
 tailored(leg,fabric,[[.092,-.38],[.114,-.33],[.141,-.319],[.154,-.297],[.14,-.267],
  [.151,-.235],[.171,-.04],[.177,.034],[.174,.105],[.144,.155],[0,.18]],1.21)
 puff(leg,0x39212a,0,-.653,-.055,.164,.063,.247)
 puff(leg,leather,0,-.564,-.055,.162,.117,.246)
 tailored(leg,leather,[[.14,-.58],[.146,-.49],[.137,-.433],[.151,-.37],
  [.158,-.366],[.158,-.329],[.141,-.324]])
 cyl(leg,0xc68443,0,-.366,0,.16,.159,.015,24)
}

function workShirt(torso,[coat,accent,,skin],{shirt=coat,collar,fabric,leather,satchel}){
 tailored(torso,fabric,[[0,.681],[.134,.702],[.284,.756],[.334,.825],[.325,.922]],.716)
 tailored(torso,shirt,[[.29,.904],[.302,.97],[.332,1.017],[.345,1.06],[.339,1.12],
  [.352,1.28],[.348,1.349],[.313,1.414],[.186,1.481],[0,1.483]],.82)
 tailored(torso,leather,[[.302,.875],[.333,.886],[.328,.97],[.316,.983],[.294,.983]],.83)
 box(torso,gold,0,.934,-.278,.14,.096,.029)
 box(torso,boot,0,.934,-.296,.096,.056,.01)
 box(torso,gold,.032,.934,-.303,.052,.013,.01)
 cyl(torso,skin,0,1.547,0,.159,.148,.308,24)
 tailored(torso,collar,[[.26,1.398],[.265,1.448],[.213,1.51],[.143,1.527]],.92)
 for(const s of [-1,1]){
  puff(torso,shirt,s*.331,1.316,0,.144,.142,.155)
  puff(torso,collar,s*.113,1.382,-.251,.088,.131,.046).rotation.z=-s*.62
 }
 for(const y of satchel?[1.052,1.15]:[1.052,1.153,1.254])
  puff(torso,satchel?gold:leather,0,y,-.282,.023,.023,.014)
 if(satchel){
  puff(torso,accent,0,1.339,-.289,.057,.095,.032)
  puff(torso,gold,0,1.392,-.319,.04)
  // Wrap the strap over the shoulder and around the back to the hip.
  const strap=new CatmullRomCurve3([[.24,1.418,.107],[.245,1.436,-.086],
   [.178,1.349,-.251],[0,1.224,-.305],[-.176,1.101,-.26],[-.316,1,-.113],
   [-.351,.938,.06],[-.302,.976,.163],[-.111,1.114,.28],[.135,1.32,.272]].map(p=>new Vector3(...p)),true)
  mesh(torso,new TubeGeometry(strap,48,.033,8,true),leather)
  const bag=group(torso,-.354,.819,.078)
  bag.rotation.y=1.78
  box(bag,leather,0,0,0,.295,.252,.118)
  box(bag,0xb96436,0,.059,-.055,.302,.144,.066)
  box(bag,gold,0,0,-.092,.067,.074,.022)
 }else{
  for(const s of [-1,1]){
   const brace=new CatmullRomCurve3([[.17,.973,-.221],[.183,1.098,-.24],
    [.209,1.317,-.237],[.221,1.441,0],[.209,1.317,.237],[.183,1.098,.24],[.17,.973,.221]]
    .map(([x,y,z])=>new Vector3(x*s,y,z)))
   mesh(torso,new TubeGeometry(brace,32,.041,10),coat)
   puff(torso,leather,s*.174,1.023,-.26,.047,.075,.026)
   puff(torso,accent,s*.174,1.051,-.285,.025,.025,.013)
  }
 }
}

function dress(torso,i,coat,accent){
 if(i!==3)for(const s of [-1,1])puff(torso,cream,s*.332,1.317,0,.18,.208,.197)
 cyl(torso,coat,0,1.104,0,.277,.39,.722,32)
 cyl(torso,coat,0,.802,0,.35,.485,.337,32)
 cyl(torso,accent,0,.658,0,.478,.492,.059,32)
 cyl(torso,gold,0,.723,0,.46,.466,.022,32)
 cyl(torso,boot,0,1,0,.363,.38,.096,32)
 puff(torso,accent,0,1.468,0,.383,.135,.364)
 for(const s of [-1,1])puff(torso,accent,s*.103,1.379,-.336,.13,.083,.07).rotation.z=s*.45
 puff(torso,gold,0,1.38,-.389,.069)
 if(i===0){
  puff(torso,cream,0,.961,-.291,.318,.344,.174)
  for(let j=-1;j<=1;j++)puff(torso,accent,j*.095,.91,-.46,.04,.067,.015).rotation.z=j*.6
 }else if(i===3)partyDress(torso,coat,accent)
 else flower(torso,0,1,-.39)
}

// Simulation slots select jobs and schedules. Appearance is independent of those slots.
export const villageCast=[
 ...neighbors.map((person,shop)=>({person,shop})),
 ...locals.map((person,local)=>({person,local})),
 {person:{...neighbors[4],...nightClerk},shop:4}
]

function villager(scene,{person,shop:i,local},harvest,fixtures=scene,character){
 const studio=fixtures!==scene
 const {x,z}=person
 const design=residents[person.name]
 const palette=design?.palette??colors[i]
 const [coat,accent,hair,skin]=palette
 const outfit=design?.pants??workwear[person.role]
 const restWidth=design?.rest??(outfit?.46:i===3?.617:.521)
 const {root,torso,head,legs,knees,bindArm}=createVillagerRig({bendsKnees:i===2,restWidth,satchel:outfit?.satchel})
 scene.add(root)
 root.position.set(x,ground(x,z),z)
 root.name=person.name
 root.scale.setScalar(design?.size??[.87,.96,.91,.9,.96,1][i])
 head.scale.setScalar(design?.head??[1.34,1.23,1.29,1.33,1.28,1.22][i])
 const locks=group(head)
 if(design)design.style(head,locks,palette)
 else hairstyle(head,locks,i,hair,accent,coat)
 for(const [index,leg] of legs.entries()){
  const s=index?1:-1
  if(!outfit&&!design?.boots)puff(head,gold,s*.389,-.194,-.083,.031,.047,.031)
  if(design?.boots)design.boots(leg)
  else if(outfit)trouserLeg(leg,outfit)
  else{
   if(knees[index]){
    const {shin,thigh}=knees[index]
    cyl(shin,cream,0,.138,0,.108,.099,.277,16)
    puff(shin,cream,0,.277,0,.109)
    cyl(thigh,cream,0,.139,0,.115,.108,.28,16)
   }else cyl(leg,cream,0,-.225,0,.115,.099,.65,16)
   puff(leg,boot,0,-.554,-.045,.161,.162,.248)
   cyl(leg,coat,0,-.428,0,.149,.137,.188,16)
   cyl(leg,gold,0,-.346,0,.152,.151,.041,16)
  }
  if(!knees[index])batch(leg,()=>finish)
 }
 if(design)design.clothes(torso,palette)
 else if(outfit)workShirt(torso,palette,outfit)
 else dress(torso,i,coat,accent)
 batch(head,part=>part.parent===locks?hairFinish:finish,false,11)
 batch(torso,()=>finish,false,11)
 // A child's limbs and clothes share one smaller frame. Keep her head
 // independent so that turning and nodding never squash the face.
 const figure=design?.bodyScale?group(root):root
 if(design?.bodyScale){
  figure.add(torso,...legs)
  figure.scale.set(...design.bodyScale)
 }
 const hands=[-1,1].map(s=>bindArm(s,arm(figure,s,palette,design?design.sleeves:outfit)))
 const tools=i===0?group(fixtures,x,ground(x,z),z):group(root)
 if(i===0){
  tools.scale.copy(root.scale)
  tools.rotation.y=PI
  tools.visible=false
 }
 const work=local!==undefined?null:[bakery,cartography,brewing.bind(null,fixtures,character),sewing,reception,harvest][i](tools,...hands,studio)
 const eyeColor=new Color(design?.iris??[0xff971a,0x448aff,0x34dc52,0xba62ed,0x24c2bd,0x885631][i])
 const face=createFace(head,1,skin,eyeColor,{
  villager:true,older:design?.older??(i===1),freckles:design?.freckles,
  male:!!outfit
 })
 let posed=false
 return (g,cam,talking,action)=>{
  const resident=g.gathering&&person.name==='June'?g.june:local===undefined?g.neighbors[i]:g.locals?.[local]
  const party=resident?.celebrate
  const offDuty=(!studio&&i===4?resident?.name!==person.name:g.closed)
  if(i===2&&resident)work.tools(resident,offDuty)
  const inFront=g.porchSeat&&resident?.house===g.porchSeat.seat.house
  if(!resident||offDuty||g.gathering&&!party||inFront){
   root.visible=tools.visible=false
   return
  }
  const gift=resident.gift
  const sale=resident.sale
  const {x,z,walk=0,turn:heading=0}=sale?.position??resident
  const dx=g.pos.x-x,dz=g.pos.z-z,d=Math.hypot(dx,dz)
  const chat=studio?typeof action!=='number':talking===resident&&!sale
  const speaking=party?resident.speaking:studio?action==='greet':chat
  const t=g.t+(studio?0:(i??neighbors.length+local)*1.72)-(resident.delay??0)
  root.visible=!g.upstairs&&!g.reaches.active&&(!talking||talking===resident)
  if(i===0)tools.visible=root.visible
  if(!root.visible)return
  const step=chat||!walk?0:walk*sin((i===0?t:sale?.trip??resident.time)*10)
  legs[0].rotation.x=.47*step
  legs[1].rotation.x=-.47*step
  root.position.set(x,(resident.y??ground(x,z))+.042*step*step,z)
  const yaw=Math.atan2(dx,dz)
  let bearing=party||!work?heading:i===0?recipe(t).turn+heading:i===1?(gift?-PI/2:2.34):heading
  if(sale){
   const angle=Math.atan2(cam.position.x-x,cam.position.z-z)-bearing
   bearing+=sale.present*Math.atan2(sin(angle),cos(angle))
  }
  const turn=Math.atan2(sin(yaw-bearing),cos(yaw-bearing))
  const attention=1-MathUtils.smoothstep(d,2,4.6)
  if(chat)bearing=studio?0:Math.atan2(cam.position.x-x,cam.position.z-z)
  root.rotation.y=PI+bearing
  tools.visible=!!work&&!party&&(i===0&&!studio||!chat&&!gift)
  const breath=.019*sin(t*2.6)
  torso.scale.y=1+breath*.65
  head.position.set(0,(design?.headY??2)+breath,0)
  const pose=i===2&&!chat&&!party?gardenPose(resident.time,sale,resident.slot,resident.packing):null
  if(i===2){
   const bend=pose?.bend??0,angle=1.07*bend
   for(const {shin,thigh} of knees){
    shin.rotation.x=-angle
    thigh.rotation.x=2*angle
   }
   // Pivot at the hips while the boots stay planted.
   torso.rotation.x=-.61*bend
   torso.position.set(pose?.lean??0,.715*(1-cos(torso.rotation.x))-.554*(1-cos(angle)),
    .07*bend-.715*sin(torso.rotation.x))
   torso.updateMatrix()
   torso.userData.fixedReach=pose?.gardening
   head.position.set(0,2+breath,0).applyQuaternion(torso.quaternion).add(torso.position)
  }else if(i===5){
   // Rock forward around the boot tips and turn the picking shoulder
   // toward the bough. The tree, fruit and crate stay in their own frame.
   const reach=chat||party||!work?0:pickingPose(resident.time),tilt=.178*reach
   const hip=.715*cos(tilt)+.24*sin(tilt),forward=.24*(cos(tilt)-1)-.715*sin(tilt)
   for(const leg of legs){
    leg.position.y=hip
    leg.position.z=forward
    leg.rotation.x-=tilt
   }
   torso.rotation.set(0,.245*reach,.105*reach,'YXZ')
   torso.position.set(0,-.715,0).applyQuaternion(torso.quaternion)
   torso.position.y+=hip
   torso.position.z+=forward
   torso.updateMatrix()
   torso.userData.fixedReach=!chat&&!party&&!!work
   head.position.applyQuaternion(torso.quaternion).add(torso.position)
  }
  const nod=gift?-.14*gift.offer:party||!work?.045*sin(t*2):i===0?work(t,root.rotation.y-PI,chat,root):chat?0:work(t,resident,pose)
  if(gift){
   for(const [j,hand] of hands.entries()){
    hand(0,0,0,{anchor:gift.grips[j],hold:gift.offer,relax:1})
   }
  }else if(resident.seated){
   for(const leg of legs)leg.rotation.x=1.24
   hands.forEach((hand,j)=>hand(j?.37:-.37,1.08+.04*sin(t*3+j),-.51))
  }else if(design?.clasp&&speaking){
   hands.forEach((hand,j)=>hand(j?.111:-.111,1.276+.018*sin(5*t),-.461,{lift:-.062}))
  }else if(chat||party||!work){
   for(const hand of hands)hand()
  }
  const glance=(sale?0:attention)*(1-(pose?.bend??0))
  head.rotation.set(nod*(1-.54*glance)+.03*sin(t*2.3),
   party?resident.glance??0:chat?0:MathUtils.clamp(turn,-.78,.78)*glance+.072*sin(t*1.37),
   speaking?.085:.043*sin(t*1.8),'YXZ')
  if(gift){
   head.rotation.y=.41+.08*sin(t*2)
   head.rotation.x-=.14*gift.nod
  }
  if(d>12&&posed&&!party)return
  posed=true
  face({shut:speaking?0:Math.max(0,1-Math.abs(t%4.1-2)*12),curious:.24,resolve:0,
   alarm:0,hurt:0,joy:speaking?.61:.22,lookX:0,lookY:nod,smile:gift?.09:studio&&!speaking?(design?.idleSmile??.28):design?.smile??.77,
   part:party||gift||chat||sale?resident.mouth??0:.07,width:design?.width??.066})
  return bearing
 }
}

// Keep each villager and any freestanding work props in a single preview group.
export function createShopPreview(scene){
 const cast=new Map()
 return (g,{shop,action})=>{
  if(!cast.has(shop)){
   const set=group(scene),fixtures=group(set)
   const member=villageCast[shop]
   const harvest=member.shop===5?orchard(fixtures,true):null
   const pose=villager(set,member,harvest,fixtures)
   cast.set(shop,{set,pose,fixtures})
  }
  for(const [i,{set}] of cast)set.visible=i===shop
  const {fixtures,pose}=cast.get(shop)
  fixtures.visible=typeof action==='number'
  return pose(g,null,null,action)
 }
}
export function createVillagers(scene,character){
 const gardenBeds=group(scene)
 for(const x of beds){
  const z=neighbors[2].z+.64
  const flowers=group(gardenBeds,x+.42,ground(x+.42,z),z)
  for(let j=-1;j<=1;j++){
   const h=.38+.1*cos(j*3)
   limb(flowers,0x33963c,[0,0,0],[j*.19,h,0],.021)
   flower(flowers,j*.19,h,0)
  }
 }
 batch(gardenBeds,()=>finish,false,11)
 const trees=group(scene),harvest=orchard(trees)
 const cast=villageCast.map(member=>villager(scene,member,harvest,scene,character))
 return (g,cam,talking)=>{
  trees.visible=!g.gathering
  cast.forEach(update=>update(g,cam,talking))
 }
}
