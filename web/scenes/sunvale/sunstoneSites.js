import {Vector3} from 'three'
import {obeliskCourt} from './sunObelisk.js'
import {box,cyl,group,limb,orb,pi,sin} from '../../../world.js'
import {chests,crates,awning} from '../../gameplay/sunstones.js'
import {height} from '../../gameplay/sites.js'
import {batch} from '../../rendering/batch.js'
import {bevel} from './homes.js'
import {brace,flower} from './cottageExterior.js'

const oak=0x99532c,beam=0x59302b,brass=0xf8b752
const teal=0x217279,rose=0xb33963,cream=0xffe9af

function grove(root){
 const c=chests[0]
 // Loose wildflowers grow out of the hillside around the two rear corners.
 for(const [dx,dz] of [[-.94,.1],[-.82,-.27],[-.74,-.5],[-.4,-.65],[.46,-.7],[.79,-.47],[.88,-.19]]){
  const x=c.x+dx,z=c.z+dz,y=height(x,z)
  limb(root,0x507d46,[x,y-.05,z],[x,y+.19,z],.016)
  flower(root,x,y+.19,z,.088,dz<-.4?cream:0xe97d66)
 }
}

// The origin is the walking surface. Recessed boards sit behind a heavy
// timber frame, with crossed battens on the lid and each long face.
function shippingCrate(root,{w,d,h},i,finish){
 const model=group(root),g=group(model,0,-h/2,0)
 model.name='Delivery crate '+(i+1)
 const iron=0x4e4041,stud=0xbd9156
 const pine=[0xd59553,0xe2a663,0xd99a58][i]
 const boards=[0xac6838,0xb97640,0x9f5b31,0xc48148,0xb36c37,0xa56132]
 box(g,0x603420,0,0,0,w-.21,h-.18,d-.21)
 for(let j=0;j<4;j++){
  const side=group(g)
  side.rotation.y=j*pi/2
  const width=j%2?d:w,z=(j%2?w:d)/2
  const n=Math.ceil(h/.32),thick=(h-.24)/n
  for(let k=0;k<n;k++){
   const y=(k-(n-1)/2)*thick
   bevel(side,boards[(k+j)%boards.length],0,y,z-.105,width-.18,thick-.014,.067,.012)
   const u=.26*sin(31*k+9*j)
   box(side,0x90562e,u,y+.044,z-.071,.33,.009,.003)
   if(k%2===1)orb(side,0x79442b,-u,y-.039,z-.071,.054,.018,.004)
  }
  for(const a of [-1,1]){
   bevel(side,pine,0,a*(h/2-.079),z-.086,width-.022,.158,.148,.016)
   bevel(side,pine,a*(width/2-.09),0,z-.072,.158,h-.3,.132,.014)
   // Offset the crossing planks by one board thickness.
   const u=width/2-.15,v=h/2-.15,face=z-.031+.028*a
   brace(side,pine,[-u,-v*a,face],[u,v*a,face],.126,.051)
   for(const b of [-1,1]){
    const x=a*(width/2-.094),y=b*(h/2-.093)
    bevel(side,iron,x,y,z,.176,.175,.035,.012)
    cyl(side,stud,x,y,z+.024,.036,.041,.028,8).rotation.x=pi/2
   }
  }
 }
 // Inset slats and a flush X make the top readable from the game camera.
 for(let j=-2;j<=2;j++)bevel(g,boards[j+2],j*(w-.26)/5,h/2-.089,0,(w-.26)/5-.014,.077,d-.26,.01)
 for(const a of [-1,1]){
  const x=w/2-.113,z=d/2-.113,y=h/2-.016+.022*a
  brace(g,pine,[-x,y,-z*a],[x,y,z*a],.042,.145)
 }
 return batch(model,finish)
}

function canopy(root){
 const {x,y,z,w,d}=awning,g=group(root,x,y,z)
 const drop=y-height(x,z)+.42
 bevel(g,beam,0,-drop/2-.03,0,w-.28,drop,d-.19)
 for(let k=-3;k<=3;k++){
  const u=k*w/7,c=k%2?cream:rose
  box(g,c,u,-.072,0,w/7,.142,d)
  bevel(g,c,u,-.19,d/2-.057,w/7,.36,.123,.048)
  orb(g,c,u,-.355,d/2-.057,w/14,.108,.061)
  if(k%2)bevel(g,teal,u,-1.48,d/2-.095,.34,1.97,.117)
 }
 for(const s of [-1,1]){
  bevel(g,oak,(w/2-.125)*s,-drop/2,d/2-.143,.153,drop,.19)
  bevel(g,brass,(w/2-.125)*s,-.548,d/2-.143,.188,.116,.21)
 }
}

export function createSunstoneSites(scene,finish){
 const root=group(scene),stall=group(root)
 grove(stall)
 const up=new Vector3(0,1,0),normal=new Vector3()
 const models=crates.map((box,i)=>shippingCrate(root,box,i,finish))
 canopy(stall)
 batch(stall,finish)
 const slideObelisk=obeliskCourt(root,finish)
 return (g,cam,slide,upstairs)=>{
  const {crates:boxes,crateGrip:grip}=g
  models.forEach((model,i)=>{
   const box=boxes[i]
   const lift=grip?.box===box?grip.lift:0
   normal.set(-box.slopeX,1,-box.slopeZ).normalize()
   model.quaternion.setFromUnitVectors(up,normal)
   model.rotateY(box.yaw)
   model.position.set(box.x,box.y+lift-box.h/2,box.z).addScaledVector(normal,box.h/2)
  })
  root.visible=!upstairs
  slideObelisk(slide,g.pos,cam)
 }
}
