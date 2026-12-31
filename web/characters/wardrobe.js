import {Color,MeshPhysicalMaterial,MeshStandardMaterial,SphereGeometry} from 'three'
import {group,mesh,orb,cyl,pi,sin,cos} from '../../world.js'
import {pigment} from './character.js'
import {furFinish} from './coat.js'
import {batch} from '../rendering/batch.js'

const pearl=0xfff1da,gold=0xffc04b
export const outfits=[
 {name:'Sunvale',color:0x653899},
 {name:'Rosebud',color:0xc82f65,trim:0xff95ac},
 {name:'Seafoam',color:0x08797b,trim:0x6debd4},
 {name:'Starlight',color:0x234597,trim:0x81baff}
]
const satin=new MeshStandardMaterial({vertexColors:true,roughness:.42})
// Only the traveler's leatherwork and cuff trim use this finish. Neutral
// vertex shades keep the seams and folds when a different dye is chosen.
export const gearFinish=new MeshPhysicalMaterial({vertexColors:true,roughness:.44,clearcoat:.18})
const round=new SphereGeometry(1,18,12)
function silk(g,c,x,y,z,w,h,d){
 const m=mesh(g,round,c,x,y,z)
 m.scale.set(w,h,d)
 return m
}
export function bow(g,x,y,z,c,size=1){
 const knot=group(g,x,y,z)
 knot.scale.setScalar(size)
 for(const s of [-1,1]){
  silk(knot,c,s*.107,.016,0,.117,.085,.058).rotation.z=s*.34
  silk(knot,c,s*.066,-.089,.027,.047,.121,.022).rotation.z=s*.46
 }
 silk(knot,gold,0,0,-.028,.059,.063,.052)
 silk(knot,pearl,0,.01,-.076,.032,.036,.021)
}

// The tailor and the dress form share a scalloped double skirt.
export function partyDress(g,c,trim){
 cyl(g,c,0,1.13,0,.323,.276,.502,36)
 for(const s of [-1,1]){
  silk(g,trim,s*.351,1.32,0,.176,.198,.192)
  silk(g,pearl,s*.126,1.392,-.261,.131,.089,.055).rotation.z=s*.34
 }
 cyl(g,c,0,.78,0,.354,.599,.43,48)
 cyl(g,pearl,0,.539,0,.609,.593,.064,48)
 for(let j=0;j<20;j++){
  const a=j*pi/10,petal=group(g)
  petal.rotation.y=a
  silk(petal,j%2?trim:c,0,.778,-.484,.105,.246,.055).rotation.x=.56
  silk(petal,pearl,0,.526,-.595,.099,.067,.04)
  silk(petal,gold,0,.63,-.605,.026,.036,.026)
 }
 cyl(g,gold,0,1.003,0,.376,.394,.073,40)
 bow(g,0,1.014,-.398,trim)
 bow(g,0,1.02,.415,trim,1.43)
}
export function mannequin(g){
 const stand=group(g,2.17,0,1.535)
 stand.name='Dress form'
 stand.rotation.y=1.28
 cyl(stand,0x663223,0,.07,0,.344,.406,.14,32)
 cyl(stand,gold,0,.155,0,.291,.334,.04,32)
 cyl(stand,0x8b4b2c,0,.69,0,.054,.079,1.1)
 const form=group(stand,0,.397,0)
 form.scale.setScalar(1.17)
 silk(form,pearl,0,1.325,0,.326,.209,.232)
 cyl(form,pearl,0,1.53,0,.127,.15,.22,28)
 cyl(form,gold,0,1.653,0,.142,.142,.05,28)
 orb(form,gold,0,1.739,0,.079)
 partyDress(form,outfits[2].color,outfits[2].trim)
}

// Keep gold braid, skin and white lace intact. Dye from the original linear
// vertex colours each time so switching back restores the exact fabric.
function fabric(joint,field){
 const swatches=[]
 for(const m of joint.children){
  if(!m.isMesh||m.material===furFinish)continue
  const {color}=m.geometry.attributes
  if(!color)continue
  const indices=[]
  for(let i=0;i<color.count;i++){
   const r=color.getX(i),g=color.getY(i),b=color.getZ(i)
   // Head and hair are separate joints. A height cutoff splits the bow loops.
   if(b>g*1.32&&r<2.2*b)indices.push(i)
  }
  if(indices.length)swatches.push({color,indices,original:color.array.slice()})
 }
 const dye=new Color(),trim=new Color()
 return (id,design)=>{
  const custom=design[field]!==0
  const tint=id?outfits[id].color:pigment(design,field)
  if(id)trim.setHex(outfits[id].trim)
  else trim.setHex(tint).lerp(new Color(0xfff2df),.42)
  for(const {color,indices,original} of swatches){
   for(const i of indices){
    const offset=i*3
    dye.fromArray(original,offset)
    if(id||custom){
     const light=Math.max(dye.r,dye.b)
     dye.setHex(tint).multiplyScalar(.22+light*2.65)
     dye.lerp(trim,Math.max(0,light-.25))
    }
    color.setXYZ(i,dye.r,dye.g,dye.b)
   }
   color.needsUpdate=true
  }
 }
}
function emblem(g,id,c){
 for(let j=0;j<(id===1?5:id===2?3:4);j++){
  const a=j*2*pi/(id===1?5:id===2?3:4)
  silk(g,c,.052*sin(a),.052*cos(a),0,id===3?.018:.039,id===3?.074:.058,.022).rotation.z=-a
 }
 silk(g,gold,0,0,-.023,.042,.042,.027)
}
export function wardrobe(body,arms,companionBody,collar,design){
 const clothes=[body,...arms].map(joint=>fabric(joint,'color')),band=fabric(collar,'collar')
 const sets=outfits.slice(1).map(({color,trim},i)=>{
  const sash=group(body),cape=group(companionBody)
  sash.name='Dress trim '+(i+1)
  cape.name='Toto cape '+(i+1)
  for(const s of [-1,1]){
   const pin=group(sash,s*.367,.816,-.343)
   pin.rotation.y=-s*.69
   emblem(pin,i+1,trim)
   for(let j=0;j<7;j++){
    const a=.71+j*.32
    silk(sash,pearl,s*.565*sin(a),.812-.081*sin(j*pi/6),-.466*cos(a),.022,.022,.022)
   }
  }
  bow(sash,0,1.12,-.327,trim,.78)
  // Open underside leaves the walking and sniffing poses clear.
  const mantle=new SphereGeometry(1,32,16,0,2*pi,0,1.64)
  mesh(cape,mantle,color,0,.386,.138).scale.set(.308,.336,.389)
  for(const s of [-1,1]){
   const pin=group(cape,s*.296,.451,.139)
   pin.rotation.y=-s*pi/2
   emblem(pin,i+1,trim)
  }
  bow(cape,0,.29,-.505,trim,.74)
  for(let j=0;j<32;j++){
   const a=j*pi/16
   silk(cape,trim,.303*sin(a),.373,.138+.385*cos(a),.033,.032,.033)
  }
  batch(sash,()=>satin)
  batch(cape,()=>satin)
  return {sash,cape}
 })
 let dress=-1,dog=-1
 for(const {sash,cape} of sets)sash.visible=cape.visible=false
 change.dye=next=>{
  if(design.color!==next.color||design.gear!==next.gear)dress=-1
  if(design.collar!==next.collar)dog=-1
  design=next
 }
 return change
 function change({outfit=0,totoOutfit=0,match=true}){
  const companion=match?outfit:totoOutfit
  if(dress===outfit&&dog===companion)return
  if(dress!==outfit){
   for(const dye of clothes)dye(outfit,design)
   const main=outfit?outfits[outfit].color:pigment(design,'color')
   gearFinish.color.setHex(design.gear?pigment(design,'gear'):main)
  }
  if(dog!==companion)band(companion,design)
  dress=outfit
  dog=companion
  sets.forEach(({sash,cape},i)=>{
   sash.visible=!design.gender&&!design.cut&&dress===i+1
   cape.visible=dog===i+1
  })
 }
}
