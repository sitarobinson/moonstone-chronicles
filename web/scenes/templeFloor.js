import {BufferGeometry,Color,Float32BufferAttribute,RingGeometry} from 'three'
import {box,group,mesh} from '../../world.js'
import {paint} from './materials.js'

const {PI,sin,cos}=Math
const brass=0xdca45c,bronze=0x996346,slate=0x473447

// Clip a slab halfway to its neighbours. Each stone shares its boundary
// with the next one until we cut back the chipped corners and bevel.
function flagstone(x,z,seeds){
 let corners=[[-10,-10],[-10,10],[10,10],[10,-10]]
 for(const [a,b] of seeds){
  const u=a-x,v=b-z,d=u*u+v*v
  if(!d||d>25)continue
  const side=([h,k])=>(h-x)*u+(k-z)*v-d/2
  const cut=[]
  let prev=corners.at(-1),from=side(prev)
  for(const pt of corners){
   const to=side(pt)
   if((to<0)!==(from<0)){
    const r=from/(from-to)
    cut.push([prev[0]+r*(pt[0]-prev[0]),prev[1]+r*(pt[1]-prev[1])])
   }
   if(to<0)cut.push(pt)
   prev=pt
   from=to
  }
  corners=cut
 }
 return corners
}
export function flagstones(p,area,room,finish){
 // Use a local seed so visiting a room in a different order cannot change it.
 let seed=317+room+area*101
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 const seeds=[]
 for(let j=0;j<14;j++)for(let k=0;k<12;k++){
  seeds.push([(k-5.5+(random()-.5)*.79)*20/12,(j-6.5+(random()-.5)*.79)*20/14])
 }
 const positions=[],colors=[]
 function triangle(a,b,c,color,value){
  positions.push(...a,...b,...c)
  const {r,g,b:blue}=color
  for(let k=0;k<3;k++)colors.push(r*value,g*value,blue*value)
 }
 const base=new Color(area?finish.floor:0xb19281)
 const rimStone=area?base.clone().multiplyScalar(.75):new Color(0xa18174)
 const vein=new Color(area?finish.stone:0x9b8291)
 const joint=area?finish.rock:0x654c4b
 box(p,joint,0,-.16,0,20,.274,20)
 for(const [x,z] of seeds){
  const edge=Math.max(Math.abs(x),Math.abs(z))>6.8
  const color=(edge?rimStone:base).clone().lerp(vein,(area?.075:.31)*random())
  color.multiplyScalar(1+(random()-.5)*(edge?.37:.14))
  const corners=flagstone(x,z,seeds),rim=[]
  for(const [j,a] of corners.entries()){
   const chip=random()**5*(edge?.24:.092)
   for(const b of [corners.at(j-1),corners[(j+1)%corners.length]]){
    const r=Math.min(.36,(.012+chip*random())/Math.hypot(b[0]-a[0],b[1]-a[1]))
    const u=a[0]+r*(b[0]-a[0])-x,v=a[1]+r*(b[1]-a[1])-z
    const inset=edge?.925-random()*.036:.954-random()*.012
    rim.push([[x+u*inset,0,z+v*inset],[x+u*.987,-.026,z+v*.987]])
   }
  }
  for(const [j,[a,b]] of rim.entries()){
   const [c,d]=rim[(j+1)%rim.length]
   triangle([x,0,z],a,c,color,1)
   const tint=.77+random()*.26
   triangle(a,b,c,color,tint)
   triangle(c,b,d,color,tint)
  }
  if(edge&&random()<.31){
   let [a,,b]=rim[0][0]
   for(let k=0;k<4;k++){
    const u=a+(x-a)*.43+(random()-.5)*.22,v=b+(z-b)*.43+(random()-.5)*.22
    box(p,joint,(u+a)/2,.001,(v+b)/2,.022-k*.004,.002,Math.hypot(a-u,b-v)+.01).rotation.y=Math.atan2(a-u,b-v)
    a=u;b=v
   }
  }
 }
 const geo=new BufferGeometry()
 geo.setAttribute('position',new Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 mesh(p,geo,paint).name='Temple flagstones'
}
function band(p,r,w,c,y=.006){
 mesh(p,new RingGeometry(r-w,r,96),c,0,y,0).rotation.x=-PI/2
}
function border(p){
 for(let j=0;j<4;j++){
  const side=group(p)
  side.rotation.y=j*PI/2
  box(side,slate,0,.002,-8.33,16.2,.007,.56)
  for(const z of [-8.62,-8.05])box(side,brass,0,.005,z,17.29,.009,.045)
  for(let k=-12;k<=12;k++){
   const x=k*.642
   box(side,bronze,x,.008,-8.33,.59,.006,.426)
   for(const s of [-1,1]){
    box(side,brass,x+s*.132,.012,-8.33,.38,.006,.053).rotation.y=s*.8
   }
  }
 }
}
function rays(p,r,n,c){
 for(let k=0;k<n;k++){
  const a=k*PI*2/n,length=k%3?.15:.46
  box(p,c,r*sin(a),.009,r*cos(a),.046,.008,length).rotation.y=a
 }
}
function rug(p,x,cloth){
 const mat=group(p,x,0,-8.31)
 box(mat,cloth,0,.018,0,2.19,.004,2.19)
 for(const s of [-1,1]){
  box(mat,brass,s*.95,.022,0,.052,.003,2.17)
  box(mat,brass,0,.022,s*.904,1.88,.003,.052)
 }
 for(let j=-8;j<=8;j++)box(mat,j%2?brass:bronze,j*.12,.018,1.16,.066,.004,.16+.041*cos(j))
}
export function dawnInlay(p,room){
 border(p)
 for(const s of [-1,1])rug(p,4.78*s,room===0?0x882538:0x214459)
 if(room===0){
  // A narrow processional path leaves the three counting seals uncovered.
  for(const s of [-1,1]){
   for(const [x,w,c] of [[1.12,.134,slate],[1.13,.036,brass],[1.29,.037,bronze]]){
    box(p,c,x*s,c===brass?.012:.006,-.32,w,.007,16.64)
   }
   for(let j=-5;j<=4;j++)box(p,brass,1.12*s,.014,j*1.56,.125,.009,.125).rotation.y=PI/4
  }
 }else if(room===4){
  // Brass orbital tracks sit below the dials, well outside their controls.
  for(const r of [3.53,3.64,5.38,5.61]){
   const orbit=group(p)
   orbit.scale.set(1.25,1,.81)
   band(orbit,r,.046,r===5.38?brass:bronze)
   if(r===5.61)rays(orbit,r,72,bronze)
  }
 }else if(room===2){
  // The guardian's warning circle always has a quiet field underneath it.
  band(p,7.42,.092,bronze)
  band(p,7.53,.036,brass)
 }
}
