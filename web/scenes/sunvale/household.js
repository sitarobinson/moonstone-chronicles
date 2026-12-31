import {box,cyl,group,orb,limb,pi} from '../../../world.js'
import {joinery} from './joinery.js'
import {layout,kitBed,bathFixtures,furniture} from '../../gameplay/lane.js'
import {bevel,ring,bouquet,vessel,books,table,painting,furnishing} from './homes.js'

const oak=0x914e32,pine=0xc57946,dark=0x542e2c,cream=0xfff1cd,gold=0xf8b752,
 enamel=0xfff9e4,iron=0x343446,water=0x7ccada
const accent=[0,0x895599,0x398571,0xad4836]

function cushion(...args){
 const pad=bevel(...args)
 pad.userData.fabric=true
 return pad
}

const classic={oak,dark,pine}
function sofa(g,c,finish){
 const {dark}=finish??classic
 g.rotation.y=pi/2
 for(const s of [-1,1]){
  for(const t of [-1,1])cyl(g,dark,1.31*s,.19,t*.47,.073,.053,.38)
  cushion(g,c,s*1.439,.739,0,.326,.722,1.342,.154)
  cushion(g,c,s*.63,1.07,-.483,1.254,1.16,.386,.19)
  for(const t of [-1,1])orb(g,gold,s*.63+.265*t,1.24,-.29,.039)
  cushion(g,cream,s*.614,.611,.119,1.227,.294,1.051,.11)
  cushion(g,finish?.tint??0xe89654,s*.934,1.043,-.101,.584,.568,.25,.115).rotation.z=.29*s
  if(finish)finish.crown(group(g,s*.628,0,0),1.23,1.61,-.486)
  finish?.inlay(g,s*.934,1.043,.032,.199)
 }
 bevel(g,dark,0,.38,0,3.09,.246,1.231)
}

function tap(g,x,y,z){
 limb(g,gold,[x,y,z],[x,y+.321,z],.037)
 limb(g,gold,[x,y+.321,z],[x,y+.321,z+.239],.037)
 cyl(g,gold,x,y+.273,z+.239,.044,.055,.117)
 for(const s of [-1,1]){
  cyl(g,gold,x+s*.16,y+.051,z,.032,.044,.108)
  orb(g,s>0?0x5591bc:0xc84e37,x+s*.16,y+.114,z,.059)
 }
}

function kitchen(g,c,finish){
 const {dark,oak}=finish??classic
 g.rotation.y=-pi/2
 // Keep the counter at working height and fit the whole set on a short wall.
 const length=layout[5][3]-.05
 bevel(g,dark,0,.49,0,length-.06,.96,.98)
 bevel(g,cream,0,.992,0,length,.113,1.12)
 for(let j=0;j<6;j++)for(let k=0;k<3;k++){
  box(g,(j+k)%2?(finish?.tint??0xd9e5cb):enamel,(j-2.5)*.396,1.2+k*.326,-.496,.386,.316,.083).userData.plaster=true
 }
 for(const s of [-1,1]){
  const x=.54+s*.298
  bevel(g,c,x,.521,.48,.587,.899,.112)
  bevel(g,finish?.oak??cream,x,.515,.537,.471,.716,.035)
  finish?.inlay(g,x,.484,.564,.168)
  orb(g,gold,.54+s*.103,.762,.554,.043)
 }
 bevel(g,iron,-.635,.515,.48,1.055,.916,.112)
 bevel(g,dark,-.635,.462,.533,.925,.497,.058)
 bevel(g,0x5b4643,-.635,.462,.558,.806,.371,.021)
 box(g,gold,-.635,.753,.567,.798,.046,.048)
 for(const s of [-1,1]){
  const x=-.635+s*.26
  cyl(g,iron,x,1.069,0,.233,.219,.065,20)
  cyl(g,gold,x,.872,.546,.063,.063,.084).rotation.x=pi/2
  box(g,iron,-.895+s*.227,1.214,0,.139,.063,.094)
 }
 cyl(g,c,-.895,1.233,0,.232,.209,.284,18)
 cyl(g,cream,-.895,1.403,0,.176,.247,.061,18)
 orb(g,dark,-.895,1.465,0,.065,.053,.065)
 bevel(g,0xc2c4b8,.536,1.061,.092,.995,.041,.778)
 bevel(g,water,.536,1.083,.092,.859,.029,.641).userData.water=true
 tap(g,.536,1.06,-.362)
 bevel(g,oak,0,2.064,-.277,length-.04,.112,.554)
 for(let j=0;j<3;j++){
  const x=j*.411+.101
  cyl(g,j%2?cream:c,x,2.321,-.28,.16,.154,.39,14)
  cyl(g,oak,x,2.542,-.28,.173,.162,.052)
  orb(g,gold,x,2.59,-.28,.049)
 }
 vessel(g,-.89,2.121,-.266,0xda794c,.438)
 vessel(g,-.444,2.121,-.266,c,.656)
}

function dining(g,c,finish){
 const {oak,pine}=finish??classic
 table(g,0,0,1.857,1.53,finish)
 box(g,c,0,.953,0,.462,.018,1.543)
 bouquet(g,0,.961,0,0xd86155)
 for(const s of [-1,1]){
  const chair=group(g,0,0,1.122*s)
  if(s<0)chair.rotation.y=pi
  for(const t of [-1,1]){
   cyl(chair,oak,t*.341,.721,.308,.046,.056,1.454)
   cyl(chair,oak,t*.341,.277,-.277,.054,.044,.55)
   orb(chair,gold,t*.341,1.471,.308,.074)
  }
  bevel(chair,pine,0,.551,0,.79,.127,.736)
  cushion(chair,c,0,.638,0,.707,.125,.675,.057)
  if(finish){
   bevel(chair,c,0,1.153,.309,.682,.484,.096)
   finish.crown(chair,.61,1.4,.31)
   finish.inlay(chair,0,1.156,.366,.173)
  }else for(const y of [1,1.322])bevel(chair,oak,0,y,.309,.707,.198,.093)
  cyl(g,enamel,0,.989,.453*s,.24,.174,.043,20)
  cyl(g,pine,0,1.02,.453*s,.2,.2,.021,20)
  cyl(g,c,.424*s,1.06,.497*s,.116,.086,.219,14)
 }
}

function ceramic(...args){
 const part=bevel(...args)
 part.userData.plaster=true
 return part
}

function bathroom(g,c,finish){
 // Tiled alcove and towel rail along the back wall.
 for(let row=0;row<5;row++)for(let k=-2;k<=2;k++)
  ceramic(g,row===3?c:(row+k)%2?(finish?.tint??0xc4dbd4):enamel,k*.53,.816+row*.362,-.699,.522,.354,.055,.019)
 for(const s of [-1,1])limb(g,gold,[s*.744,2.373,-.68],[s*.744,2.373,-.522],.038)
 limb(g,gold,[-.797,2.373,-.522],[.797,2.373,-.522],.038)
 for(const s of [-1,1]){
  cushion(g,s<0?c:cream,s*.321,1.992,-.512,.561,.848,.094)
  cushion(g,s<0?cream:c,s*.321,1.682,-.457,.554,.048,.018)
 }
 ceramic(g,finish?.paint??enamel,0,.484,0,2.292,.794,1.158,.217)
 if(finish){
  for(const x of [-.564,0,.564])finish.inlay(g,x,.48,.588,.176)
  finish.crown(g,2.53,2.451,-.678)
 }
 ceramic(g,cream,0,.846,0,2.39,.186,1.253,.092)
 ceramic(g,water,0,.935,0,2.088,.031,.965,.015).userData.water=true
 tap(g,0,.93,-.503)
 for(const side of [-1,1])for(const s of [-1,1])orb(g,gold,side*.907,.139,s*.45,.129,.137,.115)
 const [[x,z],[a,b]]=bathFixtures
 const sink=group(g,x-layout[7][0],0,z-layout[7][1])
 sink.rotation.y=pi/2
 cyl(sink,cream,0,.419,0,.173,.202,.858,16)
 ceramic(sink,enamel,0,.917,0,1.155,.192,.682,.087)
 orb(sink,water,0,1.007,.038,.451,.022,.239).userData.water=true
 tap(sink,0,1.015,-.247)
 cyl(sink,0x9dc7d2,0,1.973,-.312,.491,.491,.054,32).rotation.x=pi/2
 ring(sink,gold,0,1.973,-.272,.488,.046)
 const wc=group(g,a-layout[7][0],0,b-layout[7][1])
 wc.rotation.y=-pi/2
 ceramic(wc,cream,0,.737,-.287,.61,.782,.215)
 orb(wc,enamel,0,.346,.029,.353,.373,.412)
 ceramic(wc,cream,0,.662,.068,.751,.089,.738)
 box(wc,gold,-.156,.974,-.156,.138,.057,.05)
}

function laundry(g,c,finish){
 const {oak,pine}=finish??classic
 finish?.inlay(g,.65,.457,.524,.201)
 ceramic(g,finish?.tint??enamel,-.56,.702,0,1.149,1.394,1.05,.084)
 ceramic(g,c,-.56,1.177,.532,1.06,.296,.065)
 for(let j=0;j<3;j++)cyl(g,j?cream:gold,-.921+j*.318,1.179,.589,.073,.073,.083,12).rotation.x=pi/2
 cyl(g,0x344d64,-.56,.583,.54,.382,.382,.052,26).rotation.x=pi/2
 ring(g,0xa5b9c2,-.56,.583,.587,.377,.075)
 orb(g,water,-.56,.48,.575,.286,.169,.048)
 for(let j=0;j<3;j++)cushion(g,j%2?c:cream,-.56,1.467+j*.128,0,.813,.13,.623,.059)
 cyl(g,pine,.648,.44,.078,.503,.362,.872,14)
 for(let j=0;j<6;j++)ring(g,oak,.648,.124+.142*j,.078,.397+.022*j,.024).rotation.x=pi/2
 for(let j=0;j<3;j++)orb(g,j===1?c:cream,.408+j*.22,.876,.078,.225,.154+j*.037,.32)
 box(g,oak,0,2.246,-.292,2.394,.112,.567)
 for(let j=0;j<3;j++)vessel(g,-.778+j*.44,2.302,-.254,j?c:0xed9843,.526-.082*j)
 limb(g,gold,[.239,2.117,-.119],[1.132,2.117,-.119],.028)
 for(const s of [-1,1])cushion(g,s>0?cream:c,.676+s*.197,1.659,-.141,.363,.962,.095)
}

function desk(g,c,finish){
 const {oak}=finish??classic
 table(g,0,-.323,1.78,.985,finish)
 if(finish){
  bevel(g,c,0,.601,.038,1.229,.29,.252)
  for(const s of [-1,1])orb(g,gold,s*.426,.605,.181,.052)
  finish.inlay(g,0,.612,.179,.113)
  finish.inlay(g,0,.638,.43,.222,true)
 }
 books(g,-.872,.952,-.519)
 for(let j=0;j<3;j++)box(g,cream,.184,.957+.015*j,-.208,.657,.011,.512).rotation.y=.13*j
 cyl(g,oak,.602,.995,-.487,.157,.16,.081)
 cyl(g,gold,.602,1.247,-.487,.034,.034,.491)
 cyl(g,c,.602,1.524,-.487,.111,.284,.281,12)
 cyl(g,oak,0,.258,.43,.159,.262,.516,10)
 cyl(g,c,0,.552,.43,.384,.384,.147,18)
}

const sets=[sofa,kitchen,dining,bathroom,laundry,desk]
export function placeFurniture(g,id,i,spot=layout[furniture[id].type]){
 const piece=furniture[id],j=piece.type
 const finish=piece.style?joinery(piece):null
 const c=finish?.paint??accent[i]
 if(j<4)return furnishing(g,j,spot,c,finish)
 sets[j-4](group(g,spot[0],0,spot[1]),c,finish)
}

// The top-down editor and the cottage share the same local pivots.
export function positionItem(item,pose){
 item.visible=!!pose
 if(pose){
  item.position.set(pose.u,0,pose.v)
  item.rotation.y=-pose.turn*pi/2
 }
}

export function household(g,i){
 layout.forEach((_,j)=>placeFurniture(g,j,i))
 painting(g,i===2?3:2,accent[i],-5.882,2.664,-4.825)
 painting(g,i===2?5:1,accent[i],5.788,2.654,-4.825)
 if(i===2){
  furnishing(g,2,kitBed,0xd05f80)
  const toy=group(g,6.41,1.208,-3.977)
  orb(toy,0xd89c57,0,.069,0,.23,.256,.174)
  orb(toy,0xe8b56a,0,.368,0,.24,.216,.197)
  for(const s of [-1,1]){
   orb(toy,0xd79b5e,s*.164,.51,0,.094)
   orb(toy,dark,s*.091,.377,.181,.023)
   orb(toy,0xd79b5e,s*.169,-.055,.125,.095)
  }
  orb(toy,cream,0,.304,.195,.103,.069,.049)
  orb(toy,dark,0,.324,.238,.029)
 }
 for(const [x,z,width,depth] of [[-4.096,2.72,4.276,3.459],[-4.482,-2.663,2.19,2.847],[4.79,-2.32,2.559,2.183]]){
  cushion(g,accent[i],x,.018,z,width,.035,depth)
  bevel(g,gold,x,.038,z,width-.181,.009,depth-.196)
  cushion(g,accent[i],x,.045,z,width-.243,.009,depth-.261)
 }
 // A round wall clock above the sofa.
 const clock=group(g,-7.082,2.39,2.86)
 clock.rotation.y=pi/2
 cyl(clock,cream,0,0,0,.607,.607,.081,32).rotation.x=pi/2
 ring(clock,oak,0,0,.042,.607,.078)
 for(let j=0;j<60;j++){
  const mark=group(clock)
  mark.rotation.z=j*pi/30
  if(j%5)box(mark,oak,0,.515,.06,.014,.038,.018)
  else box(mark,dark,0,.481,.06,.035,.105,.025)
 }
 orb(clock,gold,0,0,.148,.058)

 // Keep the dial in the wall mesh. Only the hands need to turn.
 const pivot=clock.clone(false)
 pivot.name='Wall clock'
 const hour=group(pivot,0,0,.081),minute=group(pivot,0,0,.133)
 hour.name='Hour hand'
 minute.name='Minute hand'
 limb(hour,dark,[0,-.04,0],[0,.29,0],.034,.026,10)
 limb(minute,dark,[0,-.04,0],[0,.42,0],.021,.014,10)
 return {pivot,hour,minute}
}
