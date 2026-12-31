// The temple cast uses one continuous torso-to-cheek silhouette. Mantles,
// crests and tails are sculpted around it, with pivots at their attachments.
import {
 CatmullRomCurve3,Color,Float32BufferAttribute,MathUtils,MeshBasicMaterial,MeshStandardMaterial,
 RingGeometry,SphereGeometry,Vector3
} from 'three'
import {mesh,orb} from '../../../world.js'
import {sentries as wingRivals} from '../../gameplay/duels.js'
import {createTempleBeastRig} from '../../rigs/templeBeast.js'
import {batch} from '../../rendering/batch.js'
import {plume,smile,storyEyes} from './monsterParts.js'
import {guardians,rivals,sparks as sparkNames} from '../../gameplay/reaches.js'

const {PI,cos,sin}=Math
const {smoothstep,lerp}=MathUtils
const velvet=new MeshStandardMaterial({vertexColors:true,roughness:.64})
const gleam=new MeshBasicMaterial({vertexColors:true})
const light=new MeshBasicMaterial({color:0xfff9e6})
const bake=p=>batch(p,m=>m.material.isMeshBasicMaterial?gleam:velvet)
const sphere=new SphereGeometry(1,22,15)
const ink=0x322438,cream=0xffefcd,ice=0xcafaff,coral=0xff5167,gold=0xffc444
const sides=[-1,1]
function oval(p,c,x,y,z,w,h=w,d=w){
 const m=mesh(p,sphere,c,x,y,z)
 m.scale.set(w,h,d)
 return m
}
function paint(p,geometry,colors,material=0xffffff){
 geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 return mesh(p,geometry,material)
}

// A bent, tapered surface with a ridge down the middle. The direction and
// curve control the silhouette from above as well as in a frontal portrait.
function leaf(p,base,tip,from,to,width,depth,bend=0,lift=0){
 const start=new Vector3(...from),axis=new Vector3(...to).sub(start)
 const across=new Vector3(axis.y,-axis.x,0).normalize()
 const normal=across.clone().cross(axis).normalize()
 const n=16,h=14,geometry=new SphereGeometry(1,n,h),point=new Vector3()
 const colors=[],a=new Color(base),b=new Color(tip)
 for(let j=0;j<=h;j++){
  const u=1-j/h,arc=sin(PI*u),r=arc**(.6+.55*u)*(1.23-.41*u)
  const c=a.clone().lerp(b,smoothstep(u,.13,.93))
  for(let i=0;i<=n;i++){
   const angle=2*PI*i/n,x=-cos(angle),z=sin(angle),ridge=1-Math.abs(x)
   point.copy(start).addScaledVector(axis,u)
    .addScaledVector(across,r*width*x+arc*bend)
    .addScaledVector(normal,r*depth*z*(.84+.25*ridge**4)+arc*lift)
   geometry.attributes.position.setXYZ(j*(n+1)+i,...point)
   colors.push(...c.clone().multiplyScalar(.85+.24*ridge+.09*ridge**12))
  }
 }
 return paint(p,geometry,colors)
}
function coat(p,top,base,bib,spotted){
 const path=new CatmullRomCurve3([
  [0,-1.12,0],[.417,-1.055,.434],[.65,-.8,.65],[.64,-.45,.637],
  [.695,-.26,.65],[.84,-.07,.699],[.9,.182,.74],[.829,.5,.71],
  [.635,.738,.584],[.345,.865,.39],[0,.916,0]
 ].map(v=>new Vector3(...v)))
 const w=64,h=52,geometry=new SphereGeometry(1,w,h),colors=[]
 const fur=new Color(top),belly=new Color(bib),low=new Color(base)
 for(let j=0;j<=h;j++){
  const {x:rx,y,z:rz}=path.getPointAt(1-j/h)
  const c=low.clone().lerp(fur,smoothstep(y,-.94,.47))
  for(let k=0;k<=w;k++){
   const a=k*2*PI/w,x=-rx*cos(a),z=rz*sin(a)
   const patch=Math.hypot(x/.435,(y+.705+.035*cos(21*x))/.396)
   const mix=z>0?1-smoothstep(patch,.94,1.05):0
   colors.push(...c.clone().lerp(belly,mix))
   geometry.attributes.position.setXYZ(j*(w+1)+k,x,y,z-.11*(1-smoothstep(y,-1,-.22))+.03*mix)
  }
 }
 paint(p,geometry,colors)
 if(spotted)for(const s of sides){
  // Wrap each spot around the same curved profile as the forehead.
  for(const [angle,t,r] of [[.54,.751,.143],[.67,.694,.079],[.291,.687,.046],[.87,.665,.038]]){
   const spot=new RingGeometry(0,1,28,4),a=spot.attributes.position
   for(let j=0;j<a.count;j++){
    const v=path.getPointAt(t+a.getY(j)*r/path.getLength())
    const u=s*angle-a.getX(j)*r/.763
    a.setXYZ(j,-(v.x+.005)*sin(u),v.y,(v.z+.005)*cos(u))
   }
   spot.computeVertexNormals()
   mesh(p,spot,0x534678)
  }
 }
}
function eye(pivot,s,[base,tip],slit){
 for(const rim of [true,false]){
  const g=sphere.clone(),a=g.attributes.position,colors=[]
  const upper=new Color(base),lower=new Color(tip)
  for(let j=0;j<a.count;j++){
   const x=a.getX(j),y=a.getY(j),z=a.getZ(j)
   const u=x*(.94-.24*y)+s*.105*y
   a.setXYZ(j,u*(rim?.184:.16),y*(rim?.207:.18)+s*.037*x-(rim?0:.009),z*.069+(rim?0:.024))
   colors.push(...upper.clone().lerp(lower,(1-y)*.5))
  }
  if(rim){
   g.computeVertexNormals()
   mesh(pivot,g,ink)
  }else paint(pivot,g,colors,light)
 }
 if(slit)oval(pivot,ink,0,0,.091,.026,.115,.01)
 oval(pivot,light,s*.05,.072,.091,.034,.049,.012).rotation.z=-s*.28
 oval(pivot,light,-s*.058,-.077,.086,.016,.018,.009)
 bake(pivot)
}
function jewel(p,x,y,z,r,c){
 orb(p,0x643654,x,y,z,r*.77,r*1.24,r*.57,true)
 orb(p,c,x,y,z+r*.23,r*.62,r,r*.5,true)
 oval(p,light,x-r*.105,y+r*.31,z+r*.515,r*.094,r*.19,r*.076).rotation.z=-.39
}
function horns(p,s,points,radii,base,tip){
 plume(p,points.map(([x,y,z])=>[s*x,y,z]),radii,base,tip,.14)
}
// The pair has complementary flame shapes, one rising and one trailing.
function sparks({skin,tail},pale){
 for(const s of sides){
  leaf(skin,pale?0xffab53:0xe63636,pale?coral:0xff922e,[s*.39,.5,-.02],[s*.875,1.02,-.25],.21,.19,s*.072)
  for(let j=0;j<3;j++){
   const y=.3-j*.24
   leaf(skin,0xe92a46,pale?0xff9250:0x992d62,[s*.54,y,-.03],[s*(.99-.05*j),y-.21,-.29],.17,.14,-s*.064)
  }
  oval(skin,0xff7762,s*.564,-.064,.521,.082,.037,.027).rotation.y=s*.59
 }
 for(let i=-1;i<=1;i++){
  const x=i*.26
  leaf(skin,pale?0xffea91:0xff801b,pale?coral:gold,[x,.666,.07],
   [x+.31,(i===0?1.51:1.212),-.29],.26,.262,-.15,.087)
 }
 if(pale){
  plume(tail,[[0,0,0],[.4,.05,-.56],[.95,.27,-.88],[1.17,.67,-.78],[1.04,.95,-.63]],
   [.189,.29,.386,.203,.002],0xffbc4c,0xff3953,.38)
 }else for(const s of sides){
  horns(tail,s,[[0,0,0],[.43,.05,-.46],[.96,.38,-.84],[1.09,.81,-.82],[.87,1.07,-.76],[.69,1.03,-.74]],
   [.18,.313,.35,.19,.084,.002],0xc52f53,0x682956)
 }
}
// A speckled river sprite with folded bat wings and a sweeping mint tail.
function orchid({skin,tail,fan}){
 for(const s of sides){
  const wing=fan[s]
  for(let j=0;j<3;j++){
   leaf(wing,0x262344,0x67517b,[0,-.19,0],[s*(1.14-.204*j),.66-.428*j,-.259],
    .245,.105,-s*.121)
  }
  horns(wing,s,[[0,-.09,.023],[.432,.289,.018],[.83,.584,-.134],[1.14,.66,-.259]],
   [.104,.083,.051,.002],0x342243,0x493356)
  // Tiny gold orchids fasten the wing joints.
  for(let k=0;k<5;k++){
   const a=k*2*PI/5
   oval(wing,0xffad43,s*.426+.099*sin(a),.024+.099*cos(a),.189,.061,.104,.059).rotation.z=-a
  }
  oval(wing,cream,s*.426,.024,.242,.069)
  for(let j=0;j<3;j++)oval(skin,ice,s*(.515+.063*j),-.053+.023*(j%2),.575-.064*j,.024)
 }
 plume(tail,[[0,0,0],[.531,-.026,-.469],[1.236,.053,-.746],[1.751,.459,-.74],
  [1.946,1.113,-.536],[1.891,1.604,-.424],[1.74,1.807,-.467]],
  [.264,.393,.353,.277,.193,.098,.002],0x548eb1,0xa8ffc7,.075)
}
function wickmask({skin,tail}){
 // The second pair of lights is set into a carved lantern mask.
 for(const s of sides){
  for(let i=0;i<3;i++)leaf(skin,0x514166,0xb9e3c8,[s*.47,.7-i*.16,0],
   [s*(.851+i*.133),.986-i*.292,-.084],.165,.144,-s*.051)
  leaf(skin,0x44314d,0x926265,[s*.058,.605,.591],[s*.79,1.176,.011],.224,.227,-s*.155)
  horns(skin,s,[[.609,-.219,.186],[.44,-.311,.514],[.231,-.43,.641],[0,-.504,.687]],
   [.094,.097,.094,.077],0x92294f,coral)
 }
 oval(skin,0x70445a,0,.739,.355,.874,.387,.449)
 for(const s of sides){
  oval(skin,0x512a43,s*.392,.776,.737,.134,.124,.055).rotation.y=s*.28
  oval(skin,light,s*.401,.78,.771,.082,.083,.042).rotation.y=s*.28
  horns(skin,s,[[0,.473,.806],[.27,.581,.784],[.588,.613,.66],[.835,.718,.396]],
   [.06,.059,.052,.021],0x412237,0xb88171)
 }
 jewel(skin,0,.491,.861,.096,0x65eed1)
 plume(skin,[[0,.958,0],[.017,1.304,0],[-.173,1.563,.05],[-.453,1.549,.138]],
  [.154,.22,.111,.002],0x61cbbb,0xffdfef,.28)
 jewel(skin,0,-.505,.783,.131,coral)
 plume(tail,[[0,0,0],[.52,0,-.48],[1.09,.205,-.66],[1.327,.475,-.59],[1.246,.802,-.54]],
  [.126,.229,.354,.201,.002],0x402248,0xf35588,.12)
}
function dewbell({skin,tail,fan}){
 // Curled green sepals surround a small, translucent-looking dew pearl.
 for(let i=-2;i<=2;i++){
  const k=Math.abs(i)
  leaf(skin,0x289781,0xcbff91,[.229*i,.511,-.063],[.466*i+.16,1.44-.155*k,-.312],.243,.274,-.132,.228)
 }
 jewel(skin,0,.601,.685,.121,0x55ecca)
 for(const s of sides){
  plume(skin,[[s*.61,.387,.053],[s*.956,.49,.124],[s*1.112,.305,.191],[s*1.1,.145,.258]],
   [.059,.038,.021,.016],0x1f8766,gold,.2)
  oval(skin,gold,s*1.1,.106,.258,.053,.073,.053)
  oval(skin,0xff739c,s*1.1,-.005,.258,.084,.109,.082)
  for(let j=0;j<3;j++){
   leaf(fan[s],0x187a73,0x94fcab,[0,-.135,-.096],[s*(1.04-.162*j),-.368-j*.267,-.147],.243,.15,-s*.141)
   leaf(fan[s],0xc92480,j===1?0xffacc0:0xff679c,[.084*s,.087,.14],
    [s*(1.12-.076*j),.656-.414*j,.092],.286,.183,s*.008,.131)
  }
  for(let j=0;j<2;j++)leaf(skin,0xff81a7,0xffedca,[0,-.44,.634],[s*(.459-.111*j),-.209-.135*j,.511],.1,.079)
  horns(tail,s,[[0,0,0],[.485,-.239,-.237],[.919,-.348,.272],[1.165,-.203,.456],[1.146,.072,.438]],
   [.189,.147,.086,.05,.002],0x1c856f,0x79df8c)
 }
 oval(skin,gold,0,-.408,.692,.103,.091,.067)
}
function rimeclad({skin,tail,fan}){
 // Heavy overlapping pauldrons and a glacial drill above the visor.
 oval(skin,0x687eaa,0,.274,-.209,.997,.779,.883)
 for(const s of sides){
  for(let j=0;j<3;j++){
   const y=.537-.376*j
   leaf(fan[s],0x415888,j===0?0xadbef9:0x8da1cc,[s*.105,y,.084],[s*(.807+.053*j),y-.578,-.068],
    .35,.487,-s*.079)
   leaf(skin,0x3e5377,0x9cb8df,[s*.11,y,-.577],[s*.965,y-.544,-.65],.296,.371,-s*.054)
  }
  leaf(skin,0x839edc,ice,[0,.921,.447],[s*1.046,.329,.427],.288,.244,-s*.02)
  for(let j=0;j<2;j++)orb(skin,0x536db4,s*(.429+j*.212),.782-j*.163,.672,.064,.078,.054,true)
  leaf(skin,0x7398ce,ice,[s*.52,-.196,.383],[s*.081,-.611,.677],.177,.101,-s*.044)
  horns(skin,s,[[.641,.56,0],[.989,.74,-.015],[1.136,1.042,-.11]],[.204,.12,.002],0x394469,0x85ecff)
 }
 oval(skin,0xb9d8e8,0,.689,.419,.554,.289,.312)
 for(let i=0;i<3;i++){
  const a=i*.195,h=.88+a,z=.405+.13*i,r=.305-.067*i
  plume(skin,[[0,h-.086,z-.095],[0,h+.081,z+.035],[0,h+.37,z+.237]],
   [r,r*.88,.003],0x4a6498,0xbaffff,.14)
 }
 jewel(skin,0,.51,.731,.105,0x56f4ff)
 for(let i=0;i<3;i++)orb(tail,0x8baacc,0,.111+i*.171,-.239*i,.37-.063*i,.315,.3,true)
}
function sunplume({skin,tail,fan}){
 for(const s of sides){
  horns(skin,s,[[.548,.664,.028],[.793,.959,-.108],[.851,1.231,-.136],[.714,1.56,.02],[.5,1.771,.212]],
   [.205,.224,.173,.102,.002],0x354854,0xd6eb83)
  for(let i=0;i<3;i++){
   const x=s*(.74+i*.049)
   oval(skin,i===0?gold:0x709262,x,.889+.14*i,-.105,.236-i*.018,.058,.237-i*.018).rotation.z=-s*(.43-.31*i)
  }
  leaf(skin,0xe84032,coral,[s*.435,.199,0],[s*1.15,1.096,-.115],.254,.245,s*.222)
  oval(skin,gold,s*1.006,.322,.044,.076,.093,.064)
  oval(skin,cream,s*1.065,.187,.059,.059,.078,.052)
  for(let j=0;j<5;j++){
   const start=[s*.059,.198-j*.141,-.139]
   leaf(fan[s],0xb82238,j<2?0xff9131:0xff4654,start,[s*(1.662-j*.159),1.199-.481*j,-.46],
    .248,.169,s*.134,-s*.055)
   if(j<4)leaf(fan[s],0xff6e28,gold,[s*.047,.128-j*.136,.026],[s*(1.085-j*.087),.702-j*.353,.012],
    .169,.169,s*.085)
  }
  for(let j=0;j<3;j++)leaf(skin,0xf35a35,0xffb635,[s*.617,-.228-j*.104,.167],[s*(.433-.152*j),-.619-.052*j,.574],
    .152,.129,-s*.04)
 }
 for(let j=-1;j<=1;j++){
  const x=.352*j
  leaf(skin,0xfd5534,0xffc63e,[x,.519,.344],[x+.16,1.473-.385*Math.abs(j),-.118],.307,.341,-.124,.134)
  leaf(tail,0xa51d36,0xffbd48,[0,0,0],[x*3,-.185,-1.634],.243,.209,.067*j,-.204)
 }
 jewel(skin,0,.581,.691,.137,0xff512c)
 jewel(skin,0,-.534,.686,.176,0xf1414c)
}
function nightglass({skin,tail,fan}){
 // Two uneven fans of crystal grow like a prismatic crown.
 const palette=[0xb4ec62,0xfd9f61,0xff567a,0xea418f,0x9853d1]
 for(let j=-2;j<=2;j++){
  const k=Math.abs(j)
  leaf(skin,0x43255c,palette[j+2],[.247*j,.539,.249],[.482*j+.335,1.652-.216*k,-.023],.241,.307,-.142,.014)
 }
 jewel(skin,0,.591,.716,.127,0xf46dff)
 for(const s of sides){
  leaf(skin,0x392552,s===1?0xd73e97:0xabe762,[s*.571,.358,0],[s*1.221,.794,-.296],.221,.232,s*.145)
  for(let i=0;i<3;i++){
   const x=s*(1.591-i*.347),y=.657-i*.556
   leaf(fan[s],0x291b4f,0x9e3d94,[0,-.418,.005],[x,y,-.309],.396,.123,-s*.279)
   leaf(fan[s],0x653897,0xff68ae,[s*.176,-.423,.148],[x*.886,y-.084,-.134],.212,.054,-s*.209)
  }
  horns(fan[s],s,[[0,0,0],[.716,.793,0],[1.094,.815,-.091],[1.66,.605,-.339]],
   [.185,.133,.087,.004],0x382655,0xdf409e)
  for(let j=0;j<3;j++)leaf(skin,0x332345,0x764282,[s*.482,-.237,.277],[s*(.134+j*.126),-.63+.072*j,.679],.151,.083)
 }
 plume(tail,[[0,0,0],[.322,.024,-.685],[1.049,.183,-.995],[1.355,.794,-.842],[1.234,1.321,-.562]],
  [.183,.337,.316,.192,.003],0x483077,0x55e3de,.237)
}
function mossfang({skin,tail,fan}){
 // Each leaf tumbles over the next, with a pale underside at the jaw.
 oval(skin,0x352031,0,-.16,.653,.321,.149,.086)
 oval(skin,0xeb6078,0,-.237,.715,.131,.051,.018)
 for(const s of sides){
  horns(skin,s,[[.516,.57,-.13],[.865,.648,-.173],[1.196,.418,-.003],[1.199,.141,.333],[1.009,.041,.454]],
   [.224,.279,.231,.142,.004],0x40324a,0x9a6b57)
  for(let j=0;j<4;j++){
   const y=.458-.289*j
   leaf(fan[s],0x12455b,j%2?0x38ab73:0x407888,[0,y,.034],[s*(.94-j*.129),y-.906,-.12],.293,.241,s*.205)
   leaf(skin,0x246065,j%2?0x62b97b:0x3c876f,[s*.684,y,-.411],[s*(1.331-.1*j),y-.81,-.743],.261,.298,s*.205)
  }
  for(let j=0;j<3;j++)leaf(skin,0x184f5b,0x336675,[s*.62,-.197-j*.231,.378],
   [s*(.891-.046*j),-.537-j*.23,.483],.22,.176,s*.145)
  for(let j=0;j<2;j++)leaf(skin,0xfffbe8,cream,[s*(.074+.134*j),-.057,.734-j*.022],
   [s*(.07+.116*j),-.166-.116*j,.764-j*.034],.065,.056)
  leaf(skin,0x2a5a5d,0x68a26d,[s*.07,.365,.64],[s*.956,.741,.132],.211,.189,-s*.15)
 }
 for(let i=-2;i<=2;i++){
  const k=Math.abs(i),x=i*.235
  leaf(skin,0x215450,k===0?0x8cc767:0x60ac7e,[x,.364,.564-.055*k],[x*1.56+.26,1.515-.15*k,-.223],
   .271,.273,-.088,.145)
 }
 plume(tail,[[0,0,0],[-.541,0,-.475],[-1.135,.105,-.67],[-1.38,.457,-.444],[-1.33,.691,-.19]],
  [.263,.314,.223,.116,.024],0x163f53,0x70b476,.35)
 for(let i=0;i<3;i++)leaf(tail,0x226459,0x94dd6b,[-1.317,.54,-.367],[-1.791+.296*i,1.08,-.302],.139,.137)
}
function lynx({skin,tail,fan}){
 for(const s of sides){
  leaf(skin,0x6960a6,0xbbeaff,[s*.507,.35,-.05],[s*1.388,1.425,-.154],.398,.344,s*.19)
  leaf(skin,0x63428c,0xf7afe1,[s*.745,.631,.24],[s*1.312,1.303,-.065],.195,.107,s*.111)
  horns(skin,s,[[1.278,1.098,-.079],[1.44,1.433,-.077],[1.374,1.71,-.173]],[.106,.069,.003],0x6874a4,ice)
  for(let j=0;j<4;j++){
   const y=.52-j*.293
   leaf(fan[s],0x826ba7,j%2?0xffe3ff:0xa7e7ff,[0,y,0],[s*(.953-j*.069),y+.392-.21*j,-.067],.34,.284,-s*.124,.082)
  }
  for(let j=0;j<3;j++)leaf(skin,0xb296d4,j===0?0xf7ceff:ice,[s*.449,-.287-j*.181,.291],
   [s*(1.091-.144*j),-.397-.331*j,.39],.319,.251,s*.128)
  leaf(skin,0xa798cf,0xffedf9,[0,-.346,.594],[s*.811,-.121,.385],.219,.153,-s*.063)
  for(let j=0;j<3;j++)oval(skin,ice,s*(.534+.062*j),-.028+.032*(j%2),.598-.059*j,.024)
 }
 for(let j=-1;j<=1;j++)leaf(skin,0x9787c1,0xffe2ff,[j*.35,.537,.484],[j*.466+.432,1.246-Math.abs(j)*.122,-.148],.309,.334,-.142,.089)
 jewel(skin,0,.451,.726,.097,0xffb552)
 oval(skin,ink,0,-.052,.724,.059,.037,.032)
 plume(tail,[[0,0,0],[.395,-.023,-.882],[1.087,.106,-1.257],[1.517,.616,-1.147],[1.56,1.47,-.897],[1.805,1.794,-.627]],
  [.153,.272,.462,.44,.232,.004],0x976bc3,0x88fcf6,.288)
 for(let j=0;j<4;j++)leaf(tail,0xa884d5,0xf9d6fa,[1.31,.184+j*.251,-1.041],[2.011,.723+j*.232,-1.247],.201,.268,-.073)
}

// [sculptor, coat, lower coat, chest, eye gradient, width, height]
const amber=[0xde4721,0xffef76],ruby=[0xbd1140,0xff6b62],aqua=[0x258ccc,0x8cfff2]
const twins=[
 [sparks,0xfff2c9,0xff9641,0xffedd3,ruby,.95,1.02],
 [sparks,0xff9823,0xcb3357,0xffdc83,[0xac1935,0xff5431],1.06,.94]
]
const sentries=[null,
 [wickmask,0xb0679e,0x532f62,0x743e75,[0x8d286a,0xff9ec0],1.04,.98],
 [dewbell,0xf9ffb8,0x75c4ad,0xfff1ca,[0xf68936,0xffefa7],.94,1.06],
 [rimeclad,0x495581,0x293752,0x6689c2,aqua,1.105,.97]
]
const sovereigns=[
 [sunplume,0xffbd57,0xf35431,0xffad4c,ruby,1.04,.99],
 [nightglass,0x564065,0x281e40,0x493054,[0xb31568,0xff548d],1,1.035],
 [mossfang,0x605678,0x305666,0xe1e9d2,amber,1.16,.926],
 [lynx,0x7383b4,0x8d78b3,0xffeffa,amber,1.04,1.05]
]
const wingCoats=[
 [[0xf68851,0xb73759,0xffe5b6,aqua],[0xffd574,0xe06734,0xfff7d0,ruby]],
 [[0x7595ce,0x513c87,0xbadfff,amber],[0x904579,0x423060,0xfbafab,aqua]],
 [[0xb4da70,0x357e69,0xffefb0,ruby],[0x77dedb,0x459bb2,0xf4e6bf,amber]],
 [[0x6e82be,0x334066,0xc2eaff,amber],[0x94b9db,0x55528b,0xe6eeff,ruby]]
]
export function templeBeast(parent,area,boss,twin=0,side){
 if(side!==undefined){
  const sculpt=area?sentries[area][0]:sparks
  const shape=[sculpt,...wingCoats[area][side],side?.94:1.06,side?1.07:.97]
  return creature(parent,shape,wingRivals[area][side].name,area*.59+side,!!side,false)
 }
 const shape=boss?sovereigns[area]:area?sentries[area]:twins[twin]
 return creature(parent,shape,boss?guardians[area]:area?rivals[area]:sparkNames[twin],area*.59+twin*1.3,twin===0,boss)
}
export function orchidWisp(parent,index){
 return creature(parent,[orchid,0x919ada,0x487db0,0x78c5d3,[0x603572,0xf0a0e6],1,.94],'Orchid Wisp',index*1.3)
}
function creature(parent,[sculpt,coatColor,feetColor,bib,iris,w,h],name,phase,pale,boss){
 const winged=sculpt===sunplume||sculpt===nightglass||sculpt===orchid
 const fluffy=sculpt===lynx||sculpt===mossfang
 const {root,body,skin,tail,fan,eyes,arms,feet}=createTempleBeastRig({
  width:w,height:h,winged,fluffy,armored:sculpt===rimeclad
 })
 parent.add(root)
 root.name=name
 coat(skin,coatColor,feetColor,bib,sculpt===orchid)
 for(const [i,s] of sides.entries()){
  eye(eyes[i],s,iris,sculpt===lynx||sculpt===rimeclad)
  const foot=feet[i],hand=arms[i]
  oval(foot,feetColor,0,0,0,fluffy?.284:.237,.185,.303)
  const cuff=sculpt===rimeclad?0x8494be:feetColor
  const paw=sculpt===lynx?0xcdbddb:sculpt===mossfang?0x33716b:sculpt===rimeclad?0x4e6089:sculpt===nightglass?0x63406d:coatColor
  oval(hand,cuff,s*.043,-.083,.078,.186,.242,.183).rotation.x=-.32
  oval(hand,paw,-s*.033,-.154,.18,.183,.181,.167)
  if(boss||sculpt===rimeclad)for(let j=-1;j<=1;j++){
   const claw=sculpt===rimeclad||sculpt===lynx?ice:sculpt===nightglass?0xf487b9:cream
   oval(hand,claw,.084*j-.036*s,-.209,.327-.026*j*j,.029,.052,.027)
   oval(foot,claw,.102*j,-.036,.279-.024*j*j,.044,.05,.062)
  }
  bake(hand);bake(foot)
 }
 if(sculpt!==mossfang)smile(skin,-.074,.71,.144)
 sculpt({skin,fan,tail},pale)
 for(const part of [skin,tail,...Object.values(fan)])bake(part)

 // Keep the same strike timing as the floor warning. Tuck first, then
 // raise the paws and spread the mantle just before the spell lands.
 const expression=sculpt===orchid?storyEyes(eyes):null
 root.userData.pose=(t,charge,hit,mood)=>{
  expression?.(mood)
  const wave=t*3+phase,idle=sin(wave),ready=smoothstep(charge,.05,.94)
  const impact=1-smoothstep(hit,0,.27)
  const blink=1-smoothstep(Math.abs((t+phase)%4.27-2.86),.023,.102)
  const breath=.021*idle+.065*ready-.066*impact
  body.scale.set(w*(1-.5*breath),h*(1+breath),1-.49*breath)
  body.position.y=h*breath*.58
  body.rotation.x=.041*sin(wave+.4)-.124*ready-.19*impact
  body.rotation.y=.044*sin(wave*.47)
  tail.rotation.y=.281*sin(wave*.72)-.22*ready
  tail.rotation.x=.119*sin(wave+.24)+.264*ready
  sides.forEach((s,j)=>{
   const eyeRig=eyes[j]
   eyeRig.scale.y=(sculpt===lynx?.78:1)*(1-.917*Math.max(blink,impact))*(1-.2*ready)
   eyeRig.rotation.z=s*(.114+.286*ready+.23*impact)
   const wing=fan[s]
   wing.rotation.y=s*(winged?.091+.349*sin(wave*2.2)-.175*ready:.095*sin(wave+.6))
   wing.rotation.z=s*((winged?.134:.058)*sin(wave+.36)+.26*ready)
   arms[j].rotation.x=-.28+.147*sin(wave+.46)-1.245*ready-.758*impact
   arms[j].rotation.z=s*(.071+.113*idle+.406*ready)
   feet[j].rotation.x=.158+.132*s*sin(wave*1.6)-.37*ready
  })
 }
 return root
}
