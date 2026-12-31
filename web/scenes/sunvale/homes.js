import {orangePot} from '../../gameplay/porch.js'
import {ranchDepth} from '../../gameplay/sites.js'
import {mannequin} from '../../characters/wardrobe.js'
import {Color,Group,LatheGeometry,MeshBasicMaterial,TorusGeometry,Vector2} from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {group,mesh,orb,cyl,limb,faces,pi,sin,cos,box} from '../../../world.js'
import {totoBed,sites,stairCorners,floor} from '../../gameplay/sites.js'
import {window,lintel,street,doorDetails,furnitureStyle,brace} from './cottageExterior.js'
const dark=0x492a26,oak=0x88502e,pine=0xb6713e,amber=0xf8b752,cream=0xffebc5,fern=0x38713f,iron=0x2b343d
const geo=new Map()
function bevel(g,c,x,y,z,w,h,d,r=.035){
 const key=[w,h,d,r].join()
 if(!geo.has(key))geo.set(key,new RoundedBoxGeometry(w,h,d,1,r))
 return mesh(g,geo.get(key),c,x,y,z)
}
function shade(c,n){return new Color(c).multiplyScalar(n).getHex()}
function ring(g,c,x,y,z,r,b){
 const m=mesh(g,new TorusGeometry(r,b,6,24),c,x,y,z)
 return m
}
function vessel(g,x,y,z,color,h){
 const shape=[[0,0],[.25,0],[.33,.12],[.37,.57],[.18,.78],[.16,.91],[.21,.93],[.21,1],[.12,1],[.12,.82],[0,.77]]
 const pts=shape.map(([r,v])=>new Vector2(r*h,h*v))
 mesh(g,new LatheGeometry(pts,14),color,x,y,z)
}
function bouquet(g,x,y,z,c){
 vessel(g,x,y,z,0x2a808a,.45)
 for(let i=0;i<7;i++){
  const dx=x+.21*cos(i*4),dz=z+.18*sin(i*4),h=y+.63+.12*sin(i*7)
  limb(g,fern,[x,y+.39,z],[dx,h,dz],.014)
  orb(g,i%2?c:amber,dx,h,dz,.077)
  for(let j=0;j<4;j++)orb(g,i%2?cream:c,dx+.065*cos(j*1.57),h-.016,dz+.065*sin(j*1.57),.054)
 }
}
function books(g,x,y,z){
 for(let j=0;j<9;j++){
  const h=.3+.15*(.5+.5*sin(j*2.38)),u=x+j*.104
  box(g,[0x1d5962,0x844137,0x9a6b21,0x465662][j%4],u,y+h/2,z,.098,h,.266)
  for(let t of [.17,.8])box(g,amber,u,y+h*t,z+.135,.076,.018,.01)
 }
}
function table(g,x,z,w,d,finish){
 const {oak,pine,dark}=finish??{oak:0x88502e,pine:0xb6713e,dark:0x492a26}
 for(const a of [-1,1])for(const b of [-1,1]){
  const u=x+a*(w*.5-.135),v=z+b*(d*.5-.135)
  if(finish&&!finish.sun&&!finish.star)box(g,dark,u,.43,v,.134,.86,.134)
  else cyl(g,oak,u,.43,v,.073,.048,.86)
  if(finish?.sun)orb(g,pine,u,.52,v,.111,.126,.111)
  if(finish?.star)box(g,amber,u,.31,v,.152,.152,.152).rotation.y=pi/4
  for(const h of [.12,.66])cyl(g,dark,u,h,v,.092,.092,.08)
 }
 bevel(g,dark,x,.77,z,w-.075,.13,d-.07)
 for(let j=-2;j<=2;j++)bevel(g,j%2?pine:oak,x,.88,z+j*d/5,w,.128,d*.2-.008,.019)
}
function interiors(g,id,c){
 const rug=group(g,0,.009,.08)
 bevel(rug,c,0,0,0,2.84,.025,3.96).userData.fabric=true
 for(let s of [-1,1]){
  for(let a of [.05,.13]){
   box(rug,amber,s*(1.4-a),.016,0,.029,.005,3.9-a*2)
   box(rug,amber,0,.016,s*(1.95-a),2.8-2*a,.005,.03)
  }
  for(let i=-9;i<=9;i++){
   box(rug,cream,i*.132,0,2.04*s,.056,.018,.14)
   box(rug,cream,s*1.1,.019,i*.18,.084,.006,.084).rotation.y=.785
  }
 }
 for(let i=0;i<8;i++)box(rug,amber,0,.021,0,.25,.008,1.49).rotation.y=i*pi/8
 for(let i=0;i<3;i++)box(rug,[cream,c,amber][i],0,.029+i*.003,0,.78-i*.22,.006,.78-i*.22).rotation.y=.785
 rug.traverse(m=>{if(m.isMesh)m.userData.fabric=true})
 const [s,f]=stairCorners[id]
 const stair=group(g)
 stair.scale.set(s,1,-f)
 stairs(stair,c)
 // Built-in display and the resident's trade counter.
 const shelf=group(g,-2.22*s,0,-2.59)
 if(id!==4&&id!==1)for(const s of [-1,1])bevel(shelf,dark,s*1.12,1.48,0,.104,2.96,.56)
 for(let j=0;id!==4&&id!==1&&j<5;j++){
  const y=.17+j*.64
  bevel(shelf,oak,0,y,0,2.26,.088,.52)
  const goods=group(shelf,0,y+.047,0)
  for(let k=0;k<5;k++){
   const fresh=id===0&&(j===1||j===2)
   if(fresh&&k===2)continue
   const x=(k-2)*.426+(fresh&&Math.abs(k-2)===1?.075*(k-2):0),tint=[c,0x477780,cream,0xb8552d,0xd48a36][(k+j)%5]
   if(id===0){
    orb(goods,j%2?0xd9782b:0xf1ae54,x,.137,0,fresh?.17:.198,.141,.18)
    for(let a=-1;a<=1;a++)orb(goods,cream,x+a*.075,.229,.072,.016,.045,.071)
   }else if(id===2){
    if(j%2===1){
     limb(goods,cream,[x,.075,.16],[x,.415,-.12],.105)
     limb(goods,c,[x,.21,.05],[x,.25,.017],.111)
    }else if(k===0||k===3)books(goods,x-.127,0,0)
   }else if(id===3){
    cyl(goods,oak,x,.242,0,.059,.059,.471)
    cyl(goods,tint,x,.235,0,.172,.172,.36,16)
    for(const h of [.035,.445])cyl(goods,amber,x,h,0,.188,.188,.034)
   }else if(id===5){
    if(j%2){
     bevel(goods,cream,x,.214,0,.316,.421,.298)
     box(goods,c,x,.39,0,.322,.052,.306)
     orb(goods,amber,x,.208,.152,.103,.117,.014)
    }else{
     vessel(goods,x,0,0,[0xc04433,0xd78923,0x5a7840][j/2],.412)
     cyl(goods,amber,x,.422,0,.118,.118,.053)
     box(goods,cream,x,.212,.151,.18,.098,.015)
    }
   }else{
    vessel(goods,x,0,0,tint,.28+.2*cos(j+k)**2)
   }
  }
 }
 if(id!==4)table(g,-2.58,.29,1.09,2.6)
 if(id===5)checkout(g)
 for(let j=0;j<4;j++){
  if(id===4||id===1||id===5&&j===3)continue
  const z=-.52+.51*j
  if(id===0||id===5){
   cyl(g,cream,-2.56,.96,z,.255,.224,.043,20)
   if(id===0){
    orb(g,0xe18b36,-2.56,1.084,z,.319,.157,.219)
    for(let k=-1;k<=1;k++)orb(g,0xffc879,-2.56+k*.118,1.19,z,.029,.03,.115)
   }else for(let k=-1;k<=1;k++)orb(g,k?0xc82e27:0x95b33e,-2.55+k*.11,1.1,z+k*.054,.126)
  }else if(id===2){
   box(g,cream,-2.6,.96,z,.61,.026,.44)
   limb(g,amber,[-2.92,1,z-.17],[-2.92,1,z+.17],.056)
   ring(g,c,-2.58,.98,z,.152,.014).rotation.x=pi/2
  }else if(id===3){
   for(let k of [-1,1])limb(g,[0xd75540,0x3d7268,0xf4b240,cream][j],[-2.99,1.065,z+k*.096],[-2.19,1.065,z+k*.096],.093)
  }else vessel(g,-2.55,.95,z,c,.36+j*.078)
 }
 if(id===0){
  table(g,1.37,.6,.91,2.38)
  bevel(g,0xe3ad6a,1.37,.95,.6,.794,.024,1.98,.011)
  // Recessed firebrick oven behind the workbench.
  const oven=group(g,2.96,0,1.5)
  oven.rotation.y=-pi/2
  box(oven,dark,0,1.18,-.47,1.66,2.36,.15)
  for(let j=0;j<10;j++){
   for(let k=-2;k<=2;k++){
    if(j>=4&&j<=6&&Math.abs(k)<2)continue
    bevel(oven,(j+k)%2?0xb55532:0xdb8151,k*.355,.116+j*.236,-.217,.348,.231,.466,.021)
   }
  }
  bevel(oven,iron,0,.913,0,1.25,.078,.55)
  bevel(oven,iron,0,1.57,0,1.25,.107,.134)
  bevel(oven,oak,0,2.39,-.14,1.94,.16,.92)
  for(let j=-1;j<=1;j++){
   vessel(oven,j*.45,2.47,-.073,j?cream:0xc16832,.36)
   orb(oven,0xff7a22,j*.304,1.098,-.365,.178,.091,.08)
  }
 }else{
  workshop(group(g,0,0,f===1?-.45:0),id,c)
 }
 for(let j=-2;j<=2;j++)bevel(g,dark,j*1.51,3.72,0,.148,.219,6.14)
}
export {bevel,ring,vessel,bouquet,books,table}
export function entryDoor(id,c,depth=3){
 const door=new Group()
 door.name='door'+id
 door.position.set(-.89,0,depth)
 for(let i=0;i<8;i++)bevel(door,shade(c,.9+.075*sin(i)),.111+i*.222,1.5,0,.222,2.98,.13,.022)
 for(let s of [-1,1]){
  for(let y of [.405,2.59])bevel(door,iron,.502,y,s*.071,.96,.122,.048)
  orb(door,amber,1.49,1.255,s*.134,.113)
  ring(door,amber,.88,2.09,.082*s,.299,.036)
  orb(door,amber,.88,2.09,.09*s,.17,.239,.035,true)
 }
 doorDetails(door,c)
 return door
}

export function cottage(id,lot){
 const [x,z,angle,name,c]=lot??sites[id],root=new Group()
 root.name='home'+id
 root.scale.x=lot?1:sites[id][5]??1
 root.position.set(x,floor(x,z),z);root.rotation.y=angle
 const g=group(root)
 const plaster=[0xffdb9f,0xffefd2,0xf2dec1][id%3]
 box(g,0x89715e,0,-.353,0,7.36,.48,6.16)
 for(let j=-9;j<=9;j++)bevel(g,shade(pine,.67+.096*sin(48*j)),j*.38,-.06,0,.377,.12,6.12,.01)
 box(g,oak,0,3.966,0,7.2,.16,6.04)
 // Front and side walls are built around actual openings.
 box(g,plaster,0,2,-3,7.2,4,.19)
 for(const sign of [-1,1]){
  const wall=group(g,sign*3.6,0,0);wall.rotation.y=sign*pi/2
  for(let s of [-1,1]){
   box(wall,plaster,s*1.875,2,0,2.25,4,.19)
   bevel(g,dark,sign*3.6,2,s*3,.24,4.07,.24)
  }
  for(const [base,h] of [[0,.96],[2.77,1.23]])box(wall,plaster,0,base+h/2,0,1.51,h,.19)
  window(g,3.6*sign,0,sign*pi/2,c,id)
  box(g,plaster,sign*1.1625,2,3,.525,4,.19)
  box(g,plaster,sign*3.2625,2,3,.675,4,.19)
  for(const [base,h] of [[0,.96],[2.77,1.23]])box(g,plaster,sign*2.175,base+h/2,3,1.51,h,.19)
  window(g,sign*2.175,3,0,c,id)
  lintel(g,sign)
 }
 box(g,plaster,0,3.5,3,1.81,1,.19)
 street(g,id,c,plaster,!!lot)
 shopEmblem(g,id,c)
 const door=entryDoor(id,c)
 if(!lot){interiors(g,id,c);dressing(g,id,c)}
 else{
  table(g,0,.02,2.54,.86)
  for(let j=0;j<5;j++)bevel(g,j%2?pine:oak,-.81,.98+.059*j,0,.68,.054,.39)
  for(let j=0;j<6;j++)box(g,j%2?pine:oak,-1.14+j*.32,1.51,-2.78,.29,3+.31*sin(j),.16)
  for(const t of [-.86,.86])limb(g,amber,[t,2.1,-2.65],[-t,1.4,-2.65],.053)
 }
 return {root,door}
}

// Layered miniature landscapes, trade emblems and hanging tools.
function wheatField(p){
 for(const x of [.17,.53]){
  for(let i=-1;i<=1;i++)orb(p,cream,x+.078*i,.35+.04*cos(i*3),.112,.113,.048,.008)
 }
 // Strips of sunlit grain curve over the hills.
 for(const [j,tint] of [0x82974c,0xe29a31,0xffce54,0xc27422].entries()){
  const top=i=>[-.76+.076*i,.099-.151*j+.079*cos(.33*i+2*j),.12+.009*j]
  for(let i=0;i<20;i++){
   const a=top(i),b=top(i+1)
   faces(p,tint,[a,[a[0],-.59,a[2]],b,b,[a[0],-.59,a[2]],[b[0],-.59,b[2]]])
  }
 }
 for(let j=-6;j<=6;j++){
  const x=j*.112,h=.26+.085*sin(j*4)
  limb(p,0xffcd53,[x-.036,-.58,.16],[x,h-.53,.16],.009)
  for(let i=0;i<4;i++)for(const s of [-1,1]){
   orb(p,i%2?cream:0xffdc69,x+s*.021+i*.006,h-.61+i*.044,.171,.017,.043,.008).rotation.z=s*.57
  }
 }
}

export function painting(g,id,c,x=-.03,y=2.34,z=-2.858){
 const p=group(g,x,y,z)
 const sky=[0xffb370,0x8cbcc9,0x203a66,0xd98771,0x355284,0xf2cc81][id]
 const mountains=[0x79425a,0x2e6263,0x44527a,0x715369,0x376a76,0x779144][id]
 bevel(p,dark,0,0,0,1.79,1.46,.121)
 box(p,amber,0,0,.068,1.63,1.29,.021)
 box(p,sky,0,0,.082,1.536,1.202,.018).userData.plaster=true
 cyl(p,cream,id%2?.41:-.41,.26,.105,.162,.162,.009,26).rotation.x=pi/2
 if(id===0){
  wheatField(p)
  return
 }
 if(id===2||id===4){
  for(let i=0;i<28;i++)orb(p,cream,.69*sin(i*16),.118+.392*cos(i*49),.114,.016,.025,.006,true)
 }
 for(let j=0;j<3;j++){
  const tint=[mountains,shade(mountains,.53),0x163442][j]
  const top=i=>[-.758+i*.1516,.21-.275*j+.132*cos(i*2.1+j*4+id),.117+.012*j]
  for(let i=0;i<10;i++){
   const a=top(i),b=top(i+1),l=[a[0],-.58,a[2]],r=[b[0],-.58,b[2]]
   faces(p,tint,[a,b,l,l,b,r])
  }
 }
 for(let k=-3;k<=3;k++){
  const x=k*.219
  for(let j=0;j<3;j++)faces(p,0x122730,[[x-.09,-.49+j*.12,.16],[x+.09,-.49+j*.12,.16],[x,.04*sin(k*5)-.17+j*.12,.16]])
 }
 for(let i of [-1,1])for(let j of [-1,1])orb(p,amber,i*.806,j*.654,.086,.056,.056,.026,true)
}

function shopEmblem(g,id,c){
 // Unique silhouette visible from the street.
 const crest=group(g,0,5.39,3.209)
 crest.scale.setScalar(1.105)
 cyl(crest,dark,0,0,0,.641,.641,.148,20).rotation.x=pi/2
 cyl(crest,c,0,0,.068,.51,.51,.116,20).rotation.x=pi/2
 ring(crest,amber,0,0,.109,.546,.037)
 for(let i=0;i<12;i++){
  const a=i*pi/6
  orb(crest,amber,.603*cos(a),.603*sin(a),.084,.024,.024,.022,true)
 }
 const sign=(x,y,w,h,a=0,tint=amber)=>{orb(crest,tint,x,y,.179,w,h,.071).rotation.z=a}
 if(id===0){
  sign(0,0,.424,.229,.465)
  for(let i=-1;i<=1;i++)orb(crest,cream,i*.137-.035,i*.071+.048,.242,.035,.126,.026).rotation.z=-.289
 }else if(id===1){
  sign(-.168,.051,.145,.257,.66,cream)
  sign(.174,.115,.152,.296,-.71)
  limb(crest,amber,[0,-.329,.161],[.023,.166,.161],.028)
 }else if(id===2){
  // A folded map with a dotted route under the armillary sphere.
  const edge=i=>{
   const x=.21*i-.315,y=i%2?-.048:.048,z=i%2?.152:.201
   return [[x,y-.214,z],[x,y+.214,z]]
  }
  for(let i=0;i<3;i++){
   const [a,b]=edge(i),[c,d]=edge(i+1)
   faces(crest,i===1?amber:cream,[a,c,b,c,d,b])
  }
  for(let i=-2;i<=2;i++)orb(crest,oak,i*.087,.064*sin(i*1.45),.214,.022)
  for(const s of [-1,1])brace(crest,0xbc2633,[.17,s*.068+.061,.238],[.29,.061-s*.068,.238],.037,.033)
 }else if(id===3){
  // Dressmaking scissors. Keep the two finger loops open at a distance.
  for(const s of [-1,1]){
   ring(crest,amber,s*.16,-.212,.205,.105,.039)
   limb(crest,amber,[s*.104,-.131,.205],[0,-.011,.205],.036)
   limb(crest,cream,[0,-.022,.207],[-s*.215,.331,.207],.059,.009,10)
  }
  orb(crest,amber,0,-.028,.264,.064,.064,.032)
 }else if(id===4){
  // Pillow, quilt and bedposts below the moonlit cupola.
  bevel(crest,amber,0,-.105,.195,.721,.086,.103)
  for(const s of [-1,1]){
   const h=s<0?.445:.321
   bevel(crest,amber,s*.321,h/2-.224,.184,.078,h,.081)
   orb(crest,cream,s*.321,h-.23,.184,.051)
  }
  sign(-.171,.039,.117,.075,-.28,cream)
  bevel(crest,0x614386,.088,.014,.193,.398,.168,.116,.046)
  bevel(crest,cream,-.07,.014,.25,.072,.152,.044,.018)
 }else if(id===furnitureStyle){
  // Two drawers with brass pulls underneath the upholstered chair.
  for(const side of [-1,1])bevel(crest,amber,side*.235,-.258,.175,.084,.135,.093)
  bevel(crest,oak,0,-.015,.183,.621,.471,.119)
  bevel(crest,cream,0,.229,.191,.686,.078,.133)
  for(const h of [.09,-.117]){
   bevel(crest,amber,0,h,.244,.552,.173,.07,.028)
   for(const s of [-1,1])orb(crest,dark,s*.136,h,.293,.038)
  }
 }else{
  // Market basket with carrots and leafy greens.
  ring(crest,cream,0,.022,.16,.262,.028)
  for(const s of [-1,1]){
   sign(s*.188,.145,.066,.135,-s*.56,0xa6d84c)
   sign(s*.077,.16,.076,.167,-s*.27,0x36a856)
   sign(s*.136,.045,.112,.092,0,s<0?0xf85438:0xffb84b)
  }
  for(let j=0;j<4;j++)bevel(crest,j%2?amber:cream,0,-.036-j*.077,.234,.714-j*.073,.076,.095,.03)
  for(const s of [-1,1])limb(crest,pine,[s*.215,-.286,.286],[s*.272,-.027,.286],.024)
 }
}

function dressing(g,id,c){
 painting(g,id,c)
 const p=group(g,-3.32,0,-1.468)
 p.rotation.y=pi/2
 // Pleated inner curtains.
 for(const side of [-1,1]){
  const v=group(g,side*3.344,3.128,.07);v.rotation.y=-side*pi/2
  limb(v,dark,[-1.23,0,0],[1.23,0,0],.038)
  for(const s of [-1,1]){
   for(let j=0;j<5;j++){
    const u=(.61+j*.109)*s
    cyl(v,shade(c,j%2?.78:1),u,-1.11,0,.093,.064,2.155,9).userData.fabric=true
    cyl(v,amber,u,-1.376,0,.097,.094,.105)
   }
  }
 }
 if(id===0){
  // Copper measuring cups and flour sacks beside the workbench.
  bevel(p,oak,.05,.6,.234,1.18,.11,.53)
  for(const x of [-.25,.29]){
   orb(p,cream,x,.938,.25,.24,.32,.215)
   cyl(p,oak,x,1.195,.25,.097,.078,.044)
   cyl(p,cream,x,1.261,.25,.156,.063,.106)
  }
  limb(p,iron,[-.648,2.911,.355],[.761,2.911,.355],.028)
  for(let j=-1;j<=1;j++){
   ring(p,amber,.076+j*.457,2.796,.36,.096,.019)
   cyl(p,0xd58643,.073+j*.456,2.616,.37,.154,.198,.206,12)
  }
 }else if(id===1){
  // Bundles of dried flowers suspended over the herb table.
  for(let j=-3;j<=3;j++){
   const z=.246+j*.362
   limb(g,oak,[-2.43,3.7,z],[-2.43,2.97,z],.019)
   for(let k=-2;k<=2;k++){
    const u=-2.43+k*.075
    limb(g,fern,[-2.43,3,z],[u,2.56,z],.024)
    orb(g,j%2?0x9b5ebe:0xf2b652,u,2.457+.11*cos(k*5),z,.07,.183,.074)
   }
   cyl(g,amber,-2.43,2.924,z,.085,.085,.076)
  }
 }else if(id===2){
  const globe=group(p,.1,1.57,.40);globe.rotation.z=.37
  orb(globe,0x347587,0,0,0,.519)
  for(let j=0;j<7;j++)ring(globe,amber,0,0,0,.532,.012).rotation.y=pi*j/7
  ring(globe,amber,0,0,0,.618,.037)
  cyl(p,dark,.1,.53,.4,.117,.175,1.05)
  cyl(p,amber,.1,.121,.4,.316,.403,.128)
 }else if(id===3){
  for(let s of [-1,1])bevel(p,oak,.63*s,1.17,.17,.111,2.35,.154)
  for(let y of [.31,2.17])limb(p,pine,[-.77,y,.16],[.77,y,.16],.077)
  for(let j=-12;j<=12;j++){
   const x=j*.045
   limb(p,cream,[x,.309,.205],[x,2.161,.205],.011)
   for(let k=0;k<4;k++)box(p,(j+k)%3?c:amber,x,.536+k*.268,.234,.045,.267,.022)
  }
 }else if(id===5){
  for(let j=0;j<2;j++){
   for(let k=0;k<4;k++)box(p,oak,0,.073+j*.689+k*.156,.422,1.18,.124,.922)
   for(let k=0;k<5;k++)orb(p,k%2?0xcd3923:0xcfe243,(k-2)*.21,.65+j*.681,.64,.149)
  }
  bouquet(p,0,1.436,.184,c)
 }
}

function stairs(g,c){
 // The stair turns into the wall at the landing.
 for(let j=0;j<9;j++){
  const x=1.16+j*.253,h=.24*(j+1)
  box(g,oak,x,h*.5,-2.346,.257,h,1.126)
  bevel(g,pine,x,h,-2.346,.289,.062,1.176,.012)
  box(g,c,x,h+.035,-2.346,.26,.014,.58)
  if(j%2===1){
   cyl(g,dark,x,h+.375,-1.81,.041,.052,.78)
   orb(g,amber,x,h+.775,-1.81,.071)
  }
 }
 limb(g,oak,[1.26,1.09,-1.81],[3.28,3.018,-1.81],.055)
 box(g,dark,3.442,2.91,-2.346,.088,1.93,1.16)
 // Brass stair arrow mounted above the bottom step.
 const plaque=group(g,1.37,1.95,-2.76)
 bevel(plaque,dark,0,0,0,.61,.66,.09)
 for(const [x,y] of [[-.18,-.18],[.18,.047],[-.05,.18]]){
  limb(plaque,amber,[x,y,.065],[.18,.18,.065],.031)
 }
}

function workshop(g,id,c){
 const dyes=[0xec6579,0xdba334,0x36b496,0x5787be,0x93347c]
 if(id===1){
  // The glass bottles and simmering cauldron stay out of the wall batch.
  for(let j=0;j<3;j++)bevel(g,oak,2.47,.55+j*.48,1.33+j*.236,1.434,.142,.39)
 }else if(id===2){
  // A raised relief chart and a brass telescope at the window.
  table(g,2.459,1.163,1.46,1.642)
  const chart=group(g,2.46,1.092,1.16)
  chart.rotation.z=.179
  bevel(chart,oak,0,0,0,1.42,.1,1.64)
  box(chart,0x5babc5,0,.056,0,1.334,.029,1.55)
  for(let k=0;k<4;k++){
   const x=k%2?.322:-.322,z=k<2?-.395:.395
   orb(chart,[0x76af67,0x67437c,0xb0dded,0x4a9157][k],x,.093,z,.281,.061,.319)
   cyl(chart,k===2?cream:amber,x,.214,z,.03,.145,.238,6)
  }
  for(const s of [-1,1])limb(chart,cream,[-.71,.111,s*.777],[.71,.111,s*.777],.063)
  for(let k=0;k<3;k++)limb(g,oak,[2.49+.5*sin(k*2.094),0,-.091+.43*cos(k*2.094)],[2.49,1.59,-.091],.047)
  limb(g,amber,[1.872,1.42,-.091],[3.21,2.06,-.091],.098,.236)
  limb(g,iron,[2.729,1.83,-.091],[3.108,2.01,-.091],.211,.239)
 }else if(id===3){
  // Foot loom facing the aisle, with separate warp and weft.
  mannequin(g)
  const loom=group(g,2.82,0,.067)
  loom.scale.set(.73,.87,.78)
  loom.rotation.y=-pi/2
  for(const s of [-1,1]){
   bevel(loom,oak,.942*s,1.327,0,.152,2.67,.19)
   bevel(loom,dark,.942*s,.118,.174,.21,.224,1.13)
   limb(loom,pine,[.942*s,.16,.661],[.942*s,1.44,0],.07)
  }
  for(const y of [.52,1.36,2.49])limb(loom,pine,[-1.09,y,.056],[1.09,y,.056],.095)
  for(let k=-14;k<=14;k++){
   limb(loom,cream,[k*.056,.51,.142],[k*.056,2.51,.142],.01)
   for(let j=0;j<7;j++)box(loom,Math.abs(k)%8===j?amber:j%2?c:0x732b63,k*.056,.585+j*.108,.148,.056,.111,.024)
  }
  for(let j=0;j<5;j++){
   cyl(loom,dyes[j],-.64+.32*j,2.733,.056,.116,.116,.264)
   cyl(loom,pine,-.64+.32*j,2.88,.056,.142,.142,.044)
  }
 }else if(id===4){
  sittingRoom(g,c)
 }else{
  grocery(g)
  bevel(g,oak,.42,.386,-1.96,1.99,.77,.82)
  bevel(g,pine,.42,.79,-1.96,2.05,.085,.86)
 }
}

function sittingRoom(g,c){
 const desk=group(g,-2.18,0,-1.53)
 bevel(desk,dark,0,.542,0,2.13,1.074,.57)
 for(let i=-1;i<=1;i++){
  bevel(desk,oak,i*.676,.525,.294,.629,.863,.073)
  bevel(desk,amber,i*.676,.53,.34,.439,.439,.025).rotation.z=pi/4
  bevel(desk,c,i*.676,.53,.356,.367,.367,.02).rotation.z=pi/4
 }
 bevel(desk,amber,0,1.036,0,2.208,.071,.619)
 bevel(desk,pine,0,1.136,0,2.277,.148,.708)
 cyl(desk,iron,.689,1.25,.06,.176,.194,.07,28)
 orb(desk,amber,.689,1.285,.06,.166,.147,.166)
 cyl(desk,amber,.689,1.458,.06,.055,.024,.064)
 bouquet(desk,-.801,1.211,0,c)
 for(const a of [-1,1]){
  bevel(desk,0x793236,a*.164,1.227,.01,.335,.044,.425)
  bevel(desk,cream,a*.158,1.27,.01,.31,.066,.391)
  for(let j=0;j<5;j++)box(desk,oak,a*.152,1.305,.06*j-.11,.205,.005,.012)
 }
 const keys=group(g,-2.158,2.29,-2.81)
 bevel(keys,dark,0,0,0,2.11,1.165,.148)
 for(let j=-2;j<=2;j++)for(const y of [-.24,.24]){
  const x=j*.393
  bevel(keys,oak,x,y,.097,.35,.443,.078)
  orb(keys,amber,x,y+.114,.148,.038)
  ring(keys,amber,x,y+.037,.175,.068,.018)
  box(keys,amber,x,y-.083,.175,.029,.139,.032)
  box(keys,amber,x+.031,y-.134,.175,.076,.031,.032)
 }
 // Seat backs face the windows. Keep the centre rug clear for the stairs.
 for(const side of [-1,1]){
  const sofa=group(g,side*2.65,0,side===1?.64:.25)
  sofa.rotation.y=-side*pi/2
  const length=side===1?2.57:2.24
  for(const a of [-1,1])for(const b of [-1,1])
   cyl(sofa,oak,a*(length/2-.17),.172,b*.38,.078,.055,.34)
  bevel(sofa,dark,0,.303,0,length,.237,1.09,.093)
  bevel(sofa,c,0,.99,-.426,length,1.27,.366,.154).rotation.x=-.09
  for(let j=-1;j<=1;j++){
   const x=j*(length-.38)/3
   bevel(sofa,shade(c,1.34),x,.538,.14,(length-.39)/3,.29,.981,.13).userData.fabric=true
   bevel(sofa,c,x,1.085,-.216,(length-.39)/3,.956,.29,.131).rotation.x=-.11
   for(let k=-1;k<=1;k++)orb(sofa,amber,x+.166*k,1.29,-.093,.026)
  }
  for(const a of [-1,1]){
   const x=a*(length/2-.132)
   bevel(sofa,c,x,.693,.04,.281,.725,1.179,.124)
   cyl(sofa,amber,x,.935,.618,.102,.102,.049,24).rotation.x=pi/2
   const pillow=group(sofa,x*.594,.991,.097)
   pillow.rotation.set(-.23,a*.22,-a*.22)
   bevel(pillow,a===1?0xbd502c:0x23786c,0,0,0,.61,.601,.286,.129).userData.fabric=true
   box(pillow,amber,0,0,.148,.24,.24,.012).rotation.z=pi/4
   box(pillow,cream,0,0,.157,.16,.16,.013).rotation.z=pi/4
  }
 }
 const water=group(g,-1.86,0,1.12)
 cyl(water,0x23786c,0,.094,0,.237,.278,.172,32)
 cyl(water,amber,0,.181,0,.246,.25,.041,32)
 cyl(water,0x86dfe3,0,.204,0,.214,.214,.014,32).userData.water=true
 const tea=group(g,1.852,0,.63)
 cyl(tea,oak,0,.36,0,.093,.147,.72)
 cyl(tea,dark,0,.072,0,.264,.312,.105,24)
 cyl(tea,oak,0,.717,0,.385,.367,.087,32)
 cyl(tea,amber,0,.762,0,.37,.37,.016,32)
 for(const s of [-1,1]){
  cyl(tea,cream,0,.801,.185*s,.133,.097,.047,24)
  cyl(tea,cream,0,.891,.185*s,.099,.073,.134,24)
  cyl(tea,0x8c3f19,0,.962,.185*s,.084,.084,.01,24)
  ring(tea,cream,-.098,.904,.185*s,.044,.014)
 }
}
function bath(g){
 const tub=group(g,-2.391,0,.34)
 for(let j=-2;j<=2;j++)for(let k=-3;k<=3;k++)
  box(tub,(j+k)%2?0x72aca9:cream,j*.397,.015,k*.399,.39,.03,.392)
 for(const s of [-1,1])for(const f of [-1,1])orb(tub,amber,.354*s,.206,.612*f,.127,.21,.145)
 const profile=[[0,.22],[.36,.22],[.52,.295],[.642,.65],[.683,.864],[.732,.885],[.736,.935],[.684,.972],[.603,.939],[.565,.71],[.421,.354],[0,.354]]
 const porcelain=mesh(tub,new LatheGeometry(profile.map(([x,y])=>new Vector2(x,y)),48),0xfffaf0)
 porcelain.scale.z=1.69
 const surface=cyl(tub,0x67cfd0,0,.808,0,.576,.576,.012,44)
 surface.scale.z=1.69
 surface.userData.water=true
 for(let j=0;j<19;j++)orb(tub,0xdffafa,.372*sin(j*4),.819,.79*cos(j*3),.047+.061*cos(j)**2)
 limb(tub,amber,[0,.08,-1.33],[0,1.37,-1.33],.047)
 limb(tub,amber,[0,1.37,-1.33],[0,1.37,-.941],.047)
 limb(tub,amber,[0,1.37,-.941],[0,1.23,-.941],.057)
 for(const s of [-1,1]){
  limb(tub,amber,[0,1.135,-1.33],[s*.24,1.135,-1.33],.034)
  orb(tub,s===1?0xc34336:0x318ab9,s*.24,1.135,-1.33,.076)
 }
 limb(tub,amber,[-.912,1.89,-.526],[-.912,1.89,.596],.033)
 for(const z of [-.216,.28]){
  bevel(tub,z>0?cream:0x3a9796,-.911,1.495,z,.088,.84,.442)
  box(tub,amber,-.861,1.188,z,.01,.049,.441)
 }
 for(const s of [-1,1])limb(tub,amber,[-1.109,1.89,s*.54],[-.912,1.89,s*.54],.037)
}

function grocery(g){
 const stall=group(g,2.47,0,.65)
 stall.rotation.y=-pi/2
 const green=0x26755a
 // Striped canvas with a scalloped valance above the stepped fruit bins.
 for(const s of [-1,1]){
  bevel(stall,oak,1.29*s,1.37,-.54,.105,2.74,.105)
  limb(stall,oak,[1.29*s,1.86,-.54],[1.29*s,2.52,.78],.045)
 }
 for(let j=-6;j<=6;j++){
  const tint=j%2?cream:green,x=j*.214
  box(stall,tint,x,2.67,.112,.215,.056,1.55).rotation.x=.22
  box(stall,tint,x,2.415,.867,.215,.18,.046)
  orb(stall,tint,x,2.33,.867,.108,.095,.024)
 }
 for(let row=0;row<2;row++){
  const h=.65+row*.5,z=.49-row*.79
  bevel(stall,dark,0,h/2,z,2.59,h,.786)
  for(let j=-1;j<=1;j++){
   const bin=group(stall,j*.858,h,z)
   bin.rotation.x=.22
   bevel(bin,oak,0,0,0,.842,.093,.78)
   for(const side of [-1,1]){
    box(bin,pine,side*.402,.106,0,.043,.232,.782)
    for(const y of [.033,.16])box(bin,pine,0,y,side*.38,.824,.105,.036)
    for(const y of [.033,.16])orb(bin,amber,side*.369,y,.404,.014)
   }
   const kind=j+1+row*3
   const color=[0xe13328,0xff8923,0xbacf40,0x804479,0xffca34,0x509645][kind]
   for(let k=0;k<13;k++){
    const top=k>=9,n=top?k-9:k,count=top?2:3
    const x=(n%count-(count-1)/2)*.24,z=(Math.floor(n/count)-(count-1)/2)*.226
    const fruit=group(bin,x,.152+(top?.184:0),z)
    fruit.rotation.z=.24*sin(k*4+kind)
    const tint=shade(color,.88+.12*cos(k*7))
    orb(fruit,tint,0,0,0,.119,.115,.114)
    if(kind===2)orb(fruit,tint,0,.083,0,.079,.102,.078)
    if(kind===5){
     for(let i=-2;i<=2;i++)orb(fruit,0x93c849,i*.044,.053,0,.024,.089,.096).rotation.z=-i*.43
    }else if(kind!==1){
     limb(fruit,dark,[0,.09,0],[.017,kind===2?.213:.151,0],.01)
     orb(fruit,fern,-.03,kind===2?.19:.128,0,.062,.019,.035).rotation.z=-.44
    }
   }
  }
 }
}

// Brass produce scale with a dial facing the aisle and a shallow weighing pan.
function checkout(g){
 const scale=group(g,-2.55,.954,1.116)
 scale.rotation.y=pi/2
 bevel(scale,0x226054,0,.074,0,.66,.133,.527)
 bevel(scale,0x26755a,0,.285,0,.42,.41,.343)
 for(const [tint,r,z] of [[amber,.237,.187],[cream,.211,.216]])
  cyl(scale,tint,0,.316,z,r,r,.04,32).rotation.x=pi/2
 for(let j=-5;j<=5;j++){
  const a=j*.44
  box(scale,iron,.17*sin(a),.316+.17*cos(a),.241,.014,.047,.009).rotation.z=-a
 }
 limb(scale,0xbd3321,[0,.316,.251],[.102,.417,.251],.013)
 orb(scale,amber,0,.316,.252,.032)
 cyl(scale,amber,0,.537,0,.084,.078,.16)
 cyl(scale,amber,0,.662,0,.355,.173,.107,32)
 for(let i=-1;i<=1;i++)orb(scale,0xe64828,i*.17,.78,.04*cos(i*3),.104)
}

// The upper flight turns at a half landing below the floorboards.
function stairwell(g,c){
 const edge=.95,front=-1.69,back=-2.895
 const mid=(front+back)/2,run=.25,rise=.208
 const depth=front-back
 // Trim the boards at the opening and close off the underside of the floor.
 for(let j=-9;j<=9;j++){
  const start=j<3?-3.06:front
  bevel(g,shade(pine,.81+.062*sin(48*j)),j*.38,-.06,(3.06+start)/2,.377,.12,3.06-start,.01)
 }
 box(g,dark,-1.34,-.146,0,4.58,.06,6.12)
 box(g,dark,2.28,-.146,.685,2.66,.06,4.75)
 box(g,oak,2.22,-1.16,front+.056,2.56,2.34,.11)
 box(g,0x916143,2.22,-1.16,back-.05,2.56,2.34,.1)
 box(g,0x99715e,3.48,-1.16,mid,.11,2.34,depth)
 // A small brass lamp marks the turn below the upper floor.
 bevel(g,oak,3.4,-.63,mid,.09,.65,.48)
 const glass=new MeshBasicMaterial({color:0xffda87})
 cyl(g,glass,3.25,-.62,mid,.117,.153,.3,16)
 for(const a of [-1,1])cyl(g,amber,3.25,-.62+a*.16,mid,.154,.161,.053,16)
 cyl(g,dark,3.25,-.38,mid,.039,.158,.14,12)
 bevel(g,oak,edge-.057,-.031,mid,.13,.065,depth,.016)
 for(let j=0;j<9;j++){
  const x=edge+j*run,y=-j*rise
  const light=1-.065*j
  box(g,shade(oak,light),x,y-rise*.5,mid,.058,rise,depth)
  bevel(g,shade(pine,light),x+run*.5,y-rise-.033,mid,run+.046,.066,depth,.014)
  // Wrap the carpet over each nosing and down the riser.
  const fabric=shade(c,light)
  box(g,fabric,x+.032,y-rise*.5,mid,.014,rise,.64).userData.fabric=true
  bevel(g,fabric,x+run*.5,y-rise+.006,mid,run+.024,.022,.64,.009).userData.fabric=true
  for(const s of [-1,1]){
   box(g,amber,x+run*.5,y-rise+.019,mid+s*.285,run,.005,.017)
   box(g,amber,x+.04,y-rise*.5,mid+s*.285,.005,rise,.017)
  }
 }
 box(g,oak,3.31,-1.916,mid,.32,.09,depth)
 // Sloping grip on the wall and a level guard along the open edge.
 limb(g,dark,[edge,.85,back+.155],[3.22,-1.04,back+.155],.056)
 for(let j=0;j<3;j++){
  const x=edge+j,y=.85-j*rise/run
  limb(g,amber,[x,y-.035,back],[x,y-.035,back+.155],.027)
 }
 for(let j=0;j<=8;j++){
  const x=1.06+j*.29,end=j===0||j===8
  if(end){
   bevel(g,oak,x,.48,front,.168,1.04,.168,.018)
   for(const y of [.12,.89])bevel(g,dark,x,y,front,.21,.105,.21,.015)
   orb(g,amber,x,1.064,front,.095)
  }else{
   cyl(g,oak,x,.48,front,.038,.052,.92,12)
   for(const h of [.25,.71])orb(g,dark,x,h,front,.062,.11,.062)
  }
 }
 bevel(g,dark,2.22,.967,front,2.38,.119,.157,.045)
 bevel(g,oak,2.22,.08,front,2.35,.11,.136,.017)
}

// A separate interior layer uses the same local axes as the shop below.
export function loft(id){
 const [x,z,yaw,,c]=sites[id],root=new Group()
 root.scale.x=sites[id][5]??1
 root.position.set(x,floor(x,z),z)
 root.rotation.y=yaw
 const [s,f]=stairCorners[id]
 const g=group(root)
 g.scale.set(s,1,-f)
 stairwell(g,c)
 for(const side of [-1,1]){
  box(g,0xffefd2,side*3.6,1.54,0,.22,3.25,6.16)
  box(g,0xffefd2,0,2.47,side*3,7.2,5,.19)
  box(g,oak,0,.24,side*2.86,7.2,.46,.15)
  box(g,shade(oak,.73),side*1.8,3.87,0,4.11,.18,6.2).rotation.z=-side*.454
  for(const v of [-2.81,0,2.81]){
   bevel(g,dark,side*1.8,3.77,v,4.08,.221,.187).rotation.z=-side*.454
   bevel(g,oak,side*3.38,1.49,v,.18,3.01,.18)
  }
 }
 for(const [r,tint] of [[1.48,dark],[1.406,amber],[1.35,c],[.985,cream],[.929,c]])
  cyl(g,tint,0,.052-.025*r,.29,r,r,.026,40)
 // Small sitting area, a reading shelf and a bedside lamp.
 if(id===4){
  bath(g)
  const bed=group(g,totoBed.u,0,totoBed.v)
  const teal=0x26766f
  bevel(bed,dark,0,.082,0,1.15,.137,1.57,.068)
  bevel(bed,amber,0,.152,0,1.144,.037,1.565,.017)
  bevel(bed,cream,0,totoBed.height-.07,0,1.104,.14,1.508,.069).userData.fabric=true
  for(const side of [-1,1]){
   bevel(bed,teal,.491*side,.241,.075,.171,.224,1.409,.084).userData.fabric=true
   bevel(bed,amber,.491*side,.292,.075,.177,.026,1.391,.013)
  }
  bevel(bed,teal,0,.334,.691,1.13,.42,.193,.094).userData.fabric=true
  bevel(bed,0xe89346,0,.275,.504,.819,.174,.316,.086).userData.fabric=true
  // A paw-print badge on the foot of the basket.
  bevel(bed,teal,0,.165,-.771,1.125,.22,.082)
  orb(bed,cream,0,.142,-.816,.065,.043,.012)
  for(let j=-1;j<=1;j++)orb(bed,cream,j*.062,.219-.025*j*j,-.816,.022,.026,.01)
 }
 else{
  table(g,-2.72,.32,1.08,1.7)
  books(g,-3.1,.96,-.28)
  bouquet(g,-2.74,.96,.67,c)
  bevel(g,oak,-1.74,.316,.42,.61,.62,.64)
  bevel(g,c,-1.74,.676,.42,.68,.138,.68).userData.fabric=true
 }
 for(let j=0;j<3;j++){
  bevel(g,pine,-2.59,.32+j*.52,-2.36,1.44,.492,.78)
  orb(g,amber,-2.59,.32+j*.52,-1.928,.072)
 }
 vessel(g,-2.59,1.62,-2.36,c,.51)
 bevel(g,oak,2.59,.449,-1.049,1.02,.893,.74)
 cyl(g,amber,2.59,1.179,-1.049,.046,.12,.57)
 cyl(g,cream,2.59,1.498,-1.049,.182,.329,.366,18)
 const pane=group(g,0,1.97,2.856)
 pane.rotation.y=pi
 bevel(pane,dark,0,0,0,2.21,2.36,.16)
 const sky=new MeshBasicMaterial({color:0x96d9ff})
 box(pane,sky,0,0,.099,1.957,2.106,.073)
 orb(pane,new MeshBasicMaterial({color:0xffdb77}),-.43,.619,.153,.222,.222,.018)
 for(let j=0;j<9;j++){
  const x=(j-4)*.201
  const y=-.46+.15*sin(j)
  cyl(pane,0x226959,x,y,.172,.014,.182,.762)
  box(pane,fern,x,-.856,.158,.206,.37,.021)
 }
 for(const a of [-1,1]){
  orb(pane,cream,a*.47,.386,.145,.321,.103,.025)
  for(let j=0;j<4;j++)cyl(pane,c,a*(.917+j*.117),0,.29,.102,.128,2.45,10)
 }
 box(pane,oak,0,0,.192,2.08,.094,.081)
 box(pane,oak,0,0,.192,.094,2.18,.081)
 painting(g,id,c)
 // Leave room for the guest's curls beyond the pillow at the lodge.
 const extra=id===4?.5:0
 const center=.73+extra/2
 for(let a of [-1,1])for(let b of [-1,1]){
  cyl(g,oak,2.49+a*.69,.47,center+b*(1.24+extra/2),.071,.089,.94)
  orb(g,amber,2.49+a*.69,.99,center+b*(1.24+extra/2),.102)
 }
 bevel(g,dark,2.49,.368,center,1.53,.31,2.6+extra)
 bevel(g,cream,2.49,.596,center,1.538,.284,2.55+extra,.129)
 if(id===4){
  const pillow=bevel(g,cream,2.49,.86,1.82,1.44,.32,1.22,.15)
  pillow.rotation.x=-.26
  pillow.userData.fabric=true
 }else bevel(g,cream,2.49,.81,1.64,1.13,.24,.5,.105).userData.fabric=true
 bevel(g,c,2.49,.675,.338,1.594,.216,1.793,.095).userData.fabric=true
 for(let i=-2;i<=2;i++)box(g,amber,2.49+i*.242,.785,1,.145,.014,.145).rotation.y=.785
 return root
}

export function furnishing(parent,id,[x,z],purple,finish){
 const {oak,pine,dark}=finish??{oak:0x88502e,pine:0xb6713e,dark:0x492a26}
 const g=group(parent,x,0,z),teal=finish?.paint??0x17717a
 if(id===0){
  const seat=g
  seat.rotation.y=-pi/2
  for(const s of [-1,1]){
   for(const j of [-1,1])cyl(seat,oak,s*.53,.24,j*.51,.078,.061,.48)
   bevel(seat,teal,s*.622,.635,0,.22,.61,1.33,.108).userData.fabric=true
   orb(seat,amber,s*.622,.74,.66,.044)
  }
  bevel(seat,dark,0,.395,0,1.42,.21,1.21)
  bevel(seat,finish?.tint??0x5fb1aa,0,.58,.04,1.19,.26,1.16,.112).userData.fabric=true
  bevel(seat,teal,0,1.13,-.52,1.36,1.34,.31,.15).userData.fabric=true
  for(const s of [-1,0,1])orb(seat,amber,s*.34,1.41,-.36,.042)
  bevel(seat,finish?.tint??cream,.02,1.04,-.21,.75,.61,.25,.115).rotation.z=.15
  finish?.crown(seat,1.35,1.748,-.52)
  finish?.inlay(seat,.02,1.04,-.079,.227)
 }else if(id===1){
  const shelf=g
  box(shelf,finish?.paint??dark,0,1.42,-.28,1.95,2.84,.11)
  if(finish){
   bevel(shelf,teal,0,2.846,0,2.028,.26,.745)
   finish.crown(shelf,2,2.968,.235)
   finish.inlay(shelf,0,2.865,.39,.15)
  }
  for(const s of [-1,1])bevel(shelf,oak,s*.93,1.42,0,.126,2.84,.69)
  for(let j=0;j<5;j++){
   const y=.17+.659*j
   bevel(shelf,pine,0,y,0,2.04,.11,.74)
   box(shelf,amber,0,y,.376,2,.018,.012)
   if(j<4)books(shelf,j%2?-.14:-.81,y+.07,.07)
   if(j<4)vessel(shelf,j%2?-.54:.56,y+.07,.07,j%2?teal:cream,.49)
  }
 }else if(id===2){
  const bed=g
  finish?.crown(bed,1.72,1.685,-1.03)
  finish?.inlay(bed,0,1.381,-.939,.221)
  bevel(bed,oak,0,.36,0,1.93,.58,2.22)
  bevel(bed,pine,0,.92,-1.03,1.97,1.49,.15)
  for(const s of [-1,1]){
   cyl(bed,dark,s*.91,.92,-1.05,.08,.09,1.84)
   orb(bed,amber,s*.91,1.89,-1.05,.122)
  }
  bevel(bed,cream,0,.751,0,1.86,.39,2.15,.16).userData.fabric=true
  bevel(bed,cream,0,1.026,-.679,1.29,.22,.53,.107).userData.fabric=true
  bevel(bed,purple,0,.925,.328,1.98,.219,1.57,.091).userData.fabric=true
  for(const s of [-1,1])box(bed,amber,s*.768,1.039,.32,.047,.01,1.38)
  if(finish){
   finish.inlay(bed,0,1.055,.325,.439,true)
   for(const s of [-1,1])bevel(bed,finish.tint,0,1.039,.32+s*.637,1.828,.019,.085)
  }else for(let j=0;j<4;j++)box(bed,amber,0,1.038,.324,.088,.012,.827).rotation.y=j*pi/4
 }else{
  table(g,0,0,1.26,1.1,finish)
  if(finish){
   box(g,teal,.211,.95,0,.48,.019,1.098).userData.fabric=true
   finish.inlay(g,.211,.972,.322,.151,true)
  }
  bouquet(g,.23,.945,-.07,0xe47384)
  for(const s of [-1,1]){
   cyl(g,cream,-.32,.957,s*.25,.164,.151,.039)
   cyl(g,teal,-.32,1.071,s*.25,.107,.074,.205)
   cyl(g,oak,-.32,1.177,s*.25,.092,.092,.005)
  }
 }
}

export function houseGift(g,id){
 if(id===0)for(const s of [-1,1]){
  const x=s*3.36
  limb(g,iron,[x,2.82,5.07],[x,2.82,5.53],.04)
  cyl(g,amber,x,2.43,5.49,.04,.06,.75)
  orb(g,0xffdb68,x,2.04,5.49,.21,.36,.21).userData.litGlass=true
  for(const y of [1.736,2.337])cyl(g,dark,x,y,5.49,.19,.19,.08)
 }else if(id===1)for(const s of [-1,1]){
  const x=s*4.96
  bevel(g,0x17717a,x,.93,5.55,1.68,.38,.34)
  for(let j=-3;j<=3;j++)orb(g,j%2?0xfd88ad:cream,x+.213*j,1.19+.06*sin(j),5.58,.16,.18,.15)
 }else if(id===2){
  bevel(g,0x84517e,0,.024,2.41,2.42,.036,2.83)
  for(let j=0;j<8;j++)box(g,amber,0,.044,2.41,.056,.006,1.5).rotation.y=j*pi/8
 }else if(id===3){
  bevel(g,oak,2.6,1.18,4.59,1.82,.154,.55)
  for(let j=-2;j<=2;j++)orb(g,0xcd6935,2.6+j*.292,1.29,4.58,.142,.089,.142)
 }else if(id===4){
  const tree=group(g,orangePot[0],0,ranchDepth+orangePot[1])
  vessel(tree,0,0,0,0xae603b,.81)
  cyl(tree,oak,0,1.19,0,.08,.12,1.6)
  for(let j=0;j<12;j++){
   const x=.48*cos(j*2.4),z=.48*sin(j*2.4),y=2.04+.51*sin(j)
   orb(tree,j%2?fern:0x78ae5a,x,y,z,.57,.56,.63)
   orb(tree,0xff9932,1.99*x,y-.13,1.99*z,.147)
  }
 }else{
  orb(g,0x398286,1.45,.145,4,.61,.18,.51)
  orb(g,cream,1.45,.238,4,.48,.12,.407)
 }
}
