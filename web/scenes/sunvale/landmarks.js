// The astronomical clock and the lamps share the village's eight-point sun.
import {
 BufferGeometry,CatmullRomCurve3,Color,DoubleSide,Float32BufferAttribute,Group,MeshBasicMaterial,
 MeshStandardMaterial,TorusGeometry,TubeGeometry,Vector3
} from 'three'
import {mesh,group,box,cyl,limb,orb} from '../../../world.js'
import {height,clockSite,lampLift} from '../../gameplay/sites.js'

const {PI,sin,cos}=Math,tau=2*PI
const limestone=0xe5bd8f,ivory=0xffe0ab,ochre=0xc28859,shade=0x7e5445
const iron=0x243444,brass=0xd38a36,honey=0xffc554,gleam=0xffe9a0
const mahogany=0x522e2b,blue=0x144061,teal=0x287688,night=0x142036
const glass=new MeshBasicMaterial({color:0xffdf8b})
const ceramic=new MeshStandardMaterial({vertexColors:true,side:DoubleSide})
const amber=new MeshBasicMaterial({vertexColors:true,side:DoubleSide})
const shadeBy=(c,a)=>new Color(c).multiplyScalar(a).getHex()

// Duplicate vertices along crisp edges for sculpted silhouettes and painted
// occlusion on the stone bevels, roof shingles and cast bronze.
function panels(parent,draw,material=ceramic) {
  const points=[],rgb=[],index=[]
  function face(color,...corners){
    const i=points.length/3
    corners.forEach((v,k)=>{
      points.push(...v)
      rgb.push(...new Color(Array.isArray(color)?color[k]:color))
    })
    for(let j=2;j<corners.length;j++)index.push(i,i+j-1,i+j)
  }
  draw(face)
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(points,3))
  geo.setAttribute('color',new Float32BufferAttribute(rgb,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return mesh(parent,geo,material)
}

// [radius,height,tone] rings, revolved in XZ. Radii can taper inwards
// for the hollow underside of the bell and the lantern caps.
function turn(g,profile,n=12,mat=ceramic){
  return panels(g,face=>{
    const p=([r,y],i)=>[r*sin(tau*i/n),y,r*cos(tau*i/n)]
    for(let k=1;k<profile.length;k++){
      const a=profile[k-1],b=profile[k]
      for(let i=0;i<n;i++){
        const c=[a[2],a[2],b[2],b[2]]
        face(c,p(a,i),p(a,i+1),p(b,i+1),p(b,i))
      }
    }
  },mat)
}
function ring(g,x,y,z,r,w,c,n=24){
  return mesh(g,new TorusGeometry(r,w,5,n),c,x,y,z)
}
function stud(g,x,y,z,r,h,c){
  return orb(g,c,x,y,z,r,h,r,true)
}
function sun(g,r,z,c){
  panels(g,face=>{
    for(let i=0;i<16;i++){
      const p=j=>{
        const t=j*PI/8,d=j%2?.242:j%4?.698:1
        return [r*d*sin(t),r*d*cos(t),z]
      }
      face(i%2?c:shadeBy(c,.55),[0,0,z+r*.21],p(i+1),p(i))
    }
  })
}
function stone(g,x,y,z,w,h,d,c){
  const a=w*.5,b=h*.5,r=Math.min(.038,w*.073,h*.11)
  panels(g,face=>{
    const corners=(s,v)=>[[-a+s+x,-b+s+y,v],[a-s+x,-b+s+y,v],[a-s+x,b-s+y,v],[-a+s+x,b-s+y,v]]
    const base=corners(0,z-d),edge=corners(0,z-r),top=corners(r,z)
    face([shadeBy(c,.88),shadeBy(c,.95),c,c],...top)
    for(let j=0;j<4;j++){
      const i=(j+1)%4
      face(shadeBy(c,.73),base[j],base[i],edge[i],edge[j])
      face(shadeBy(c,[.54,.92,1.21,.8][j]),edge[j],edge[i],top[i],top[j])
    }
  })
}
function arch(g,x,y,z,r,w,n,depth=.25){
  panels(g,face=>{
    for(let i=0;i<n;i++){
      const a=(i+.021)*PI/n,b=(i+.979)*PI/n
      const keystone=i===(n-1)/2
      const point=(u,v,d)=>[x+sin(u-PI/2)*v,y+sin(u)*v,z+d]
      const c=keystone?honey:i%2?limestone:ivory
      const h=w*(keystone?1.39:1)
      const k=keystone?.057:0
      const p=point(a,r,k),q=point(b,r,k),m=point(b,r+h,k),o=point(a,r+h,k)
      face(c,p,q,m,o)
      face(shade,point(a,r,-depth),point(b,r,-depth),q,p)
      face(ochre,point(b,r+h,-depth),point(a,r+h,-depth),o,m)
      face(ochre,point(a,r,-depth),p,o,point(a,r+h,-depth))
      face(ochre,point(b,r,-depth),point(b,r+h,-depth),m,q)
    }
  })
}

function clock(g){
  const face=group(g,0,6.814,2.03)
  const disc=(z,r,d,c)=>cyl(face,c,0,0,z,r,r,d,40).rotation.x=PI/2
  disc(0,1.356,.27,shade)
  disc(.136,1.296,.103,brass)
  disc(.21,1.203,.082,night)
  disc(.255,.821,.034,blue)
  ring(face,0,0,.235,1.22,.066,honey,40)
  ring(face,0,0,.28,.813,.023,honey,36)
  for(let i=0;i<60;i++){
    const a=i*PI/30
    if(i%5){
      box(face,brass,1.102*sin(a),1.102*cos(a),.269,.024,.064,.039).rotation.z=-a
      continue
    }
    const tick=group(face)
    tick.rotation.z=-a
    if(i%15===0){
      stud(tick,0,.984,.283,.126,.223,honey)
      stud(tick,0,.984,.344,.068,.123,teal)
    }else{
      box(tick,gleam,0,.994,.273,.056,.244,.038)
      box(tick,honey,0,1.103,.284,.132,.041,.047)
    }
    stud(tick,0,.701,.279,.03,.04,gleam)
  }
  sun(face,.62,.289,brass)
  const pivot=group(face)
  function pointer(name,z,l,angle){
    const hand=group(pivot,0,0,z)
    hand.name=name
    hand.rotation.z=angle
    box(hand,gleam,0,l*.304,0,.067,l,.042)
    stud(hand,0,l*.768,0,.102,l*.249,honey)
    stud(hand,0,-l*.206,0,.065,.096,honey)
    return hand
  }
  const hour=pointer('Hour hand',.405,.625,11*PI/36)
  const minute=pointer('Minute hand',.44,.872,-PI/3)
  stud(face,0,0,.473,.136,.136,gleam)
  return {pivot,hour,minute}
}

function niche(g,x,y,z,r,h){
  box(g,mahogany,x,y+h/2,z,2*r+.06,h+.05,.094)
  cyl(g,mahogany,x,y+h,z,r+.03,r+.03,.091,18).rotation.x=PI/2
  for(const s of [-1,1]){
    stone(g,x+s*(r+.092),y+h*.49,z+.17,.191,h+.087,.265,limestone)
    box(g,glass,x+s*r*.427,y+h*.513,z+.052,r*.697,h*.861,.026)
    box(g,brass,x+s*r*.436,y+h*.47,z+.074,r*.746,.045,.029)
  }
  const eye=group(g,x,y+h+.067,z+.07)
  sun(eye,r*.764,0,honey)
  arch(g,x,y+h,z+.18,r,.183,9)
  stone(g,x,y-.045,z+.244,r*2+.594,.184,.409,ivory)
}
function shrine(w){
  // At the interaction point a brass ring hangs under three sunstones.
  const g=group(w,0,0,2.047)
  box(g,mahogany,0,.878,0,1.957,3.241,.18)
  cyl(g,mahogany,0,2.226,0,.98,.98,.185,26).rotation.x=PI/2
  for(let i=-4;i<=4;i++){
    const h=2.78+Math.sqrt(.92-(i*.201)**2)
    box(g,i%2?0x783d2e:0x8c4934,i*.206,h/2-.667,.074,.19,h,.087)
  }
  for(const s of [-1,1]){
    for(let j=-2;j<6;j++)stone(g,s*1.134,.105+j*.383,.171,.35,.369,.27,j%2?ivory:limestone)
    stone(g,s*1.134,2.26,.242,.495,.17,.385,ivory)
  }
  arch(g,0,2.276,.207,.961,.369,13)
  for(const y of [.253,1.939]){
    box(g,iron,0,y,.134,1.948,.14,.062)
    for(let j=-3;j<4;j++)stud(g,.272*j,y,.189,.04,.04,honey)
  }
  const seal=group(g,0,1.252,.164)
  cyl(seal,night,0,0,0,.619,.619,.092,24).rotation.x=PI/2
  ring(seal,0,0,.05,.596,.047,brass)
  sun(seal,.536,.074,honey)
  cyl(seal,brass,0,0,.19,.141,.199,.256,12).rotation.x=PI/2
  ring(seal,0,-.242,.31,.266,.054,honey)
  for(let i=-1;i<=1;i++){
    const a=i*.6
    stud(g,.704*sin(a),2.115+.644*cos(a),.164,.173,.236,brass)
    stud(g,.704*sin(a),2.115+.644*cos(a),.237,.109,.172,glass)
  }
}

function ivy(w,sign,x,y,z,count){
  const greens=[0x37612b,0x788f2c,0x5c912d,0x91b435,0x527328]
  panels(w,face=>{
    const start=i=>[x+sign*(.104*sin(i*.84)+.07*sin(i*1.13)),y-i*.113,z+.069*cos(i*.54)]
    for(let i=0;i<count;i++){
      const a=start(i),b=start(i+1)
      face(0x536024,a,b,[b[0]+.022,b[1],b[2]],[a[0]+.022,a[1],a[2]])
      const dir=i%2?-sign:sign
      const size=(1-i*.431/count)*(.93+.226*sin(1.56*i+x))
      const p=(u,v,d)=>[a[0]+dir*size*u,a[1]+v*size,a[2]+d*size]
      const c=greens[(i*73+count)%5]
      const tip=p(.247,-.233,.081),mid=p(.131,-.075,.129)
      face(c,a,p(.012,-.147,.027),mid)
      face(shadeBy(c,.86),p(.012,-.147,.027),tip,mid)
      face(shadeBy(c,1.3),a,mid,p(.18,.013,.066))
      face(c,p(.18,.013,.066),mid,tip)
    }
  })
}

function towerBase(tower){
  const clocks=[]
  box(tower,shade,0,3.78,0,3.876,9.134,3.876)
  const wall=[0xd99f72,0xdca676,0xe5b785,0xf4c996,0xf8d3a0,0xe5b78a]
  for(let side=0;side<4;side++){
    const w=group(tower)
    w.rotation.y=side*PI/2
    for(let i=0;i<24;i++){
      const y=-.677+.38*i
      for(let j=0;j<4+(i%2);j++){
        const x=Math.max(-1.743,Math.min(1.743,(j-1.5-.5*(i%2))*.99))
        if(!side&&Math.abs(x)<.535&&y<2.06)continue
        const width=Math.min(.99,2*(1.996-Math.abs(x)))
        const c=wall[Math.floor(2+1.967*sin(37*i+7*j+side))+(i<5?0:2)]
        stone(w,x,y,1.968+.028*sin(i*38+j),width-.009,.375,.165,c)
      }
      if(i%2!==side%2)for(const s of [-1,1]){
        stone(w,s*1.805,y,2.087,.591,.368,.603,i%3===0?limestone:ivory)
      }
    }
    if(side===0)shrine(w)
    else {
      niche(w,0,.971,2.01,.525,1.134)
      stone(w,0,3.023,2.147,1.643,.16,.278,ivory)
    }
    for(const s of [-1,1]){
      niche(w,s*.46,3.874,2.019,.271,.73)
      for(let j=0;j<3;j++)stone(w,s*1.652,7.797+j*.181,2.127+j*.091,.362,.193,.405+j*.09,limestone)
      ivy(w,s,s*1.576,3.675,2.167,s>0?9:17)
      ivy(w,s,s*1.198,3.648,2.222,s>0?6:9)
      ivy(w,s,s*1.696,5.346,2.152,s>0?10:7)
      ivy(w,s,s*1.613,7.727,2.157,s>0?6:10)
    }
    clocks.push(clock(w))
  }
  for(const [y,a,h,c] of [[.337,4.217,.155,ochre],[.452,4.28,.104,ivory],
    [3.612,4.259,.091,shade],[3.698,4.325,.115,limestone],[5.277,4.222,.078,ochre],
    [5.338,4.316,.066,ivory],[8.201,4.525,.139,shade],[8.36,4.767,.237,ivory],
    [8.501,4.837,.104,brass],[8.595,4.737,.094,mahogany]]){
    if(y<1){
      box(tower,c,0,y,-.195,a,h,a-.39)
      for(const s of [-1,1])box(tower,c,s*(a/4+.569),y,a/2-.221,a/2-1.138,h,.442)
    }else box(tower,c,0,y,0,a,h,a)
  }
  return clocks
}

function belfry(tower){
  for(const x of [-1.748,1.748])for(const z of [-1.748,1.748]){
    const pier=group(tower,x,8.629,z)
    for(const [y,w,h,c] of [[.166,.784,.332,limestone],[.352,.718,.125,ivory],[2.228,.741,.151,limestone],[2.354,.814,.134,ivory]]){
      box(pier,c,0,y,0,w,h,w)
    }
    turn(pier,[[.361,.396,ochre],[.361,.498,honey],[.302,.558,limestone],
      [.274,1.959,ivory],[.361,2.042,ochre],[.361,2.18,honey]])
  }
  for(let i=0;i<4;i++){
    const wall=group(tower)
    wall.rotation.y=i*PI/2
    arch(wall,0,10.967,2.047,1.384,.343,13,.604)
    for(const s of [-1,1]){
      box(wall,limestone,s*1.744,11.682,1.748,.626,1.361,.644)
      box(wall,limestone,s*1.338,12.067,1.748,.409,.691,.562)
      box(wall,limestone,s*.919,12.222,1.748,.488,.381,.53)
    }
    for(let j=-3;j<=3;j++){
      box(wall,mahogany,.507*j,12.373,2.096,.198,.236,.621).rotation.x=.225
      stud(wall,.507*j,12.337,2.401,.089,.113,honey)
    }
  }
  // The axle stays fixed as the bell swings.
  box(tower,mahogany,0,11.024,0,.297,.285,3.657)
  box(tower,mahogany,0,11.984,0,.282,1.837,.251)
  for(const z of [-1.182,1.182])limb(tower,mahogany,[0,11,z],[0,12.393,z],.122)
  box(tower,mahogany,0,12.482,0,4.748,.31,4.748)
}

function sunvaleBell(){
  const g=new Group()
  g.name='Sunvale bell'
  g.position.set(clockSite.x,height(clockSite.x,clockSite.z)+11,clockSite.z)
  turn(g,[[.176,-.226,shade],[.566,-.504,shade],[.767,-1.205,mahogany],[1.03,-1.625,shade],
    [1.148,-1.65,brass],[1.193,-1.634,honey],[1.193,-1.545,gleam],[1.044,-1.454,brass],
    [.915,-1.269,ochre],[.929,-1.199,honey],[.899,-1.162,gleam],[.847,-1.162,brass],
    [.728,-.558,0xf4ab40],[.761,-.502,honey],[.747,-.452,gleam],[.699,-.434,brass],
    [.64,-.281,honey],[.41,-.163,brass],[.125,-.123,ochre]],32)
  for(let j=0;j<8;j++){
    const crest=group(g)
    crest.rotation.y=j*PI/4
    const star=group(crest,0,-.853,.799)
    star.rotation.x=-.193
    sun(star,.244,0,gleam)
  }
  cyl(g,brass,0,-.116,0,.258,.359,.318,14)
  return g
}

function clapper(){
  const g=new Group()
  g.name='Bell clapper'
  g.position.y=-.34
  cyl(g,mahogany,0,-.66,0,.074,.081,1.32,20)
  turn(g,[[.04,-1.588,brass],[.161,-1.534,brass],[.23,-1.43,honey],
    [.243,-1.302,honey],[.192,-1.215,brass],[.076,-1.139,ochre]],24)
  return g
}

function spire(g){
  const slate=[0x245476,0x22628b,0x26708a,0x38889a,0x245f84,0x234670]
  const radius=t=>.128+3.237*(1-t)**1.642
  const y=t=>12.588+4.518*t
  turn(g,[[.021,12.408,shade],[3.248,12.408,mahogany],[3.337,12.498,brass],[3.339,12.611,honey]],24)
  // Staggered flared fish-scale shingles. Each course has a return lip
  // tucked into the previous one, so the eaves read from street level.
  panels(g,face=>{
    const tiers=13
    for(let j=0;j<tiers;j++){
      const n=40-2*j
      const p=(i,t,r,h)=>[(radius(t)+r)*sin(tau*(i+j*.5)/n),y(t)+h,(radius(t)+r)*cos(tau*(i+j*.5)/n)]
      for(let i=0;i<n;i++){
        const t=j/tiers,u=(j+1)/tiers
        const c=slate[Math.floor(2.995+2.99*sin(i*3.31+j*2.02))]
        const a=p(i,t,.065,.036),b=p(i+.5,t,.121,-.062),d=p(i+1,t,.065,.036)
        const l=p(i,u,.021,.08),m=p(i+.5,u,.045,.08),r=p(i+1,u,.021,.08)
        face([c,c,blue,blue],a,b,m,l)
        face([c,shadeBy(c,.84),blue,blue],b,d,r,m)
        const left=p(i,t,-.072,.021),mid=p(i+.5,t,-.05,-.07),right=p(i+1,t,-.072,.021)
        face(night,left,mid,b,a)
        face(night,mid,right,d,b)
      }
    }
  })
  turn(g,[[.338,16.448,brass],[.287,16.519,honey],[.197,16.892,gleam],
    [.085,17.064,brass],[.047,18.728,honey]],16)
  orb(g,honey,0,17.062,0,.222)
  stud(g,0,18.759,0,.112,.269,gleam)
  // Bifurcated silk pennant with two gilt selvedges.
  panels(g,face=>{
    const point=(t,h)=>{
      const split=Math.max(0,1-Math.abs(h-.5)*2)
      const u=t-.26*split*t**6
      return [2.859*u,18.525-.943*h+.103*sin(u*6)-.171*u+.32*h*u,.336*sin(u*9)]
    }
    for(let j=0;j<20;j++)for(const [a,b,c] of [[0,.068,honey],[.068,.5,0xe43c33],[.5,.932,0xd61e36],[.932,1,honey]]){
      face(c,point(j/20,b),point((j+1)/20,b),point((j+1)/20,a),point(j/20,a))
    }
  })
}

// Extend only the straight shaft. The crest, bracket and swinging pendant
// share the same lift so the hook stays attached.
function lamppost(post,s){
  turn(post,[[.414,-.25,shade],[.414,.139,ochre],[.344,.256,limestone],
    [.311,.472,ivory],[.291,.485,shade],[.29,.59,iron],[.226,.641,honey],
    [.181,.911,iron],[.194,.987,brass],[.145,1.053,honey],[.145,1.069,iron],[.131,2.691,iron],
    [.16,2.741,teal],[.161,2.794,honey],[.117,2.841,brass],[.117,2.86,iron],[.118,3.74,iron],
    [.176,3.762,brass],[.191,3.844,honey],[.053,4.09,teal]].map(([r,y,c])=>[r,y>1.069?y+lampLift:y,c]),10)
  stud(post,0,4.099+lampLift,0,.117,.218,honey)
  const bracket=group(post,0,lampLift)
  bracket.rotation.y=s===1?0:PI
  box(bracket,iron,.501,3.618,0,1.572,.152,.18)
  box(bracket,brass,.501,3.707,0,1.596,.042,.197)
  stud(bracket,1.293,3.612,0,.106,.149,honey)
  const path=[[-.214,3.625,0],[-.269,3.891,0],[.117,3.939,0],[.701,3.689,0]]
  const scroll=[[.041,2.768,0],[.235,3.063,0],[.604,3.303,0],[.549,3.522,0],[.315,3.508,0],[.354,3.363,0]]
  for(const [points,r,c] of [[path,.032,brass],[scroll,.047,iron]]){
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
    mesh(bracket,new TubeGeometry(curve,19,r,6),c)
    orb(bracket,honey,...points.at(-1),r*1.676)
  }
  for(const z of [-.141,.141])stud(bracket,0,3.639,z,.072,.089,honey)
}

function pendant(x,y,z){
  const g=new Group()
  g.name='Street lantern'
  g.position.set(x,y,z)
  ring(g,0,-.096,0,.089,.019,brass,10)
  ring(g,0,-.217,0,.084,.021,honey,10).rotation.y=PI/2
  turn(g,[[.022,-1.62,honey],[.106,-1.477,brass],[.095,-1.413,iron],
    [.291,-1.342,iron],[.318,-1.305,honey],[.316,-1.265,brass],[.234,-1.249,iron]],8)
  turn(g,[[.244,-1.275,0xff7a18],[.272,-1.144,0xffdc5a],[.284,-.937,0xfffeca],
    [.313,-.708,0xffe178],[.321,-.596,0xff8912]],8,amber)
  turn(g,[[.279,-.594,iron],[.429,-.63,iron],[.445,-.569,honey],
    [.271,-.498,teal],[.137,-.357,blue],[.106,-.293,iron],[.049,-.239,honey]],8)
  for(let i=0;i<8;i++){
    const rib=group(g)
    rib.rotation.y=i*PI/4
    limb(rib,iron,[0,-1.279,.258],[0,-.578,.328],.025,.032,5)
    limb(rib,brass,[0,-.568,.453],[0,-.326,.114],.019,.012,5)
    stud(rib,0,-.581,.433,.048,.087,honey)
    stud(rib,0,-1.248,.263,.058,.125,iron)
    stud(rib,0,-.674,.324,.076,.139,iron)
  }
  return g
}

export function landmarks(outdoors,lampSites,add){
  const tower=group(outdoors,clockSite.x,height(clockSite.x,clockSite.z),clockSite.z)
  const clocks=towerBase(tower)
  belfry(tower)
  spire(tower)
  add('bell',sunvaleBell())
  add('clapper',clapper())
  lampSites.forEach(([x,z,s],i)=>{
    const y=height(x,z)
    lamppost(group(outdoors,x,y,z),s)
    add('lamp'+i,pendant(x+.93*s,y+3.52+lampLift,z))
  })
  return clocks
}
