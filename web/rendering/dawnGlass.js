import {DataTexture,LinearFilter,LinearMipmapLinearFilter,SRGBColorSpace} from 'three'

const {PI,abs,atan2,cos,floor,hypot,sin}=Math
const lead=0x231b38,ivory=0xffed95,gold=0xffac26,rose=0xf43b75
const violet=0x9355e5,blue=0x3155e1,aqua=0x17d5e9

// One arched light, in metres above the sill. The raised brass rim in the
// stonework sits over the join between the rosette and the lower panes.
function pane(x,y){
 const u=abs(x),v=y-3.55,r=hypot(x,v)
 const edge=Math.min(y,1.1-hypot(u,Math.max(0,v)))
 if(edge<0)return 0
 if(edge<.035||abs(edge-.16)<.022)return lead
 if(edge<.16){
  const trim=(v>0?3.55+atan2(v,u):y)*3.8
  if(trim%1<.11)return lead
  return floor(trim)%2?gold:ivory
 }
 if(r<.97){
  // Fold into eight sectors and cut an oval petal with a smaller inset.
  if(r<.14)return aqua
  if(r<.185||r>.908)return lead
  const angle=atan2(x,v),sector=Math.round(angle*4/PI)
  const a=angle-sector*PI/4
  const petal=hypot((r*cos(a)-.515)/.336,r*sin(a)/.16)
  if(abs(petal-1)<.12||abs(petal-.52)<.1)return lead
  if(petal<.52)return ivory
  if(petal<1)return sector%2?rose:gold
  if(abs(a)>.355)return lead
  return r<.58?violet:sector%2?blue:aqua
 }
 // Fold the lower panes around a tapering column of sunlight.
 const ray=u+.115*y,band=y+.59*u
 const seam=abs(band-.84*Math.round(band/.84))
 if(seam<.033||abs(ray-.405)<.032||abs(ray-.778)<.032)return lead
 const i=floor(band/.84)
 if(ray<.405)return i%2?ivory:gold
 if(ray<.778)return i%2?rose:violet
 return i%2?aqua:blue
}

// The exterior, gallery and light shafts all sample one pane. Mip levels
// soften the projections while the windows keep their fine lead lines.
let texture
export function dawnGlass(){
 if(texture)return texture
 const w=256,h=w*2,rgba=new Uint8Array(w*h*4)
 // The pattern is symmetric about the centre mullion.
 for(let j=0;j<h;j++)for(let i=0;i<w/2;i++){
  const x=(.5-(i+.5)/w)*2.4,y=(j+.5)/h*4.8
  const color=pane(x,y)
  if(!color)continue
  const ripple=sin(23*x+15*y+sin(12*y))+cos(45*y-13*x+sin(19*x))
  const value=.94+.028*ripple,offset=(j*w+i)*4
  const mirror=(j*w+w-1-i)*4
  rgba[offset]=rgba[mirror]=(color>>16)*value
  rgba[offset+1]=rgba[mirror+1]=(color>>8&255)*value
  rgba[offset+2]=rgba[mirror+2]=(color&255)*value
  rgba[offset+3]=rgba[mirror+3]=255
 }
 texture=new DataTexture(rgba,w,h)
 texture.colorSpace=SRGBColorSpace
 texture.magFilter=LinearFilter
 texture.minFilter=LinearMipmapLinearFilter
 texture.generateMipmaps=texture.needsUpdate=true
 return texture
}
