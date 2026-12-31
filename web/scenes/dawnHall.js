import {Color,ExtrudeGeometry,MeshStandardMaterial,PlaneGeometry,RingGeometry,Shape,ShapeGeometry,TorusGeometry} from 'three'
import {box,cyl,group,limb,mesh,orb} from '../../world.js'
import {batch} from '../rendering/batch.js'
import {dawnGlass} from '../rendering/dawnGlass.js'
import {lamp} from './materials.js'

const {PI,sin,cos}=Math
const gold=0xf1b450,brass=0xa95829,ivory=0xffda98,blue=0x284057,ink=0x392337
const blocks=[0xb45d41,0xc47855,0xa35242,0xbc6444,0xe89c69,0xcc8050]
const sandstone=[0xbf7756,0xc97a56,0xb46b4d,0xc17552,0xd88a5f,0xcb8059]
const honey=lamp(new Color(0xffc055).multiplyScalar(1.55))
const core=lamp(new Color(0xffde85).multiplyScalar(2.1))
const dawn=lamp(0xff7846),azure=lamp(0x70c8c6)

function disc(p,c,x,y,z,r,depth=.045){
 cyl(p,c,x,y,z,r,r,depth,32).rotation.x=PI/2
}
function ring(p,c,r,w,z){
 mesh(p,new RingGeometry(r-w,r,48),c,0,0,z)
}
export function sun(p,x,y,z,size){
 const halo=group(p,x,y,z)
 halo.scale.setScalar(size)
 disc(halo,ink,0,0,0,1)
 ring(halo,gold,.98,.049,.028)
 ring(halo,brass,.84,.034,.03)
 for(let k=0;k<16;k++){
  const a=k*PI/8
  orb(halo,k%2?gold:core,.65*sin(a),.65*cos(a),.065,.114,k%2?.167:.276,.065,true).rotation.z=-a
 }
 disc(halo,brass,0,0,.076,.499)
 disc(halo,gold,0,0,.109,.444)
 disc(halo,core,0,0,.146,.374)
}
function masonry(p,room,side,opening){
 for(const s of [-1,1]){
  const cut=opening?1.65:0,w=10.65-cut,x=s*(cut+w/2)
  box(p,0x613643,x,3.32,-10.58,w,6.72,.754)
  for(let j=0;j<9;j++){
   const length=w/6
   for(let k=0;k<=6;k++){
    const left=Math.max(0,k-j%2*.5),right=Math.min(6,k+1-j%2*.5)
    if(right<=left)continue
    const n=(j*7+k*(k+j+1)+side+room+s+2)%sandstone.length
    const c=j===0?0x673c39:sandstone[n]
    box(p,c,s*(cut+(left+right)*length/2),.372+j*.742,-10.167,(right-left)*length-.032,.71,.27+.013*n)
   }
  }
  box(p,0x57313b,x,.23,-9.88,w,.46,.61)
  box(p,brass,x,.47,-9.85,w,.079,.68)
  box(p,0xbf784d,x,.57,-9.85,w,.151,.75)
 }
}

// Repaired columns have darker drums and have lost their gold fluting.
function pillar(p,x,worn){
 const z=-9.88
 for(const [y,h,r,c] of [[.22,.44,.66,ink],[.48,.106,.684,brass],[.66,.24,.568,blue],[.84,.127,.612,gold]]){
  cyl(p,c,x,y,z,r,r+.02,h,8)
 }
 for(let j=0;j<6;j++){
  const y=1.316+.82*j
  cyl(p,worn?blocks[j]:j%2?0xe7a267:0xd89261,x,y,z,.444-j*.009,.453-j*.009,.811,12)
 }
 if(!worn){
  for(let j=-2;j<=2;j++){
   const a=j*PI/6
   limb(p,0xffcd87,[x+.431*sin(a),1.36,z+.431*cos(a)],[x+.384*sin(a),5.49,z+.384*cos(a)],.042,.036,5)
  }
  for(const y of [1.03,5.7]){
   cyl(p,blue,x,y,z,.483,.49,.267,12)
   for(const s of [-1,1])cyl(p,gold,x,y+s*.15,z,.502,.502,.063,12)
  }
 }
 for(const [y,w,c] of [[5.98,.55,brass],[6.18,.67,blue],[6.38,.728,gold]]){
  cyl(p,c,x,y,z,w,w-.087,.21,8)
 }
}

const wedge=new Shape()
wedge.absarc(0,0,1.421,.006,PI/11-.006,false)
wedge.absarc(0,0,1.144,PI/11-.006,.006,true)
wedge.closePath()
const voussoir=new ExtrudeGeometry(wedge,{depth:.21,curveSegments:3,bevelSize:.009,bevelThickness:.012,bevelSegments:1})
function recess(p,x,damaged,z=-9.955){
 const bay=group(p,x,0,z)
 box(bay,ink,0,2.71,0,2.36,3.86,.13)
 disc(bay,ink,0,4.64,.04,1.19)
 for(let k=0;k<11;k++){
  if(damaged&&k===8)continue
  const color=k===5?gold:[0xf1b379,0xd9965b,0xe4a16c][k%3]
  const block=mesh(bay,voussoir,color,0,4.64,k===5?.102:.041)
  block.rotation.z=k*PI/11
  if(k===5)block.scale.set(1.07,1.07,1)
 }
 for(const s of [-1,1]){
  box(bay,0xe9a36d,1.26*s,2.71,.138,.238,3.91,.239)
  box(bay,brass,1.123*s,2.71,.184,.06,3.91,.085)
  box(bay,gold,1.266*s,4.624,.192,.347,.142,.308)
 }
 box(bay,0xd78c58,0,.81,.188,2.89,.267,.46)
 box(bay,ivory,0,.96,.247,2.73,.077,.49)
 return bay
}

// The compact exterior has two bays between the entrance columns.
// Repeat them on the marsh side, behind the gallery's sunlit windows.
export function facadeWindows(building,shell,depth,masonry){
 const panes=group(building)
 panes.name='Dawn exterior windows'
 const map=dawnGlass(),plane=new PlaneGeometry(2.4,4.8)
 const glass=new MeshStandardMaterial({
  map,alphaTest:.5,roughness:.36,emissiveMap:map,emissive:0xffeada,emissiveIntensity:.52
 })
 for(const front of [true,false])for(const s of [-1,1]){
  const x=s*4.3
  if(!front)box(shell,masonry,x,2.61,-depth,5.38,4.32,.12)
  const bay=recess(shell,x,false,front?.193:-depth-.09)
  bay.position.y=.45
  bay.rotation.y=front?0:PI
  bay.scale.setScalar(.685)
  ring(group(bay,0,4.55,0),brass,.96,.044,.18)
  // Keep the UVs out of the shell's vertex-color batch.
  panes.attach(mesh(bay,plane,glass,0,3.4,.145))
 }
 batch(panes)
}
function hanging(recess,cloth){
 const bay=group(recess)
 bay.name='Dawn hanging'
 limb(bay,brass,[-1.14,5.28,.32],[1.14,5.28,.32],.055)
 for(let k=-4;k<=4;k++){
  const h=3.89-.12*Math.abs(k)
  const c=new Color(cloth).multiplyScalar(1+.2*cos(k*2))
  box(bay,c,k*.206,5.26-h/2,.26+.023*cos(k*2),.21,h,.097)
  box(bay,gold,k*.206,5.26-h,.315,.208,.082,.057)
 }
 for(const s of [-1,1]){
  box(bay,gold,s*.817,3.61,.37,.042,3.28,.043)
  orb(bay,gold,s*.823,1.77,.37,.072,.187,.072,true)
 }
}

// Tall sprigs and amphorae sit back in the recesses, behind the walkable edge.
function branches(bay,s){
 const vase=group(bay,0,1,0)
 vase.scale.set(1.74,1.67,1)
 urn(vase,0,0,1,blue)
 for(let j=-1;j<=1;j++){
  const y=4.77-.63*Math.abs(j)+.21*j*s
  const x=.619*j+.125*s
  limb(bay,brass,[0,2.791,.455],[x,y,.455],.027,.014,5)
  for(let k=0;k<7;k++){
   const t=.21+k*.125,dir=k%2?s:-s
   const leaf=orb(bay,k%2?0x5e9780:0x92ae69,t*x+.139*dir,2.78+(y-2.78)*t,.449,.099,.289,.089,true)
   leaf.rotation.z=-.676*dir
  }
 }
}
function urn(p,x,y,size,c){
 const pot=group(p,x,y,.45)
 pot.name='Dawn urn'
 pot.scale.setScalar(size)
 cyl(pot,brass,0,.085,0,.209,.262,.17)
 orb(pot,c,0,.488,0,.333,.475,.333)
 for(const h of [.381,.558])cyl(pot,gold,0,h,0,.339,.339,.057,12)
 cyl(pot,c,0,.915,0,.178,.164,.25)
 cyl(pot,gold,0,1.088,0,.259,.186,.111)
 cyl(pot,ink,0,1.144,0,.186,.186,.009)
}
function offerings(bay,flame,hand=1){
 for(const s of [-1,1])box(bay,blue,s*.683,1.18,.413,.236,.37,.547)
 box(bay,brass,0,1.397,.419,2.05,.16,.688)
 box(bay,gold,0,1.479,.419,2.094,.041,.723)
 if(flame){
  const bowl=group(bay,0,1.5,.416)
  bowl.scale.z=.568
  cyl(bowl,blue,0,.159,0,.222,.356,.318)
  cyl(bowl,brass,0,.441,0,.636,.244,.329,10)
  cyl(bowl,gold,0,.623,0,.631,.664,.132,10)
  for(let j=-2;j<=2;j++){
   const x=j*.151,h=.439-.107*Math.abs(j)
   orb(bowl,j%2?honey:dawn,x,.688+h*.574,0,.231,h*1.44,.299,true).rotation.z=-x
   orb(bowl,core,x,.688+h*.47,.236,.104,h,.105,true)
  }
 }else{
  urn(bay,-.596*hand,1.5,.79,blue)
  urn(bay,-.14*hand,1.5,.54,0xb94734)
  cyl(bay,brass,.57*hand,1.565,.514,.259,.184,.12)
  for(let j=-1;j<=1;j++)orb(bay,j?gold:0xed4c36,.57*hand+j*.113,j?1.68:1.79,.51,.113)
 }
 for(let j=0;j<3;j++){
  const x=(flame?-hand:hand)*(.759+j*.118),y=1.712+.078*sin(j*4)
  cyl(bay,ivory,x,(1.5+y)/2,.639,.054,.064,y-1.5)
  orb(bay,core,x,y+.064,.639,.039,.094,.041,true)
 }
}
// A brass star chart on blue cloth. The stars are fixed in the weave
// so only the three playable dials on the floor move or light up.
function chart(bay,hand){
 hanging(bay,0x1f385a)
 const sky=group(bay,0,4.06,.358)
 ring(sky,0xca9458,.692,.037,0)
 const orbit=mesh(sky,new RingGeometry(.615,.646,40),0xc39060,0,0,.01)
 orbit.scale.y=.41
 orbit.rotation.z=hand*.74
 for(const [x,y,r] of [[.32,.41,.071],[.12,.06,.16],[-.43,-.27,.083],[-.27,-.86,.078],[.36,-1.29,.102]]){
  orb(sky,ivory,x*hand,y,.032,r*.58,r,.037,true)
  orb(sky,ivory,x*hand,y,.032,r,.45*r,.037,true)
 }
 for(const s of [-1,1]){
  const x=.58*s
  limb(sky,brass,[x,-.61,0],[x,-1.32,0],.018)
  orb(sky,gold,x,-1.36,.01,.057,.112,.036,true)
 }
}

// The two woven feathers curve towards the central relief.
function plume(bay,hand){
 hanging(bay,0x882338)
 const vane=new Shape()
 vane.moveTo(-.54*hand,4.97)
 vane.bezierCurveTo(.38*hand,4.6,.51*hand,4.29,.48*hand,3.89)
 vane.lineTo(.25*hand,4.04)
 vane.quadraticCurveTo(.53*hand,3.63,.36*hand,3.16)
 vane.quadraticCurveTo(-.23*hand,3.44,-.36*hand,3.96)
 vane.lineTo(-.12*hand,3.8)
 vane.quadraticCurveTo(-.49*hand,4.2,-.54*hand,4.97)
 mesh(bay,new ShapeGeometry(vane),0xd8873e,0,0,.353)
 const spine=[[-.53,4.94],[-.14,4.37],[.17,3.8],[.35,3.22],[.4,2.88]]
 for(let j=1;j<spine.length;j++){
  const [x,y]=spine[j-1],[u,v]=spine[j]
  limb(bay,ivory,[x*hand,y,.374],[u*hand,v,.374],.027)
 }
}
function shrine(p,room){
 const relief=group(p,0,3.41,-9.84)
 disc(relief,ink,0,0,0,2.451,.35)
 ring(relief,brass,2.46,.254,.184)
 ring(relief,ivory,2.39,.058,.191)
 const orrery=room===4
 for(let j=0;j<32;j++){
  const a=j*PI/16
  orb(relief,j%2?brass:gold,2.096*sin(a),2.096*cos(a),.25,.088,j%2?.103:.28,.078,true).rotation.z=-a
 }
 sun(relief,0,0,.24,orrery?.95:1.81)
 if(orrery){
  for(const [r,a,c] of [[1.22,2.1,azure],[1.52,4.9,dawn],[1.82,.9,honey]]){
   ring(relief,gold,r,.034,.267)
   orb(relief,c,r*sin(a),r*cos(a),.31,.154)
  }
 }
 for(const s of [-1,1]){
  const x=2.28*s
  box(p,blue,x,2.8,-9.895,.61,5.48,.417)
  for(const y of [.73,5.291])box(p,gold,x,y,-9.846,.785,.17,.53)
  for(let j=0;j<3;j++)orb(p,gold,x,2.47+.531*j,-9.59,.167,.269,.074,true)
 }
}
const link=new TorusGeometry(.079,.022,4,8)
function pendant(p,x,y,z){
 const hook=group(p,x,y,z)
 const n=Math.ceil((6.79-y)/.147)
 for(let j=0;j<n;j++){
  const loop=mesh(hook,link,brass,0,.68+j*.147,0)
  loop.scale.y=1.46
  loop.rotation.y=j*PI/2+.32
 }
 cyl(hook,blue,0,.448,0,.101,.415,.341)
 cyl(hook,core,0,0,0,.296,.249,.55,8)
 for(const s of [-1,1])cyl(hook,gold,0,.294*s,0,.376,.366,.091,8)
 for(let k=0;k<6;k++){
  const a=PI*k/3
  cyl(hook,brass,.288*sin(a),0,.288*cos(a),.029,.029,.56,5)
 }
 cyl(hook,blue,0,-.47,0,.333,.081,.249)
 orb(hook,honey,0,-.662,0,.11,.19,.11,true)
}
export function cornice(p,side,opening){
 for(const [y,h,w,c] of [[6.57,.25,1.15,brass],[6.89,.413,1.29,blue],[7.12,.102,1.42,gold],[7.34,.34,1.51,0x793c35]]){
  box(p,c,0,y,-10.074,21.46,h,w)
 }
 for(let k=-18;k<=18;k++){
  box(p,k%2?0xbb7044:0xe29c56,k*.548,6.85,-9.36,.241,.267,.241)
 }
 // The ribs run along the walls, outside both the orbit and the map view.
 for(const x of [-6.38,0,6.38]){
  const arch=group(p,x,6.61,-9.63)
  for(let k=0;k<14;k++){
   const a=(k+.5)*PI/14
   box(arch,blocks[k%6],3.21*cos(a),3.21*sin(a),0,.39,.748,.744).rotation.z=a
  }
  for(const r of [3.07,3.37])mesh(arch,new RingGeometry(r-.056,r,36,1,0,PI),gold,0,0,.378)
  orb(arch,ivory,0,3.19,.433,.25,.463,.181,true)
 }
 for(const s of [-1,1]){
  const x=s*(side===0?6.39:3.16)
  limb(p,brass,[x,6.36,-9.65],[x,6.98,-8.86],.094)
  box(p,blue,x,7.061,-9.39,.36,.27,1.64)
  pendant(p,x,side===0?4.54+s*.24:4.69,-8.86)
  if(opening){
   // The side arches expose the returns of the staircase from above.
   const z=side===2?-8.43:-9
   for(let j=0;j<6;j++){
    const h=j*.71+.44
    for(let k=0;k<3;k++)box(p,sandstone[(j*3+k)%6],s*1.586,h,z-.42-.847*k,.145,.693,.825)
   }
   if(side!==2)limb(p,gold,[s*1.478,.42,z],[s*1.478,1.438,z-2.57],.055)
  }
 }
}
// The smaller Dawn chambers use their existing stone arches. Closed
// shutters fill the side bays and a planted urn marks each blind wall.
export function dawnAlcove(wall,x,z){
 const bay=group(wall,x,0,z+.098)
 box(bay,blue,0,2.78,0,2.389,3.79,.075)
 disc(bay,blue,0,4.67,0,1.189)
 if(!x)return branches(bay,1)
 for(const s of [-1,1]){
  box(bay,0x215260,s*.57,2.82,.074,1.08,3.64,.06)
  for(let j=0;j<8;j++){
   box(bay,0x35686b,s*.57,2.07+j*.306,.124,.897,.274,.075).rotation.x=.31
  }
  for(const y of [1.73,4.53]){
   box(bay,brass,s*.57,y,.154,1.1,.107,.07)
   for(const x of [.2,.92])orb(bay,gold,s*x,y,.205,.057)
  }
 }
}
export function dawnWall(wall,room,side,opening){
 masonry(wall,room,side,opening)
 const gallery=room===0,lateral=side%2===1
 for(const s of [-1,1]){
  const worn=side===0
  for(const k of [3.16,6.406])pillar(wall,s*k,worn&&k===6.406)
  if(s<0)pillar(wall,-9.66,false)
  const bay=recess(wall,s*4.78,false)
  const nearEntry=side===1&&s<0||side===3&&s>0
  if(gallery&&!lateral)ring(group(bay,0,4.55,0),brass,.96,.044,.18)
  else if(room===4&&(side===0||nearEntry))chart(bay,s)
  else if(room===2&&side===0)plume(bay,s)
  else hanging(bay,side===2?0x9c213b:0x20626e)
  if(gallery||side===0||nearEntry)offerings(bay,lateral||room===2&&side===0,s)
  else{
   urn(bay,-.42*s,1,.965,blue)
   urn(bay,.15*s,1,.654,brass)
  }
  const niche=recess(wall,s*8.03,worn)
  if(!lateral){
   hanging(niche,0x9e2538)
   offerings(niche,false,s)
  }else branches(niche,s)
 }
 if(!opening){
  if(side===0)shrine(wall,room)
  else for(const y of [1.35,5.99]){
   box(wall,blue,0,y,-9.93,5.78,.28,.3)
   box(wall,brass,0,y+.17,-9.89,5.78,.085,.37)
   box(wall,gold,0,y-.073,-9.77,5.78,.046,.064)
  }
 }
}
