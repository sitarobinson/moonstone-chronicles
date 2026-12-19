import {CanvasTexture,MeshStandardMaterial,PlaneGeometry,SRGBColorSpace,TorusGeometry} from 'three'
import {group,mesh,box,orb,cyl} from '../../world.js'

// Two facing pages in the explorer's hand. Keep the ink on the paper as
// the covers pivot and the reader lowers the book.
function page(right){
 const canvas=document.createElement('canvas')
 canvas.width=384
 canvas.height=512
 const c=canvas.getContext('2d')
 c.fillStyle='#ffe7b1'
 c.fillRect(0,0,384,512)
 c.strokeStyle='#ad7052'
 c.lineWidth=3
 c.strokeRect(15,15,354,482)
 c.fillStyle='#623545'
 c.font='italic bold 43px Georgia,serif'
 c.textAlign='center'
 c.fillText(right?'Moonstone':'Field Notes',192,80)
 if(right){
  // The three stars echo the crescent itself. The notes are the clue.
  c.save()
  c.translate(183,211)
  c.rotate(-.3)
  c.fillStyle='#6bbabc'
  c.beginPath()
  c.moveTo(50,-97)
  c.bezierCurveTo(-119,-123,-119,123,50,97)
  c.bezierCurveTo(-47,63,-47,-63,50,-97)
  c.fill()
  c.stroke()
  c.fillStyle='#bf7843'
  for(const [x,y,size] of [[50,-5,38],[12,39,13],[96,-43,15]]){
   c.beginPath()
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,r=i%2?size*.35:size
    c.lineTo(x+.7*r*Math.sin(a),y+r*Math.cos(a))
   }
   c.closePath()
   c.fill()
  }
  c.restore()
  c.strokeStyle='#b68662'
  for(let j=0;j<5;j++){
   c.beginPath()
   c.moveTo(46,361+j*22)
   c.lineTo(338,361+j*22)
   c.stroke()
  }
  c.fillStyle='#463451'
  for(let j=0;j<3;j++){
   const x=98+85*j,y=438-j*22
   c.beginPath()
   c.ellipse(x,y,18,12,-.33,0,Math.PI*2)
   c.fill()
   c.fillRect(x+12,y-68,5,65)
  }
 }else{
  c.font='italic 29px Georgia,serif'
  for(const [j,line] of ['As long as the','Moonstone shines,','even the loneliest','road has a friend.'].entries())c.fillText(line,192,141+j*43)
  c.fillStyle='#91634e'
  c.beginPath()
  c.arc(191,378,71,.26,Math.PI-.26,true)
  c.quadraticCurveTo(191,371,260,396)
  c.fill()
  for(let i=0;i<6;i++)c.fillRect(151+i*14,391,7,47)
  c.fillStyle='#ffe7b1'
  for(let j=0;j<7;j++){
   c.beginPath()
   c.arc(192+44*Math.sin(j*4),355+20*Math.cos(j*4),6,0,Math.PI*2)
   c.fill()
  }
 }
 const map=new CanvasTexture(canvas)
 map.colorSpace=SRGBColorSpace
 map.anisotropy=4
 return new MeshStandardMaterial({map})
}

export function journal(parent){
 const book=group(parent),gold=0xf6bb55,leather=0x154655
 const spine=cyl(book,leather,0,0,0,.061,.061,.72,24)
 for(const y of [-.31,-.22,.22,.31])cyl(spine,gold,0,y,0,.064,.064,.025,24)
 const grips=[]
 const covers=[-1,1].map(s=>{
  const hinge=group(book)
  // Each wrist follows its own hinged cover, fingers outside, thumb on the page.
  const grip=group(hinge,s*.563,-.123,.03)
  grip.rotation.y=s*Math.PI/2
  grips.push(grip)
  const half=group(hinge,s*.26,0,0)
  box(half,leather,0,0,0,.524,.726,.044)
  box(half,0xe3b372,0,0,.05,.49,.674,.065)
  mesh(half,new PlaneGeometry(.49,.674),page(s>0),0,0,.084)
  for(const sign of [-1,1]){
   box(half,gold,sign*.227,0,-.023,.009,.661,.008)
   box(half,gold,0,sign*.326,-.023,.46,.009,.008)
   for(const edge of [-1,1]){
    box(half,gold,edge*.216,sign*.317,-.028,.059,.059,.015).rotation.z=Math.PI/4
   }
  }
  for(const r of [.128,.163])mesh(half,new TorusGeometry(r,.009,8,48),gold,0,0,-.03)
  for(let j=0;j<8;j++){
   const ray=group(half)
   ray.rotation.z=j*Math.PI/4
   orb(ray,gold,0,.11,-.039,.029,j%2?.043:.101,.013,true)
  }
  orb(half,gold,0,0,-.05,.079,.079,.02)
  orb(half,0x13e6ed,0,0,-.068,.057,.057,.033,true)
  return hinge
 })
 // Lay the silk on the inside margin. Its free end drapes below the
 // binding, curving around the lower edge and away from the dress.
 const silk=0xd51539
 const strip=group(covers[1],.071,0,.097)
 box(strip,silk,0,0,0,.062,.743,.011)
 for(const s of [-1,1])box(strip,gold,s*.025,0,.006,.003,.743,.002)
 const tail=group(strip,0,-.368,0)
 const cloth=group(tail,0,-.203,0)
 box(cloth,silk,0,0,0,.086,.414,.014)
 for(const s of [-1,1]){
  box(cloth,gold,s*.036,0,0,.004,.41,.016)
  box(cloth,gold,0,-.169,s*.008,.025,.025,.004).rotation.z=Math.PI/4
 }
 box(cloth,gold,0,-.202,0,.088,.014,.018)
 return {book,grips,pose(t,lower){
  covers[0].rotation.y=.34+.52*lower
  covers[1].rotation.y=-.34-.52*lower
  tail.rotation.copy(book.rotation)
  tail.quaternion.multiply(covers[1].quaternion).invert()
  tail.rotateZ(.8+.064*Math.sin(3*t))
  tail.rotateX(-.66)
  tail.rotateY(.32)
 }}
}
