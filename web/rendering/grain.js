// Shared procedural surface synthesis and local UV projection.
const H=512,tau=2*Math.PI
const {sin,cos,pow,exp,abs,floor,min,max}=Math
function hash(x,y){
 let v=Math.imul(x+521,1597334677)^Math.imul(y+947,3812015801)
 v=Math.imul(v^(v>>>15),2246822519)
 return ((v^(v>>>13))>>>0)/4294967296
}
function noise(x,y){
 const a=floor(x),b=floor(y),u=x-a,v=y-b
 const p=u*u*(3-2*u),q=v*v*(3-2*v)
 return (1-q)*((1-p)*hash(a,b)+p*hash(a+1,b))+q*((1-p)*hash(a,b+1)+p*hash(a+1,b+1))
}
function grain(x,y){
 // Bend growth rings around three small knots.
 let bend=.039*noise(x*3,y*5)+.007*sin(x*11+y*7),burl=0
 for(const [a,b] of [[.19,.32],[.67,.78],[.84,.16]]){
  const u=(x-a)*7,v=(y-b)*16,d=u*u+v*v
  bend+=.081*v*exp(-d)
  burl+=exp(-d*5)*(.36+.23*sin(57*d))
 }
 const w=y+bend
 const rings=pow(.5+.5*cos(tau*(35*w+2*noise(x*2,w*8))),7)
 const lines=noise(x*11,w*212),fine=hash(x*H,y*H)
 const pigment=1-.117*rings-.156*lines-.052*fine-burl
 return [pigment,pigment*.965,pigment*.912,.45+.29*rings+.125*lines,1.1*pigment]
}
function lime(x,y){
 let mottling=0
 for(let s=4;s<=256;s*=2)mottling+=noise(x*s,y*s)*.27/pow(s,.41)
 const pits=pow(hash(x*H,y*H),17)
 const shade=.833+.32*mottling-.051*pits+.048*noise(19*x,29*y+5*x)
 return [shade,shade*.991,shade*.95,.89-.14*mottling,mottling*2-pits*.16]
}
function fabric(x,y){
 const warp=cos(tau*(x*67+.15*noise(y*4,x*6)))
 const weft=cos(tau*(y*67+.16*noise(y*6,x*4)))
 const stitch=(warp+weft)*.5+warp*weft*.23
 const pigment=.878+.101*stitch+.038*hash(x*H,y*H)
 return [pigment,pigment,pigment,.88+.052*stitch,stitch*.39]
}
function glaze(x,y){
 const grain=noise(x*84,y*87)
 return [.955+.042*grain,.95+.046*grain,.932+.06*grain,.32+grain*.12,.117*grain]
}
const clamp=n=>Math.round(max(0,min(1,n))*255)
export function surfacePixels(N=1024){
 const H=N/2,albedo=new Uint8Array(N*N*4),normal=new Uint8Array(N*N*4),height=new Float32Array(N*N)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=x+y*N,k=i*4
  const fn=y<H?(x<H?grain:lime):(x<H?fabric:glaze)
  const [r,g,b,rough,z]=fn((x%H)/H,(y%H)/H)
  albedo[k]=clamp(r);albedo[k+1]=clamp(g);albedo[k+2]=clamp(b);albedo[k+3]=clamp(rough)
  height[i]=z
 }
 for(let i=0;i<N*N;i++){
  const k=i*4,x=i%N,y=floor(i/N)
  const u=x%H===0||x%H===H-1?0:height[i-1]-height[i+1]
  const v=y%H===0||y%H===H-1?0:height[i-N]-height[i+N]
  const len=Math.hypot(u,v,1.1)
  normal[k+2]=clamp(.5+.55/len);normal[k+1]=clamp(.5+.5*v/len)
  normal[k]=clamp(.5+.5*u/len);normal[k+3]=255
 }
 return {albedo,normal}
}
// Encode a cut of the wood, plaster, woven or glazed surface per object.
// The longest local axis follows the grain even on rotated posts and boards.
export function surfaceCoordinates(m,seed,door){
 const geo=m.geometry,attr=geo.attributes.position
 if(!geo.boundingBox)geo.computeBoundingBox()
 const lo=geo.boundingBox.min,hi=geo.boundingBox.max
 const size=hi.clone().sub(lo).multiply(m.scale).toArray().map(abs)
 const axes=[0,1,2].sort((a,b)=>size[b]-size[a])
 const [u,v,w]=axes
 const color=m.material.color.getHex()
 const metal=[0xf8b752,0x2b343d,0xd58643].includes(color)
 const stony=m.userData.plaster||[0xffdb9f,0xffefd2,0xf2dec1,0x7e6458,0xb58c65,0x957057,0x89715e,0xad5944,0xb66a47].includes(color)
 const furniture=m.geometry.type.includes('Box')
 const cloth=m.userData.fabric
 const tile=metal?3:cloth?2:stony?1:furniture||door?0:3
 const width=max(.11,min(.935,size[u]/(tile===0?4.2:2.6)))
 const span=max(.081,min(.932,size[v]/(tile===0?1.27:2.6)))
 const left=.032+hash(seed,1)*(.936-width),top=.032+hash(seed,5)*(.936-span)
 const coords=new Uint16Array(attr.count*2)
 const delta=hi.clone().sub(lo).toArray(),base=lo.toArray()
 const unit=(i,d)=>(attr.array[i*3+d]-base[d])/(delta[d]||1)
 for(let i=0;i<attr.count;i++){
  const a=unit(i,u),b=unit(i,v),c=unit(i,w)-.5
  const x=left+width*(.05+.9*a+.07*c)
  const y=top+span*(.05+.9*b-.07*c)
  coords[2*i]=Math.round(32767*((tile%2)+x))
  coords[2*i+1]=Math.round(32767*(floor(tile/2)+y))
 }
 return {coords,metal}
}
