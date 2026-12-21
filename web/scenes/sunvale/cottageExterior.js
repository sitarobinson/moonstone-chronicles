// Meter-space architectural kit. +Z is the street, local Y=0 the finished floor.
// Keep every first-floor aperture aligned with the existing interior and pawn.
import {Float32BufferAttribute,PlaneGeometry,Color,DoubleSide,LatheGeometry,MathUtils,TorusGeometry,Vector2,Vector3} from 'three'
import {group,mesh,orb,cyl,limb,faces,pi,sin,cos,box} from '../../../world.js'
const beam=0x573024,edge=0x99532c,shadow=0x352024,brass=0xf8b752,copper=0xd58643,
    ochre=0xd88e43,bone=0xffecc0,iron=0x2b343d
const guilds=[
 // Each profile is defined by ridge, pitch falloff, roof, trim and window garden.
 {ridge:7.01,bow:1.63,roof:0xd04925,trim:0x7f3726,bloom:0xee4b2d},
 {ridge:7.29,bow:1.43,roof:0x197785,trim:0x185443,bloom:0xba70eb},
 {ridge:6.76,bow:1.21,roof:0x365482,trim:0x2f4263,bloom:0xee852a},
 {ridge:7.28,bow:1.74,roof:0xad3553,trim:0x83304b,bloom:0xffdc46},
 {ridge:6.58,bow:1.17,roof:0x96432b,trim:0x633829,bloom:0xd84b46},
 {ridge:6.86,bow:1.53,roof:0x768135,trim:0x3f672e,bloom:0xff617b},
 {ridge:6.42,bow:1.26,roof:0x9159a5,trim:0x552c68,bloom:0xffb039},
 {ridge:6.46,bow:1.28,roof:0x308673,trim:0x174941,bloom:0xfc8baa},
 {ridge:6.37,bow:1.25,roof:0xbb5532,trim:0x713124,bloom:0xffcd51}
]
const tint=(color,value)=>new Color(color).multiplyScalar(value).getHex()

// Prismatic timber lengths follow their actual grain direction in the atlas.
const axis=new Vector3(1,0,0)
function brace(g,color,a,b,w,d=w){
 const pa=new Vector3(...a),pb=new Vector3(...b),m=pa.clone().lerp(pb,.5)
 const bar=box(g,color,...m,pa.distanceTo(pb)+.022,w,d)
 bar.quaternion.setFromUnitVectors(axis,pb.sub(pa).normalize())
 return bar
}
function stud(g,x,y,z,r=.04){
 cyl(g,brass,x,y,z,r*.63,r,.036,6).rotation.x=pi/2
}
function hoop(g,color,x,y,z,r,thick){
 mesh(g,new TorusGeometry(r,thick,5,20),color,x,y,z)
}
function gemstone(g,x,y,z,r){
 orb(g,brass,x,y,z,r*.77,r,.069,true)
 orb(g,0x44c3b1,x,y,z+.046,r*.45,r*.63,.057,true)
}
// Strips are intentionally split at carved edges for crisp lighting.
function strip(g,color,a,b){
 const p=[]
 for(let i=1;i<a.length;i++)p.push(a[i-1],b[i-1],a[i],a[i],b[i-1],b[i])
 return faces(g,color,p)
}
function molding(g,color,points,w,d){
 for(let j=1;j<points.length;j++)brace(g,color,points[j-1],points[j],w,d)
}
function arch(g,color,x,y,z,r,h,w,d){
 const p=[]
 for(let j=0;j<=16;j++){
  const a=pi*j/16
  p.push([x+r*cos(a),y+h*sin(a),z])
 }
 molding(g,color,p,w,d)
}
function ivy(g,x,y,z,reach,droop,seed){
 const n=Math.ceil(8*(Math.abs(reach)+Math.abs(droop)))
 let last=[x,y,z]
 for(let i=1;i<=n;i++){
  const t=i/n,a=seed+t*5.6
  const next=[x+t*reach+.072*sin(a),y-t*droop+.091*sin(2*a),z+.047*cos(a)]
  limb(g,0x446230,last,next,.019*(1-.72*t),.017*(1-.72*t),4)
  last=next
  for(const s of [-1,1]){
   const l=.08+.076*(1-t)+.025*cos(i*13+s)
   const p=group(g,...next)
   p.rotation.z=.76*s+.36*cos(i*5+s*2)
   p.rotation.x=-.34+.29*sin(i)
   const mid=[0,-l,.034],tip=[0,-2.23*l,.063],base=[0,0,0]
   for(const j of [-1,1]){
    const edge=[j*l*.89,-l*.79,.056]
    faces(p,tint(j<0?0x509538:0x386633,.79+.33*cos(i+s*2)),[base,edge,mid,mid,edge,tip])
   }
  }
 }
}
function flower(g,x,y,z,r,c){
 const p=group(g,x,y,z)
 p.rotation.set(-.42+.28*cos(y*13),.45*sin(x*7),z*11)
 for(let i=0;i<5;i++){
  const a=i*2*pi/5
  orb(p,i%2?c:tint(c,.8),r*cos(a),r*sin(a),0,r*.86,r*1.15,r*.66,true).rotation.z=a-pi/2
 }
 orb(p,brass,0,0,r*.5,r*.77,r*.77,r*.59,true)
}
// Seen only from the garden, with the softest light near the top sash.
const pane=new PlaneGeometry(1.42,1.76,6,8)
const glassColors=[]
for(let i=0;i<pane.attributes.position.count;i++){
 const p=pane.attributes.position
 const warmth=Math.max(0,1-(p.getX(i)/.8)**2-((p.getY(i)+.14)/1.17)**2)
 glassColors.push(1.13+.62*warmth,.25+.57*warmth,.043+.153*warmth)
}
pane.setAttribute('color',new Float32BufferAttribute(glassColors,3))
export function window(g,x,z,angle,c,id){
 const p=group(g,x,0,z), bloom=guilds[id].bloom
 p.rotation.y=angle
 mesh(p,pane,0xffffff,0,1.86,-.026).userData.pane=true
 // Inner reveal, shutter slats with forged hinge straps, leaded corners.
 for(const s of [-1,1]){
  box(p,beam,.77*s,1.86,.026,.139,1.95,.292)
  box(p,edge,0,1.86+.914*s,.023,1.72,.136,.336)
  box(p,bone,.693*s,1.86,.14,.038,1.74,.045)
  for(let j=0;j<3;j++){
   const u=s*(.942+j*.178)
   box(p,tint(c,.81+.12*j),u,1.86,.15,.17,1.71,.088)
   box(p,guilds[id].trim,u+s*.069,1.86,.203,.018,1.69,.023)
  }
  brace(p,guilds[id].trim,[s*.914,2.391,.219],[s*1.31,1.34,.219],.071,.06)
  for(const j of [-1,1]){
   box(p,iron,1.111*s,1.86+j*.588,.228,.564,.07,.053)
   for(let k=0;k<3;k++)stud(p,s*(.926+.181*k),1.86+j*.588,.266,.021)
   brace(p,edge,[s*.69,1.86+j*.406,.064],[s*.281,1.86+j*.81,.064],.038,.038)
  }
  box(p,beam,.618*s,.681,.174,.088,.255,.285)
  brace(p,edge,[.618*s,.405,.12],[.618*s,.79,.516],.096,.091)
 }
 box(p,edge,0,1.86,0,.075,1.82,.145)
 box(p,edge,0,1.86,0,1.49,.074,.15)
 gemstone(p,0,1.86,.076,.112)
 box(p,beam,0,.753,.27,1.88,.177,.542)
 box(p,edge,0,.849,.273,1.991,.076,.556)
 box(p,ochre,0,.706,.541,1.863,.028,.037)
 for(let j=0;j<16;j++){
  const x=-.85+j*.112,y=.945+.069*sin(j*7.1+id)
  orb(p,j%2?0x598734:0x3e7d35,x,y,.363,.161,.154,.143,true)
  if(j%3!==0)flower(p,x,y+.046,.472,.042+.018*sin(j*4),j%4?bloom:bone)
 }
 for(let j=0;j<3;j++)ivy(p,-.72+.68*j,.973,.569,-.093+.12*j,.31+.14*cos(j*3+id),1+j)
}
// Dressed, staggered stones, with chamfered corners and a faceted front bevel.
function block(g,x,y,z,w,h,d,c){
 const cut=.041
 const corners=[[-w/2+cut,-h/2],[w/2-cut,-h/2],[w/2,-h/2+cut],[w/2,h/2-cut],[w/2-cut,h/2],[-w/2+cut,h/2],[-w/2,h/2-cut],[-w/2,-h/2+cut]]
 const out=[]
 for(let i=0;i<8;i++){
  const point=(idx,t)=>[x+corners[idx][0]*(t===2?1-.044/w:1),y+corners[idx][1]*(t===2?1-.044/h:1),z+[0,d-.027,d][t]]
  const j=(i+1)%8
  for(let t=0;t<2;t++)out.push(point(i,t),point(j,t),point(j,t+1),point(i,t),point(j,t+1),point(i,t+1))
  out.push(point(i,2),point(j,2),[x,y,z+d+.002])
 }
 faces(g,c,out).userData.plaster=true
}
function foundation(p,width,front,id){
 const ranges=front?[[-width,-1.039],[1.039,width]]:[[-width,width]]
 for(let row=0;row<3;row++)for(const [a,b] of ranges){
  const span=b-a,n=Math.max(3,Math.round(span/.663)+(row%2))
  let left=a
  for(let i=1;i<=n;i++){
   const right=a+i*span/n+(i===n?0:.07*sin(id+row*39+i*55))
   block(p,(left+right)/2,.062+.24*row,.078,right-left-.009,.227,.136+.023*sin(81*i+row),
    tint(id%2?0xbdb2a2:0xcbab87,.81+.156*cos(i*25.6+row*3.55)))
   left=right
  }
  if(row===2)box(p,beam,(a+b)*.5,.687,.132,span,.071,.164)
 }
}
export function lintel(g,sign){
 const frame=group(g,sign*.989,0,3.065)
 box(frame,beam,0,1.584,0,.213,3.18,.29)
 for(let j=0;j<3;j++)block(frame,0,.11+j*.253,-.097,.373,.236,.32,j%2?0xc19b77:0xa48363)
 for(const h of [.794,2.42,2.877]){
  box(frame,edge,0,h,.043,.312,.114,.337)
  box(frame,brass,0,h+.075,.043,.273,.035,.295)
 }
 box(frame,edge,.016*sign,1.619,.144,.034,1.58,.021)
 gemstone(frame,0,1.574,.172,.127)
 brace(frame,beam,[0,2.511,.155],[0,3.094,.854],.144,.114)
}
function awning(g,x,c,id){
 // Tensioned stripes with a curved canvas profile and alternating scallops.
 const p=group(g,x,0,3)
 const n=[9,7,7,11,5,9][id],width=1.96/n,depth=[1.03,.735,.73,1.06,.58,.77][id]
 for(let s of [-1,1]){
  limb(p,iron,[s*.855,2.549,.109],[s*.855,2.92,depth],.037)
  limb(p,iron,[s*.855,3.41,.087],[s*.855,2.92,depth],.03)
 }
 limb(p,beam,[-1.03,2.936,depth],[1.03,2.936,depth],.035)
 for(let j=0;j<n;j++){
  const stripe=[bone,0x4da47b,0x2b486b,bone,0x99532c,0xf7dc8a][id]
  const color=j%2?stripe:c,u=(j-(n-1)*.5)*width
  const a=[],b=[],lip=[]
  for(let k=0;k<=6;k++){
   const f=k/6,h=2.936+.426*(1-f)**(id===4?1:1.75)
   const scallop=id===4?0:id===2||id===3?.162*(1-Math.abs(f*2-1)):.096*sin(pi*f)
   a.push([u-width/2,h,.095+(depth-.095)*f]);b.push([u+width/2,h,.095+(depth-.095)*f])
   lip.push([u+width*(f-.5),2.837-scallop,depth+.036])
  }
  strip(p,color,b,a).userData.fabric=id!==4
  strip(p,color,lip.map(([x])=>[x,2.942,depth+.034]),lip).userData.fabric=id!==4
  if(id===2||id===3)orb(p,brass,u,2.761,depth+.043,.032,.055,.014,true)
  if(id===1)orb(p,bone,u,2.846,depth+.043,.035,.049,.011,true)
  strip(p,brass,lip.map(([x,y,z])=>[x,y+.018,z+.003]),lip)
 }
}
function entrance(g,id,c){
 const p=group(g,0,0,3)
 box(p,beam,0,3.026,.044,2.307,.194,.31)
 // A fanlight above the lintel.
 const glass=id%2?0x52b7b1:0xfcb750
 const fan=[]
 for(let j=0;j<12;j++){
  const point=i=>[.858*cos(pi*i/12),3.113+.562*sin(pi*i/12),.144]
  fan.push([0,3.113,.144],point(j),point(j+1))
  if(j%2===0)limb(p,edge,[0,3.113,.152],point(j),.025,.021,5)
 }
 faces(p,glass,fan).userData.litGlass=true
 arch(p,beam,0,3.118,.168,.896,.574,.103,.102)
 arch(p,brass,0,3.114,.215,.803,.49,.021,.026)
 // Flared hood over the open door. The horizontal threshold is kept flush.
 for(const s of [-1,1]){
  const a=[],b=[]
  for(let j=0;j<=9;j++){
   const u=j/9,h=3.215+.651*(1-u)**1.5+.085*u**9
   a.push([s*1.179*u,h,.076]);b.push([s*1.179*u,h-.166,.96])
  }
  strip(p,guilds[id].roof,s>0?a:b,s>0?b:a).userData.plaster=true
  molding(p,beam,b,.121,.143)
  molding(p,ochre,b.map(([x,y,z])=>[x,y+.036,z+.072]),.026,.029)
 }
 box(p,edge,0,3.799,.52,.168,.159,1.122).rotation.x=.181
 gemstone(p,0,3.689,1.094,.173)
 box(p,0xbda786,0,-.058,.246,1.809,.101,.549).userData.plaster=true
 // Lanterns sit outboard of the walking corridor.
 for(let sign of [-1,1]){
  const lamp=group(p,1.086*sign,2.919,.617)
  limb(lamp,iron,[0,.102,0],[0,-.217,0],.018)
  cyl(lamp,iron,0,-.235,0,.06,.171,.134,6)
  cyl(lamp,0xffda83,0,-.458,0,.145,.104,.316,6).userData.litGlass=true
  for(let i=0;i<6;i++){
   const a=i*pi/3
   limb(lamp,iron,[.146*sin(a),-.307,.146*cos(a)],[.101*sin(a),-.615,.101*cos(a)],.011,.011,4)
  }
  cyl(lamp,iron,0,-.645,0,.134,.07,.071,6)
  orb(lamp,brass,0,-.72,0,.055,.085,.055,true)
 }
}
export function doorDetails(door,c){
 for(let s of [-1,1]){
  for(const h of [.403,2.59]){
   for(let j=0;j<4;j++)stud(door,.146+j*.238,h,s*.116,.035)
   for(let q of [-1,1]){
    limb(door,iron,[.73,h,s*.091],[1.089,h+q*.17,s*.091],.041,.018,5)
    hoop(door,iron,1.069,h+q*.209,s*.108,.068,.018)
   }
  }
  for(let j=-1;j<=1;j+=2){
   box(door,tint(c,.51),.888+.738*j,1.465,.079*s,.097,2.769,.054)
  }
  for(let y of [.179,1.475,2.82])box(door,tint(c,.56),.888,y,.078*s,1.524,.096,.051)
  hoop(door,edge,.88,2.09,.096*s,.371,.064)
  for(let k=0;k<8;k++)stud(door,.88+.365*cos(k*pi/4),2.09+.365*sin(k*pi/4),.163*s,.026)
  box(door,iron,1.491,1.245,.09*s,.146,.319,.042)
  hoop(door,brass,1.491,1.251,.131*s,.091,.018)
 }
 hoop(door,brass,.88,1.124,.174,.113,.027)
 stud(door,.88,1.25,.166,.062)
}

// Raised corners meet a dipping ridge. The carpentry, plaster and overlapping
// tile courses share this curve so each guild can change the shape of its roof.
const run=4.274,overhang=3.626
function rise(guild,x,z){
 const t=Math.abs(x)/run
 return 4.035+.143*(z/overhang)**4+(guild.ridge-4.035)*Math.max(0,1-t)**guild.bow+.289*t**13
}
function shingles(g,id,s){
 const guild=guilds[id],rows=14,cols=19,pitch=run/rows,step=overhang*2/cols
 for(let row=0;row<rows;row++){
  const offset=row%2*.5
  for(let col=0;col<cols+offset;col++){
   const pattern=row*13.2+col*64.57+id*5
   const tone=.96+.115*sin(pattern)+.076*cos(5.178*col+row)+.057*sin(row*2.7)
   const start=step*(col-offset)-overhang
   const x=pitch*row-.035
   const top=[],lip=[],base=[]
   for(let k=0;k<=5;k++){
    const f=k/5,z=MathUtils.clamp(start+.004+(step-.008)*f,-overhang,overhang)
    const u=row===rows-1?run+.01:x+pitch+.029
    const out=u+(.069+.016*sin(pattern))*sin(pi*f)
    const crown=.018*sin(pi*f)
    const h=rise(guild,u,z)+.131+.009*sin(pattern)+crown
    top.push([s*x,rise(guild,x,z)+.045+crown,z])
    lip.push([s*out,h,z])
    base.push([s*out,h-.066,z])
   }
   // Clip the two half-tiles on alternate courses at the verge.
   const first=offset&&col===0?2:0,last=offset&&col===cols?3:5
   const pts=[]
   function quad(a,b,c,d){
    if(s===1)pts.push(a,b,c,a,c,d)
    else pts.push(a,c,b,a,d,c)
   }
   for(let k=first;k<last;k++){
    quad(top[k],top[k+1],lip[k+1],lip[k])
    quad(lip[k],lip[k+1],base[k+1],base[k])
   }
   for(const k of [first,last]){
    const [x,y,z]=top[k],bottom=[x,y-.053,z]
    if(k===first)quad(top[k],lip[k],base[k],bottom)
    else quad(lip[k],top[k],bottom,base[k])
   }
   faces(g,tint(guild.roof,tone),pts).userData.plaster=true
  }
 }
}
function roof(g,id){
 const guild=guilds[id]
 for(const s of [-1,1]){
  const points=(z,offset)=>Array.from({length:19},(_,i)=>{
   const x=s*run*i/18
   return [x,rise(guild,x,z)+offset,z]
  })
  for(let k=-4;k<4;k++){
   const a=points(k*overhang/4,0),b=points((k+1)*overhang/4,0)
   strip(g,beam,s>0?a:b,s>0?b:a)
  }
  shingles(g,id,s)
  // A deep timber fascia with gilt beading and exposed rafter tails.
  for(let j of [-1,1]){
   const z=j*(overhang+.014)
   molding(g,beam,points(z,-.026),.302,.235)
   molding(g,edge,points(z+j*.071,.094),.103,.172)
   molding(g,ochre,points(z+j*.119,-.084),.042,.043)
   const pin=group(g,s*4.17,rise(guild,4.17,z)-.029,z+.126*j)
   pin.rotation.y=j<0?pi:0
   stud(pin,0,0,.022,.07)
   limb(pin,beam,[0,-.056,-.126],[0,-.367,-.126],.089,.058)
   orb(pin,brass,0,-.375,-.126,.106,.179,.106,true)
  }
  const eave=group(g,s*4.22,0,0);eave.rotation.y=s*pi/2
  box(eave,guild.trim,0,4.238,0,7.339,.156,.225)
  box(eave,edge,0,4.153,.017,7.317,.064,.25)
  for(let j=-4;j<=4;j++){
   const x=j*.769
   box(eave,beam,x,3.972,-.325,.146,.177,.866)
   brace(eave,edge,[x,3.251,-.519],[x,3.951,-.002],.152)
   box(eave,edge,x,3.182,-.47,.197,.157,.21)
   stud(eave,x,3.963,.114,.041)
  }
 }
 // Segmented cylindrical ridge, with broad caps at the raised ends.
 for(let i=-8;i<=8;i++){
  const z=i*.43
  const point=t=>[0,rise(guild,0,t)+.026,t]
  limb(g,i%2?guild.trim:tint(guild.trim,1.23),point(z-.226),point(z+.226),.181,.19,10)
  limb(g,Math.abs(i)===8?brass:edge,point(z+.178),point(z+.225),.195,.195,10)
 }
}
function gable(g,id,plaster,front){
 const guild=guilds[id]
 const p=group(g,0,0,front?3:-3)
 p.rotation.y=front?0:pi
 const height=x=>rise(guild,x,3)-.026
 const profile=[],base=[]
 for(let j=-16;j<=16;j++){
  const x=3.6*j/16
  profile.push([x,height(x),.063])
  base.push([x,3.975,.063])
 }
 strip(p,plaster,profile,base).userData.plaster=true
 box(p,beam,0,3.945,.025,7.69,.215,.391)
 box(p,edge,0,3.815,.068,7.713,.067,.358)
 box(p,ochre,0,3.909,.214,7.427,.029,.032)
 box(p,beam,0,(3.976+height(0))/2,.138,.188,height(0)-3.976,.205)
 for(const s of [-1,1]){
  for(let x of [.763,1.956,2.969]){
   const span=height(x)-4.0
   box(p,beam,x*s,4+span*.5,.106,.125,span,.168)
   stud(p,x*s,3.986,.229)
  }
  brace(p,edge,[s*.751,4.056,.115],[s*1.941,height(1.941)-.103,.115],.133,.14)
  brace(p,beam,[s*1.969,4.033,.119],[s*2.946,height(2.946)-.046,.119],.09,.125)
  const y=height(.747)
  brace(p,beam,[s*.13,y+.029,.172],[s*.749,y-.59,.172],.095,.14)
  const bracket=group(p,s*3.581,0,.104)
  box(bracket,beam,0,3.522,.018,.209,.758,.208)
  brace(bracket,beam,[0,3.189,.062],[s*.445,3.984,.43],.155)
  box(bracket,edge,0,3.324,0,.287,.149,.31)
  stud(bracket,0,3.321,.179,.065)
 }
 // Rear oculus with radial tracery echoes the guild emblem on the street side.
 if(!front){
  const y=4.986
  const oculus=cyl(p,0x35576a,0,y,.232,.626,.626,.102,20)
  oculus.rotation.x=pi/2
  oculus.userData.litGlass=true
  hoop(p,beam,0,y,.287,.631,.093)
  hoop(p,ochre,0,y,.306,.526,.027)
  for(let j=0;j<8;j++)brace(p,edge,[0,y,.312],[.53*cos(pi*j/4),y+.53*sin(pi*j/4),.312],.041)
  gemstone(p,0,y,.342,.165)
 }
}
function chimney(g,id){
 const p=group(g,2.32,0,-2.43)
 const top=[7.14,6.637,6.872,6.409,7.07,6.798][id]
 const clay=[0xb05835,0xa38472,0x8d6555][id%3]
 box(p,0x83544a,0,(4.026+top)*.5,0,.844,top-4.026,.844).userData.plaster=true
 for(let side=0;side<4;side++){
  const q=group(p);q.rotation.y=side*pi/2
  for(let row=0;row<10;row++){
   const y=top-.176-row*.203
   const count=2+row%2
   for(let k=0;k<count;k++){
    const x=(k-(count-1)*.5)*.487
    block(q,x*(count===3?.758:1),y,.403,count===3&&k!==1?.225:.469,.195,.071,
      tint(clay,.98+.24*cos(k*6.72+row*2.59+side)))
   }
  }
 }
 for(let dy of [0,-.341])box(p,beam,0,top+dy,0,1.087,.117,1.092).userData.plaster=true
 box(p,0xdba77e,0,top+.078,0,1.153,.09,1.151).userData.plaster=true
 const twins=id===0||id===4
 for(const x of twins?[-.241,.241]:[0]){
  const w=twins?.181:.303,h=x<0?.409:.627
  cyl(p,clay,x,top+h*.5,0,w*.76,w,h,12)
  cyl(p,clay,x,top+h+.023,0,w*1.08,w*.95,.123,12)
  cyl(p,shadow,x,top+h+.085,0,w*.77,w*.77,.011,12)
 }
}
// Trade silhouettes readable from the road.
function rooftop(g,id,c){
 const guild=guilds[id]
 const p=group(g,0,guild.ridge,.771)
 if(id===1||id===4||id===5){
  const patina=id===1?0x22645d:id===4?0x874533:0x668240
  cyl(p,beam,0,-.166,0,.619,.7,.587,8)
  cyl(p,edge,0,.197,0,.582,.686,.204,8)
  cyl(p,brass,0,.269,0,.523,.545,.048,8)
  for(let j=0;j<8;j++){
   const x=.46*sin(j*pi/4),z=.46*cos(j*pi/4)
   cyl(p,beam,x,.549,z,.048,.065,.526)
  }
  if(id===4){
   cyl(p,brass,0,.551,0,.106,.238,.377,14)
   orb(p,copper,0,.337,0,.068)
  }else{
   cyl(p,id===1?0x68d4bc:0xffce78,0,.532,0,.426,.421,.546)
  }
  const points=id===1?[[.665,.799],[.696,.882],[.511,.967],[.398,1.217],[.189,1.37],[.054,1.614]]
    :[[.695,.799],[.692,.861],[.384,.992],[.076,id===4?1.662:1.341]]
  const cap=mesh(p,new LatheGeometry(points.map(a=>new Vector2(...a)),8),patina)
  cap.material.side=DoubleSide
  cyl(p,copper,0,.8,0,.72,.707,.08)
  cyl(p,brass,0,.747,0,.61,.598,.038)
  for(let k=0;k<8;k++){
   const pts=points.map(([r,y])=>[r*sin(k*pi/4),y,r*cos(k*pi/4)])
   for(let i=1;i<pts.length;i++)limb(p,copper,pts[i-1],pts[i],.019,.019,5)
  }
  const h=points.at(-1)[1]
  orb(p,brass,0,h,0,.089,.157,.089)
  if(id===5)orb(p,0x80ad39,.062,h+.172,0,.065,.157,.061,true).rotation.z=-.617
 }else{
  cyl(p,beam,0,.164,0,.134,.424,.414)
  cyl(p,brass,0,.367,0,.169,.185,.071)
  cyl(p,iron,0,.834,0,.032,.058,1.28)
  orb(p,brass,0,1.516,0,.104,.14,.103,true)
  if(id===0){
   // A wheat sheaf, tied above the ridge.
   for(let j=-1;j<=1;j++){
    const stalk=group(p,0,.452,0)
    stalk.rotation.z=j*.497
    limb(stalk,ochre,[0,0,0],[0,.93,0],.032,.021)
    for(let k=0;k<3;k++)for(let side of [-1,1]){
     orb(stalk,brass,.069*side,.422+.182*k,0,.071,.149,.065).rotation.z=-.622*side
    }
    orb(stalk,brass,0,.965,0,.066,.157,.06)
   }
  }else if(id===2){
   const rose=group(p,0,.973,0)
   for(let j=0;j<3;j++){
    const ring=mesh(rose,new TorusGeometry(.486,.027,5,24),brass)
    ring.rotation.set(.3,j*pi/3,.5)
   }
   hoop(rose,copper,0,0,0,.538,.029)
   orb(rose,0x7fc6d0,0,0,0,.201)
   for(const s of [-1,1]){
    limb(rose,brass,[.45*s,0,0],[.945*s,0,0],.044,.025)
    orb(rose,brass,.96*s,0,0,.211,.122,.057,true)
   }
  }else{
   for(let s of [-1,1]){
    const a=[],b=[],edge=[]
    for(let k=0;k<=12;k++){
     const f=k/12,u=1.36*f,z=.158*sin(f*9),y=1.369-(s<0?.632:0)+.218*f*f-.135*sin(pi*f)
     a.push([s*u,y,z]);b.push([s*u,y-.398*(1-.97*f),z]);edge.push([s*u,y-.047*(1-f),z-.004])
    }
    strip(p,s>0?c:0x48a4a8,a,b).userData.fabric=true
    strip(p,brass,a,edge)
   }
  }
 }
}
export {roof,gable,foundation,entrance,chimney,brace,ivy,flower,hoop}
export function street(g,id,c,plaster,carpenter=false){
 roof(g,id)
 for(const front of [false,true]){
  gable(g,id,plaster,front)
  const facade=group(g,0,0,front?3:-3)
  facade.rotation.y=front?0:pi
  foundation(facade,3.6,front,id)
  if(!front){
   for(let x of [-2.18,0,2.18])box(facade,beam,x,2.2,.105,.171,3.227,.157)
   box(facade,edge,0,2.755,.129,7.079,.116,.144)
   for(let s of [-1,1])brace(facade,beam,[s*2.186,1.138,.117],[.069*s,2.731,.117],.142)
  }
 }
 for(let sign of [-1,1]){
  const side=group(g,3.6*sign,0,0)
  side.rotation.y=sign*pi/2
  foundation(side,3.045,false,id)
  box(side,beam,0,3.113,.146,6.124,.152,.114)
  box(side,beam,0,3.877,.106,6.035,.192,.166)
  for(let s of [-1,1]){
   box(side,beam,s*1.537,1.91,.142,.11,2.53,.149)
   brace(side,beam,[s*2.932,1.586,.126],[s*1.588,3.035,.126],.131)
   ivy(side,s*2.808,3.077,.234,s*-.196,.666+.512*sin(s+id)**2,1.59*s+id)
  }
  for(let s of [-1,1]){
   const corner=group(g,sign*3.573,0,s*2.977)
   for(let j=0;j<5;j++){
    const stone=j%2?0xbf9775:0xd6b18a
    const width=j%2?.391:.493,d=j%2?.474:.383
    box(corner,stone,0,.196+j*.379,0,width,.359,d).userData.plaster=true
   }
  }
  awning(g,sign*2.175,c,id)
  // One heavier cascade and a shorter return trail the window valance.
  for(let k=0;k<3;k++){
   const length=[.771,1.405,.407][k]*(.96+.39*sin(sign*2.819+id))
   ivy(g,sign*(3.356+k*.13),3.716,3.239,-sign*.119,length,id+k*4)
  }
  ivy(g,sign*3.293,3.673,3.238,-sign*1.195,.196,id)
  for(let j=0;j<6;j++){
   flower(g,sign*(3.512+.117*cos(j*5)),3.422-.138*j,3.34,.058,j%2?bone:guilds[id].bloom)
  }
 }
 entrance(g,id,c)
 chimney(g,id)
 if(!carpenter)rooftop(g,id,c)
}
