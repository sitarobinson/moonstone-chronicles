import {CatmullRomCurve3,Color,ExtrudeGeometry,Shape,TubeGeometry,LatheGeometry,Vector2,Vector3} from 'three'
import {group,mesh,box,limb,orb,cyl,pi,sin,cos} from '../../../world.js'
import {hairLocks} from '../hair.js'
import {bow} from '../wardrobe.js'
import {puff,tailored} from './details.js'

const cream=0xffedcc,brass=0xffbd50,berry=0xc93936,indigo=0x303050
const main=0x722454,light=0x923578,shade=0x59204b
const shine={highlight:true,glint:.47,flat:.56}

// The hair is built in head space, facing -Z. Keep bows, pins and clips
// on the head so only the strands receive the combed fibre material.
function cap(locks,color){
 puff(locks,color,0,.092,.092,.439,.428,.395)
 puff(locks,color,0,.265,-.051,.399,.254,.32)
 return hairLocks(locks,new Color(color),{detail:18})
}
function nape(lock,length){
 for(let j=-6;j<=6;j++){
  const a=.244*j,x=sin(a),z=cos(a),l=length+.024*cos(4*j)
  lock([[0,.489,.035],[x*.281,.412,.057+z*.256],[x*.413,.165,.082+z*.39],
   [x*.424,-l*.53,.068+z*.388],[x*.37,-l,.071+z*.306]],.116,j%2?main:light,{crown:true,flat:.51})
 }
}

function ivy(head,locks,[coat,,hair]){
 const lock=cap(locks,hair)
 // Gather the back from left to right into the braid.
 for(let j=-7;j<=7;j++){
  const a=j*.214,x=sin(a),z=cos(a)
  lock([[-.092,.47,.031],[x*.284,.415,.025+z*.288],[x*.424,.14,.062+z*.394],
   [.422*sin(a+.34),-.017,.061+.395*cos(a+.34)],
   [.418*sin(.7+.52*a),-.143+.081*x,.075+.358*cos(.7+.52*a)],
   [.414,-.183,.065]],.115,j%2?main:light,{crown:true,flat:.55})
 }
 // Two unequal waves meet above the right brow.
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const f=j*.073
   lock([[-.119,.442,.078],[-.094+s*.12,.451,-.157+f],
    [s*.176,.315+f,-.355+f],[s*.346,.182+f,-.297+f],[s*.424,.08,-.072+f]],.118,j===0?light:main,shine)
  }
  lock([[s*.308,.28,-.18],[s*.394,.119,-.22],[s*.388,-.052,-.218],
   [s*.44,-.199,-.24],[s*.389,-.272,-.205]],.072,light,{drape:true})
 }
 lock([[-.141,.393,-.161],[-.042,.286,-.375],[.153,.177,-.421],[.334,.164,-.314],[.42,.227,-.13]],.081,light,shine)
 // Interleaved plaits curve over one shoulder. Each section tucks beneath the next.
 const braid=[[.39,.094,.184],[.445,-.044,.046],[.468,-.174,-.099],[.452,-.303,-.217],
  [.404,-.422,-.304],[.35,-.524,-.361],[.288,-.62,-.391]]
 for(let j=0;j<braid.length-1;j++){
  const [x,y,z]=braid[j],[u,v,w]=braid[j+1],s=j%2?1:-1,r=.103-.006*j
  puff(locks,hair,x,y,z,r*1.13,r*1.34,r*1.12)
  const turn=puff(locks,j%2?0xa74b26:0x8a361c,(x+u)/2+s*r*.27,(y+v)/2,(z+w)/2-r*.41,r*.924,r*1.47,r)
  turn.rotation.z=-s*.67
  turn.rotation.x=.49
 }
 cyl(head,brass,.295,-.602,-.389,.086,.074,.069,16).rotation.z=-.43
 bow(head,.286,-.611,-.454,coat,.472)
 lock([[.309,-.563,-.392],[.303,-.659,-.401],[.297,-.736,-.408],[.216,-.785,-.39]],.087,light)
 const comb=group(head,-.345,.232,-.324)
 comb.rotation.y=.46
 for(let j=0;j<3;j++){
  puff(comb,j===1?brass:0x91dc9c,.015*j,.045*j,-.023,.034,.071,.019).rotation.z=j*.79-1.4
 }
 puff(comb,coat,-.025,-.032,-.036,.042)
}

function kit(head,locks,[,,hair]){
 const lock=cap(locks,hair)
 nape(lock,.264)
 // Rounded bob with turned-up ends, short scalloped fringe and a cowlick.
 for(const s of [-1,1]){
  for(let j=0;j<4;j++){
   const z=.104*j
   lock([[0,.471,.042],[.302*s,.376,-.123+z*.69],[.411*s,.125,-.204+z],
    [.436*s,-.105,-.197+z],[.42*s,-.217-.021*cos(j),-.18+z],[.474*s,-.212-.03*cos(j),-.139+z]],.115,j%2?shade:main,{crown:true})
  }
 }
 for(let j=-3;j<=3;j++){
  const u=j*.101
  lock([[-.05,.481,.01],[u*.62,.43,-.226],[u,.296-.006*j*j,-.383+.012*j*j],
   [u+.04,.21-.009*j*j+.016*cos(j*3),-.391+.01*j*j],
   [u+.087,.172-.007*j*j+.012*cos(j*3),-.363+.01*j*j]],.104,j%2?light:main,{...shine,drape:true})
 }
 lock([[.017,.433,0],[.02,.555,-.046],[.103,.638,-.087],[.184,.591,-.095]],.041,light)
 const ribbon=group(head,-.309,.389,-.264)
 ribbon.rotation.z=.59
 ribbon.rotation.y=.38
 bow(ribbon,0,0,0,berry,.94)
 for(const s of [-1,1])for(let j=0;j<3;j++)
  puff(ribbon,cream,s*(.112+.042*cos(j*2.1)),.017+.032*sin(j*2.1),-.052,.01)
}

const rose=0xe96591,petal=0xffaec2,lace=0xfff5e9
function heartPin(parent,x,y,z,size,color){
 const shape=new Shape()
 shape.moveTo(0,-1)
 shape.bezierCurveTo(-.36,-.69,-1,-.29,-1,.28)
 shape.bezierCurveTo(-1,.96,-.29,1,0,.48)
 shape.bezierCurveTo(.29,1,1,.96,1,.28)
 shape.bezierCurveTo(1,-.29,.36,-.69,0,-1)
 const pin=mesh(parent,new ExtrudeGeometry(shape,{depth:.18,bevelSize:.07,bevelThickness:.09,bevelSegments:2,curveSegments:6}),color,x,y,z)
 pin.scale.setScalar(size)
 return pin
}

function poppy(head,locks,[,,hair]){
 const lock=cap(locks,hair)
 // A soft bell of overlapping curls turns under at the nape.
 for(let j=-8;j<=8;j++){
  const a=.217*j,x=sin(a),z=cos(a),drop=.036*cos(2.5*j)
  lock([[0,.49,.038],[.32*x,.387,.059+.26*z],[.424*x,.09,.056+.394*z],
   [.453*x,-.096,.064+.398*z],[.43*x,-.246+drop,.081+.338*z],
   [.329*x,-.284+drop,.068+.30*z],[.30*x,-.219,.026+.22*z]],.134,j%2?light:main,{crown:true,flat:.61})
 }
 for(const s of [-1,1]){
  lock([[.01,.493,.052],[.285*s,.412,-.158],[.428*s,.256,-.186],
   [.474*s,.068,-.173],[.411*s,-.04,-.231],[.339*s,-.025,-.26]],.142,main,{...shine,drape:true})
  lock([[0,.518,.026],[.174*s,.443,-.239],[.322*s,.286,-.329],[.39*s,.128,-.312],
   [.423*s,.012,-.277],[.324*s,-.029,-.299]],.13,light,{...shine,drape:true})
 }
 // Blunt, side-swept fringe and a single curled cowlick.
 for(const j of [-1,1,0]){
  const x=j*.118
  lock([[.027,.482,.055],[.067+.49*x,.484,-.169],[.051+x,.364,-.345],
   [.035+x,.211,-.408],[-.031+x,.118+.047*j*j,-.409],[-.1+x,.112+.05*j*j,-.365]],
   j?.103:.124,j?main:light,{...shine,drape:true})
 }
 lock([[-.016,.445,-.09],[.022,.587,-.145],[.124,.639,-.17],
  [.227,.591,-.195],[.22,.508,-.22],[.164,.491,-.248]],.037,light)
 const ribbon=group(head,-.333,.29,-.391)
 ribbon.rotation.set(.24,.36,.32,'YXZ')
 ribbon.scale.setScalar(.874)
 bow(ribbon,0,0,0,rose,1)
 for(const s of [-1,1]){
  const loop=group(ribbon,.118*s,.019,-.014)
  loop.rotation.z=.34*s
  puff(loop,petal,0,0,-.006,.106,.078,.05)
  puff(loop,lace,0,.026,-.035,.101,.018,.019)
 }
 heartPin(ribbon,0,0,-.103,.045,lace)
 const clip=group(head,.317,.21,-.419)
 clip.rotation.set(.21,-.56,-.24,'YXZ')
 heartPin(clip,0,0,0,.05,brass)
 heartPin(clip,0,.002,-.012,.039,lace)
}

function otis(head,locks,[,,hair]){
 const lock=cap(locks,hair)
 nape(lock,.259)
 puff(locks,hair,.036,.37,-.046,.315,.18,.232)
 const silver=hairLocks(locks,new Color(0xb5b0b0),{detail:18})
 // A high, swept-back quiff with silver sideburns and a short scalloped beard.
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const v=.071*j
   silver([[.232*s,.317,-.14],[.374*s,.245,-.21+v],[.426*s,.125,-.175+v],
    [.399*s,-.05,-.163+v],[.351*s,-.178,-.13+v]],.082,main)
  }
  silver([[.288*s,.38,-.145],[.411*s,.273,-.188],[.492*s,.154,-.077],[.498*s,.19,.012]],.107,shade,shine)
 }
 lock([[-.292,.193,-.251],[-.171,.349,-.32],[.088,.437,-.25],[.297,.359,-.21],[.441,.212,-.101]],.202,shade,shine)
 lock([[-.303,.199,-.237],[-.29,.361,-.251],[-.133,.514,-.161],[.166,.552,-.104],[.338,.472,.029]],.124,light,shine)
 lock([[-.292,.193,-.248],[-.148,.416,-.363],[.121,.454,-.309],[.299,.345,-.224],[.427,.31,-.081]],.151,main,shine)
 lock([[-.288,.169,-.29],[-.094,.271,-.436],[.079,.277,-.42],[.283,.236,-.31],[.389,.272,-.191]],.101,light,shine)
 lock([[-.254,.242,-.291],[-.074,.402,-.409],[.134,.419,-.355],[.337,.279,-.289],[.409,.114,-.176]],.087,main,shine)
 silver([[-.276,.2,-.313],[-.175,.325,-.411],[-.013,.338,-.441],[.159,.317,-.413],[.3,.246,-.292]],.044,light,shine)
 for(let j=-5;j<=5;j++){
  const u=j*.056,f=Math.abs(j)/5
  const tuft=puff(locks,j%2?0xb2adb1:0xc7c6cd,u,-.363+.169*f*f,-.277+.09*f*f,.078,.108,.074)
  tuft.rotation.z=-j*.115
 }
}

function rowan(head,locks,[,,hair]){
 const lock=cap(locks,hair)
 // Stagger the curls over the crown and shorten them towards the neck.
 for(let row=0;row<4;row++){
  const count=[8,10,10,9][row],radius=[.238,.338,.375,.335][row]
  for(let j=0;j<count;j++){
   const a=(j-(count-1)/2)*.37+.071*sin(j*3+row),r=.147-.012*row
   const x=sin(a)*radius,z=.096+cos(a)*radius,y=.408-.145*row+.029*sin(5*a+row)
   puff(locks,hair,x,y,z,r,r*1.04,r)
   lock([[x-.048,y+.068,z],[x+.053,y+.091,z+.063],[x+.089,y+.018,z+.091],
    [x+.051,y-.063,z+.084],[x-.039,y-.051,z+.092]],.052,main,{steps:11})
  }
 }
 for(let j=-2;j<=2;j++){
  const u=j*.133,z=-.35+.014*j*j,h=.275+.043*sin(j*2)
  puff(locks,hair,u,h,z,.135,.127,.128)
  lock([[u-.056,h+.068,z],[u+.065,h+.112,z-.067],[u+.098,h+.039,z-.104],
   [u+.056,h-.065,z-.112],[u-.037,h-.056,z-.101],[u-.039,h+.025,z-.101]],.058,light,{flat:.69})
  puff(locks,hair,u*.907,.417-.018*j*j,-.158,.156,.157,.168)
 }
 for(const s of [-1,1]){
  puff(locks,hair,s*.377,.042,-.086,.055,.161,.092)
  puff(locks,hair,s*.079,-.198,-.398,.085,.025,.038).rotation.z=-.17*s
 }
 limb(head,0xf3ae3a,[.438,-.04,.09],[.515,.217,-.223],.026,.026,6)
 limb(head,cream,[.515,.217,-.223],[.529,.262,-.278],.027,.008)
 orb(head,indigo,.529,.262,-.278,.011)
}

function june(head,locks,[,,hair]){
 const lock=cap(locks,hair)
 nape(lock,.554)
 for(const s of [-1,1]){
  for(let j=0;j<4;j++){
   const z=.113*j
   lock([[0,.479,.035],[s*.311,.373,-.102+z*.63],[s*.423,.17,-.152+z],
    [s*.432,-.136,-.188+z],[s*.401,-.367,-.151+z],[s*.409,-.469+.024*j,-.091+z],[s*.378,-.513+.035*j,-.064+z]],.116,j%2?light:main,{crown:true})
  }
 }
 lock([[.214,.373,.094],[.089,.474,-.128],[-.166,.389,-.29],[-.362,.252,-.199],[-.422,.133,-.089]],.154,shade,shine)
 lock([[.207,.391,.054],[.164,.443,-.199],[-.075,.326,-.396],[-.292,.246,-.313],[-.408,.104,-.21]],.132,light,shine)
 lock([[.19,.408,-.074],[.132,.343,-.324],[-.05,.208,-.427],[-.214,.171,-.37],[-.35,.084,-.281]],.092,main,shine)
 lock([[.156,.418,-.06],[.29,.279,-.309],[.366,.129,-.292],[.365,-.141,-.256]],.114,main,shine)
 const pin=group(head,.299,.244,-.369)
 pin.rotation.y=-.42
 const moon=new Shape()
 moon.absarc(0,0,.114,.35*pi,1.65*pi)
 moon.bezierCurveTo(-.062,-.042,-.063,.043,.052,.102)
 mesh(pin,new ExtrudeGeometry(moon,{depth:.016,bevelSize:.004,bevelThickness:.003,bevelSegments:2}),brass)
 orb(pin,cream,.062,.026,-.017,.034,.055,.018,true)
}

function blouse(g,color,skin){
 cyl(g,skin,0,1.508,0,.152,.155,.288,24)
 tailored(g,color,[[.319,.91],[.326,1.024],[.351,1.297],[.311,1.407],[.158,1.487],[0,1.489]],.85)
 for(const s of [-1,1])puff(g,color,s*.335,1.316,0,.137,.154,.154)
}
function straps(g,color){
 for(const s of [-1,1]){
  const curve=new CatmullRomCurve3([[.198,1.134,-.199],[.211,1.236,-.239],[.227,1.369,-.202],[.24,1.457,0],
   [.227,1.369,.202],[.211,1.236,.239],[.198,1.134,.199]].map(([x,y,z])=>new Vector3(s*x,y,z)))
  mesh(g,new TubeGeometry(curve,18,.054,10),color)
 }
}
function ivyDress(g,[coat,accent,,skin]){
 blouse(g,cream,skin)
 tailored(g,coat,[[0,.408],[.562,.413],[.563,.466],[.498,.714],[.367,1.018],[.366,1.216],[.36,1.246]],.846)
 straps(g,coat)
 for(const s of [-1,1]){
  puff(g,cream,s*.119,1.392,-.249,.127,.083,.062).rotation.z=s*.388
 }
 for(const h of [.456,.514]){
  const radius=.575-(h-.456)*.265
  cyl(g,accent,0,h,0,radius-.003,radius+.003,.022,48).scale.z=.85
 }
 for(const s of [-1,1])puff(g,brass,s*.211,1.214,-.279,.032)
 cyl(g,0xb04e37,0,1.003,0,.375,.397,.109,32).scale.z=.86
 bow(g,-.221,.999,-.287,0xcd603e,.589)
 for(const y of [1.096,1.186,1.32])puff(g,brass,0,y,-.314,.026)
 // Sprigs of gold stitching along the hem.
 for(let j=0;j<14;j++){
  const a=j*pi/7,p=group(g,.532*sin(a),.598,.45*cos(a))
  p.rotation.y=a
  for(const s of [-1,1])puff(p,accent,.022*s,0,0,.019,.046,.019).rotation.z=-s*.527
  puff(p,cream,0,.066,-.013,.021)
 }
}

function playSuit(g,[coat,accent,,skin]){
 blouse(g,accent,skin)
 tailored(g,coat,[[0,.68],[.27,.702],[.353,.803],[.359,1.066],[.35,1.206]],.88)
 straps(g,coat)
 for(const s of [-1,1])puff(g,brass,s*.21,1.211,-.28,.043)
 puff(g,0x5189ae,0,.95,-.29,.198,.145,.052)
 box(g,0x649fc7,0,1.051,-.321,.374,.055,.034)
 // A little red apple on Kit's pocket.
 for(const s of [-1,1])puff(g,berry,s*.03,.947,-.342,.056,.064,.021)
 puff(g,0x90bd58,.038,1.021,-.35,.044,.018,.01).rotation.z=.59
}
function playBoot(leg){
 cyl(leg,cream,0,-.29,0,.123,.113,.455,16)
 tailored(leg,0x2e567c,[[.118,-.213],[.171,-.183],[.179,-.031],[.169,.093],[0,.177]],1.23)
 cyl(leg,0x6096b2,0,-.171,0,.181,.185,.057,18).scale.z=1.229
 for(const y of [-.297,-.346])cyl(leg,berry,0,y,0,.124,.124,.019,18)
 puff(leg,0x793235,0,-.66,-.067,.17,.054,.251)
 puff(leg,berry,0,-.564,-.067,.171,.129,.249)
 cyl(leg,berry,0,-.472,0,.151,.149,.202,20)
 cyl(leg,0xff8a55,0,-.393,0,.159,.159,.042,20)
}
// Shape the piping and the fabric with the same scallop at each hem.
function poppyDress(g,[coat,accent,,skin]){
 blouse(g,coat,skin)
 function flounce(color,profile){
  const geo=new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),96)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const wave=cos(12*Math.atan2(x,z)),edge=Math.min(1,Math.hypot(x,z)**3*5)
   const fold=1+.026*wave*edge
   p.setXYZ(i,x*fold,.91*y+.086-.032*wave*edge,z*fold*.87)
  }
  geo.computeVertexNormals()
  mesh(g,geo,color)
 }
 flounce(lace,[[0,.407],[.576,.407],[.61,.443],[.588,.526],[.45,.698]])
 flounce(coat,[[.51,.504],[.632,.511],[.644,.554],[.581,.683],[.452,.83],[.315,.934]])
 flounce(lace,[[.638,.569],[.626,.596]])
 flounce(lace,[[.328,.772],[.531,.786],[.474,.885],[.355,1.018]])
 tailored(g,accent,[[.378,.939],[.369,.965],[.354,1.044],[.316,1.067]],.88)
 for(const s of [-1,1])puff(g,lace,.132*s,1.37,-.251,.142,.107,.044).rotation.z=s*.35
 bow(g,0,1.219,-.317,accent,.85)
 heartPin(g,0,1.219,-.406,.05,petal)
 bow(g,-.326,.869,-.316,rose,.67)
 bow(g,0,.989,.353,accent,1.08)
}
function slippers(leg){
 cyl(leg,lace,0,-.289,0,.114,.109,.528,18)
 puff(leg,0x984969,0,-.666,-.046,.159,.048,.227)
 puff(leg,rose,0,-.584,-.046,.163,.109,.229)
 for(const s of [-1,1])puff(leg,petal,s*.046,-.499,-.179,.056,.041,.032).rotation.z=s*.36
 puff(leg,brass,0,-.49,-.205,.026)
}

function otisCoat(g,[coat,accent,,skin]){
 blouse(g,coat,skin)
 tailored(g,coat,[[0,.71],[.368,.724],[.383,.782],[.352,.973],[.363,1.251]],.877)
 cyl(g,0x374c70,0,.784,0,.389,.388,.049,32).scale.z=.89
 for(const y of [.884,1.023,1.161]){
  box(g,0x6c3625,0,y,-.323,.249,.026,.021)
  puff(g,brass,0,y,-.349,.077,.028,.023)
 }
 const scarf=group(g,-.212,1.136,-.286)
 scarf.rotation.z=-.27
 puff(scarf,accent,0,0,0,.102,.307,.063)
 for(let j=-2;j<=2;j++)limb(scarf,0xffb359,[.037*j,-.215,0],[.043*j,-.333,0],.013)
 for(let j=0;j<2;j++)puff(g,j?accent:0xb13f23,0,1.389+.092*j,0,.416,.11,.383).rotation.z=j?.122:-.124
}
function apron(g,[coat,accent,,skin]){
 blouse(g,coat,skin)
 const leather=0x975033,edge=0x612c21
 tailored(g,leather,[[.378,.621],[.376,.764],[.363,1.02],[.368,1.227]],.911)
 straps(g,leather)
 for(const s of [-1,1])puff(g,accent,s*.21,1.216,-.28,.036)
 cyl(g,edge,0,.925,0,.381,.389,.082,32).scale.z=.906
 for(let j=-1;j<2;j++){
  const x=.139*j
  cyl(g,j?0xd59a5b:0x74899d,x,.984,-.346,.044,.037,.241,12)
  cyl(g,brass,x,1.064,-.346,.048,.048,.038,12)
  if(!j)box(g,0xabc7cf,x,1.121,-.346,.124,.073,.042)
 }
 puff(g,0xb9673c,0,.812,-.334,.268,.146,.064)
 box(g,edge,0,.911,-.39,.473,.037,.035)
 for(const s of [-1,1])puff(g,accent,s*.204,.911,-.412,.017)
}
function juneCoat(g,[coat,accent,,skin]){
 blouse(g,coat,skin)
 tailored(g,coat,[[0,.535],[.494,.54],[.487,.648],[.339,1.04],[.356,1.274]],.846)
 cyl(g,accent,0,.59,0,.491,.5,.042,32).scale.z=.85
 for(const s of [-1,1]){
  puff(g,accent,.12*s,1.327,-.268,.075,.209,.042).rotation.z=-s*.536
  for(const y of [1.141,1.014,.887])puff(g,brass,s*.102,y,-.297-(1.14-y)*.102,.027)
 }
 orb(g,brass,0,1.361,-.346,.049,.091,.025,true)
 for(let j=0;j<13;j++){
  const a=j*2*pi/13
  orb(g,brass,.476*sin(a),.713,.402*cos(a),.031,.061,.031,true)
 }
}

// Palette order matches the common sleeves and cuffs: coat, trim, hair, skin.
export const residents={
 Ivy:{palette:[0x12665c,0xf9c571,0x993c21,0xffbd90],iris:0x409864,style:ivy,freckles:true,clothes:ivyDress,
  size:.945,head:1.285,rest:.558,sleeves:{shirt:cream}},
 Kit:{palette:[0x325982,0xffbd36,0x612b24,0xf8a674],iris:0x978329,style:kit,freckles:true,clothes:playSuit,boots:playBoot,
  size:.69,head:1.413,smile:1,width:.079,rest:.46,sleeves:{shirt:0xffbd36,rolled:true,collar:cream}},
 Poppy:{palette:[0xff9bb6,0xc9487c,0xffc1d5,0xffe1ce],iris:0xe7658a,style:poppy,clothes:poppyDress,boots:slippers,
  size:.536,head:1.43,headY:1.632,bodyScale:[.87,.765,.87],smile:1,idleSmile:.83,width:.066,rest:.61,
  clasp:true,sleeves:{shirt:lace,rolled:true,collar:rose}},
 Otis:{palette:[0x253858,0xe46429,0x747585,0xdf956b],iris:0xb66a24,style:otis,clothes:otisCoat,
  size:.964,head:1.256,smile:.48,width:.061,rest:.482,older:true,pants:{fabric:0x605362,leather:0x6a3828}},
 Rowan:{palette:[0x49674e,0xffcf6a,0x421f22,0xaf6238],iris:0x704644,style:rowan,clothes:apron,
  size:1,head:1.226,smile:.59,width:.059,rest:.484,pants:{fabric:0x393a44,leather:0x553127},sleeves:{rolled:true,collar:cream}},
 June:{palette:[0x373268,0x93ccef,0xb4adde,0xe89261],iris:0x6e74d6,style:june,clothes:juneCoat,
  size:.949,head:1.288,rest:.518}
}
