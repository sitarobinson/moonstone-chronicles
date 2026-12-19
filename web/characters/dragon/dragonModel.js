// Kilnwing. Bind-space geometry only; animation lives on the existing
// dragon, wing pivots and nine linked tail bones in the Sunvale pawn.
import {
 BufferGeometry,CatmullRomCurve3,Color,DoubleSide,Float32BufferAttribute,Group,MathUtils,Mesh,
 MeshBasicMaterial,MeshStandardMaterial,Raycaster,SphereGeometry,Vector3
} from 'three'
import {dragon,wings,tail} from '../../rigs/dragon.js'

const {sin, cos, PI} = Math
const tau = 2*PI
const V = (x,y,z) => new Vector3(x,y,z)
const color = hex => new Color(hex)
const hide=0x69caff, sky=0x94e1ff, ice=0xc8f8ff, blue=0x4588db
const indigo=0x404a96, amber=0xffb863, honey=0xffde91, horn=0xfff3d8
const paint = new MeshStandardMaterial({vertexColors:true, side:DoubleSide})
const light = new MeshBasicMaterial({vertexColors:true, side:DoubleSide})

function finish(parent, pos, tint, index, emissive=false) {
  const geo = new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new Float32BufferAttribute(tint,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const m = new Mesh(geo,emissive ? light : paint)
  m.castShadow=m.receiveShadow=true
  parent.add(m)
  return m
}

function egg(parent,c,at,size,tilt=0,glow=false,sides=12) {
  const geometry = new SphereGeometry(1,sides,Math.max(5,sides/2))
  const p=geometry.attributes.position
  const rgb=[]
  for(let i=0;i<p.count;i++)rgb.push(...color(c).multiplyScalar(.89+.109*p.getY(i)))
  geometry.setAttribute('color',new Float32BufferAttribute(rgb,3))
  const m = new Mesh(geometry,glow?light:paint)
  m.position.set(...at)
  m.scale.set(...size)
  m.rotation.z=tilt
  m.castShadow=m.receiveShadow=true
  parent.add(m)
  return m
}

// Loft an elliptical profile along a spline using a parallel-transported
// frame, so horns, toes and wing bones keep their section through bends.
// Section rows are [x,y,z,depth,width?].
function loft(parent,rows,root,tip=root,sides=10,samples=rows.length*3) {
  const center = new CatmullRomCurve3(rows.map(r=>V(...r.slice(0,3))))
  const pos=[],tint=[],index=[]
  const tangent=center.getTangent(0)
  const axis=Math.abs(tangent.z)<.94?V(0,0,1):V(1,0,0)
  let cross=axis.cross(tangent).normalize()
  for(let j=0;j<=samples;j++){
    const t=j/samples, f=t*(rows.length-1), k=Math.min(rows.length-2,Math.floor(f))
    const a=rows[k],b=rows[k+1]
    const r=MathUtils.lerp(a[3],b[3],f-k)
    const w=MathUtils.lerp(a[4]??a[3],b[4]??b[3],f-k)
    const at=center.getPoint(t),dir=center.getTangent(t)
    const side=dir.clone().cross(cross).normalize()
    cross=side.clone().cross(dir).normalize()
    const dye=color(root).lerp(color(tip),t*t)
    for(let i=0;i<sides;i++){
      const theta=tau*i/sides
      const p=at.clone().addScaledVector(cross,r*cos(theta)).addScaledVector(side,w*sin(theta))
      pos.push(...p)
      tint.push(...dye.clone().multiplyScalar(.875+.125*cos(theta)))
      if(j){
        const m=j*sides+i, n=j*sides+(i+1)%sides
        index.push(m-sides,n-sides,m,m,n-sides,n)
      }
    }
  }
  // End faces sit within the adjacent joint.
  for(let i=1;i<sides-1;i++){
    const k=sides*samples
    index.push(0,i+1,i,k,k+i,k+i+1)
  }
  return finish(parent,pos,tint,index)
}

function mirror(s,rows) {
  return rows.map(([x,y,z,...profile])=>[x,y,z*s,...profile])
}

function neckAndChest(){
  const chest=loft(dragon,[
    [-2.76,1.27,0,.398,.436],[-2.24,1.39,0,.42,.435],[-1.87,1.02,0,.525,.49],
    [-1.48,.34,0,.695,.608],[-.86,.04,0,1,.827],[-.21,-.028,0,.96,.844],
    [.49,-.027,0,.742,.715],[.96,.01,0,.678,.628],[1.45,.019,0,.439,.433],
    [1.63,.039,0,.229,.29]
  ],hide,blue,32,45)

  // Nested breast plates follow the throat's outer S-curve.
  const plates=[
    [-2.32,1.02,.18,.32],[-2.17,.906,.126,.381],[-2.085,.716,.105,.427],
    [-2.006,.515,.16,.46],[-1.91,.315,.28,.505],[-1.786,.088,.47,.56],
    [-1.607,-.183,.59,.584],[-1.4,-.407,.76,.607],[-1.167,-.644,.99,.614],
    [-.935,-.791,1.28,.62],[-.67,-.844,1.49,.608],[-.37,-.868,1.58,.59],
    [-.071,-.842,1.72,.57],[.22,-.748,1.816,.545],[.49,-.652,1.845,.491],
    [.762,-.603,1.667,.445],[1.024,-.559,1.746,.384]
  ]
  for(const [x,y,t,w] of plates){
    const inward=V(cos(t),sin(t),0)
    const origin=V(x,y,.0001).addScaledVector(inward,-1.5)
    const at=new Raycaster(origin,inward).intersectObject(chest,false)[0].point
    const base=at.clone().addScaledVector(inward,.085)
    egg(dragon,0x73bce7,base,[.135,.254,w],t,false,24)
    const rim=at.clone().addScaledVector(inward,.049)
    egg(dragon,0xe2fbff,rim,[.124,.25,w*.99],t,false,24)
  }
  // A few broad scales leave the belly silhouette soft.
  for(const s of [-1,1]){
    for(const [x,y,z,r] of [[-.52,.13,.83,.16],[-.18,.27,.81,.11],[-.22,.01,.85,.09]]){
      egg(dragon,ice,[x,y,s*z],[r,r*.76,.05],.2)
    }
  }
  for(const [x,y,r] of [[-1.31,1,.32],[-.74,.93,.29],[-.17,.87,.25],[.35,.72,.22],[.81,.62,.18]]){
    egg(dragon,amber,[x,y,0],[r,r*1.42,r*.53],-.41,false,20)
  }
}

function crown(){
  const ears=[]
  for(const s of [-1,1]){
    const sweep=(rows,...args)=>loft(dragon,mirror(s,rows),...args)
    const oval=(c,x,y,z,a,b,d,angle=0,lit=false)=>{
      const m=egg(dragon,c,[x,y,z*s],[a,b,d],0,lit,28)
      m.rotation.y=s*angle
      return m
    }
    // Swept golden horns and petal-shaped ears frame the face.
    sweep([[-2.74,2.27,.69,.27],[-2.59,2.55,.799,.234],
      [-2.38,2.811,.889,.154],[-2.27,3.096,.87,.043]],amber,horn,20)
    oval(honey,-2.686,2.425,.758,.299,.123,.29).rotation.z=-.51
    const outer=sweep([[-2.57,1.77,1.08,.26,.19],[-2.31,1.94,1.374,.307,.18],
      [-1.99,2.18,1.574,.191,.131],[-1.79,2.38,1.632,.028]],blue,ice,18)
    const inner=oval(0xfaa5c7,-2.398,1.989,1.465,.067,.158,.33,.85)
    inner.rotation.x=-s*.57
    const ear=new Group()
    ear.position.set(-2.57,1.77,1.08*s)
    for(const part of [outer,inner]){
      part.position.sub(ear.position)
      ear.add(part)
    }
    dragon.add(ear)
    ears.push(ear)
  }

  loft(dragon,[[-3.09,2.541,0,.16,.207],[-2.891,2.721,0,.165,.18],
    [-2.64,2.834,0,.124,.13],[-2.488,2.992,0,.019]],sky,amber,18)
  return ears
}

function paw(s,hind){
  const leg=new Group()
  dragon.add(leg)
  const x=hind?.92:-.93
  egg(leg,hide,[x,-.38,s*.71],[.43,.59,.38],.4,false,24)
  egg(leg,sky,[x+.221,-.839,s*.745],[.358,.394,.326],.48,false,24)
  for(let i=-1;i<=1;i++){
    const z=s*(.75+.19*i)
    egg(leg,ice,[x+.127,-1.087+.055*i*i,z],[.182,.176,.139],0,false,16)
    egg(leg,horn,[x+.063,-1.192+.055*i*i,z],[.105,.116,.087],-.39,false,16)
  }
  leg.userData.sole=V(x+.063,-1.308,s*.75)
  return leg
}

// Surface the wings as tensioned sails between curved finger bones. Each web
// sinks into a scallop at its trailing edge, with ridges and hand-dyed borders.
function sail(parent,s) {
  const wrist=V(-1.07,2.08,2.68)
  const fingers=[
    [[-.74,2.88,4.084],[-.216,3.202,5.591],[.563,3.16,6.69]],
    [[-.02,2.357,3.917],[1.147,1.982,4.866],[2.299,1.56,5.63]],
    [[.248,1.619,3.281],[1.883,1.084,3.53],[3.287,.634,3.936]],
    [[.381,1.225,2.765],[2.101,.409,2.274],[3.138,-.168,2.111]],
    [[.319,.821,2.114],[1.201,.043,1.258],[1.716,-.393,.811]],
    [[-.334,.875,1.447],[-.146,.329,.867],[-.749,.003,.141]]
  ]
  const ribs=fingers.map(points=>new CatmullRomCurve3([wrist,...points.map(p=>V(...p))]))
  const cells=14,rows=22
  for(let j=0;j<ribs.length-1;j++){
    const pos=[],tint=[],index=[]
    for(let k=0;k<=rows;k++){
      const t=.015+.985*k/rows
      const a=ribs[j].getPoint(t),b=ribs[j+1].getPoint(t)
      for(let i=0;i<=cells;i++){
        const u=i/cells,arch=sin(PI*u)
        const m=a.clone().lerp(b,u)
        m.lerp(wrist,arch*t**2*(j===4?.043:.205))
        m.y+=.217*arch*sin(t*PI)
        m.z+=.073*arch*sin(3.2*t+j*2)
        const veins=sin(12*u+.681*sin(t*4+j))**12
        const base=color(0x6868c8).lerp(color(0x81d9ff),.17+.76*arch)
        base.lerp(color(0xf9c6ff),.44*arch*sin(t*PI))
        base.multiplyScalar(.946+.053*cos(43*u+t*3)-.132*veins)
        if(k>=rows-4)base.lerp(color(0x4546a4),.71*(k-rows+5)/5)
        if(k===rows-2)base.lerp(color(0xffdf98),.76*arch)
        if(k===rows)base.lerp(color(0x343c88),.9)
        pos.push(m.x,m.y,m.z*s);tint.push(...base)
        if(k&&i){
          const m=k*(cells+1)+i,n=m-cells-1
          index.push(m-1,n-1,m,n-1,n,m)
        }
      }
    }
    if(s===-1)index.reverse()
    finish(parent,pos,tint,index)
  }
  const sweep=(rows,...args)=>loft(parent,mirror(s,rows),...args)
  fingers.forEach((pts,j)=>{
    const r=j===0?.184:.098
    sweep([[...wrist,r],[...pts[0],r*.742],[...pts[1],r*.532],[...pts[2],.012]],j===0?hide:blue,indigo,9,18)
    if(j<4){
      const a=ribs[j].getPoint(.943)
      const tip=ribs[j].getPoint(1)
      const end=tip.clone().addScaledVector(tip.clone().sub(a),.74)
      end.y+=.074
      sweep([[...a,.054],[...tip,.033],[...end,.003]],0xffac63,horn,8,5)
    }
  })
  sweep([[-.757,.002,.042,.287],[-.133,.314,.877,.237],[-.29,.942,1.46,.228],
    [-.768,1.627,2.106,.169],[...wrist,.175]],hide,blue,16,18)
  sweep([[-.82,.021,.118,.126],[-.526,.537,1.041,.199],[-.653,1.217,1.904,.197],
    [...wrist,.217],[-.965,2.39,3.174,.168]],sky,hide,14,17)
  sweep([[-.989,1.97,2.624,.177],[-1.23,2.312,2.702,.133],
    [-1.529,2.544,2.677,.078],[-1.694,2.591,2.55,.004]],0xffc87e,horn)
  for(let j=0;j<4;j++){
    const t=.156+j*.135,p=ribs[0].getPoint(t)
    sweep([[...p,.111-t*.101],[p.x-.186,p.y+.223,p.z+.041,.066-t*.079],
      [p.x-.124,p.y+.426-t*.25,p.z+.142,.004]],blue,amber,8,7)
  }
}

function caudalFin(){
  for(let j=0;j<tail.length;j++){
    const g=tail[j],r=.537-j*.053
    // Compress each section once, without compounding scale down the chain.
    if(j)g.position.x=.41
    loft(g,[[-.121,0,0,r*.94],[.069,0,0,r*1.033],[.278,0,0,r*.981],[.706,0,0,r-.055]],hide,blue,16,8)
    loft(g,[[.072,-r*.727,0,r*.273,r*.56],[.322,-r*.774,0,r*.216,r*.491],
      [.698,-r*.682,0,r*.133,r*.413]],0xdafaff,0x78bef1,10,7)
    loft(g,[[.05,r*.758,0,.14-j*.011,.081],[.16,r+.136,0,.1-j*.009,.057],
      [.45,r+.421-j*.026,0,.007]],indigo,ice,9,8)
    for(let s of [-1,1]){
      for(let q of [0,.289]){
        loft(g,mirror(s,[[q,.029,r*.81,.117-j*.008],[q+.112,.011,r*.932,.097-j*.006],
          [q+.311,.083,r*.862,.011]]),hide,ice,7,5)
      }
    }
  }
  const tip=tail.at(-1)
  for(let s of [-1,1]){
    loft(tip,[[.194,.004,0,.113,.119],[.573,s*.109,0,.194,.113],
      [.861,s*.148,0,.111,.061],[1.394,s*.471,0,.003]],sky,amber)
  }
  loft(tip,[[.211,0,0,.121],[.737,0,0,.243,.137],[1.133,0,0,.157,.085],
    [1.865,.157,0,.004]],blue,ice)
}

export function sculptDragon(){
  // Keep every pivot and parent link used by the baked animation graph.
  for(const joint of [dragon,...wings,...tail]){
    for(const child of [...joint.children]){
      if(!wings.includes(child)&&!tail.includes(child))joint.remove(child)
    }
  }
  neckAndChest()
  const ears=crown(),paws=[]
  for(const side of [-1,1]){
    paws.push(paw(side,false),paw(side,true))
    const wing=wings[side===1?1:0]
    wing.scale.set(.83,.84,.79)
    sail(wing,side)
  }
  caudalFin()
  for(const bone of tail){
    for(const part of bone.children){
      if(!part.isMesh)continue
      part.geometry.scale(.7,1,1)
    }
  }
  return {ears,paws}
}
