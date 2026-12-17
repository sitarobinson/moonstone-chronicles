import * as T from 'three'

// A shared strip of combed fibres. The texture repeats across a lock, while
// the bend and varying contrast break up long streaks from root to tip.
function fibres(){
 const width=256,height=64,rgba=new Uint8Array(width*height*4)
 const {sin,cos,PI}=Math
 for(let y=0;y<height;y++){
  const t=y/(height-1)
  for(let x=0;x<width;x++){
   const a=2*PI*x/width
   const u=a+.07*sin(5*t+2*a)+.038*cos(8*t-3*a)
   const tufts=cos(11*u+.6*sin(4*t+5*a))
   const fine=sin(31*u+1.6*tufts)+.74*cos(63*u-6*t)
   const shade=Math.min(255,203+21*tufts+15*fine+11*sin(5*u-4*t))
   const i=4*(y*width+x)
   rgba[i]=rgba[i+1]=rgba[i+2]=shade
   rgba[i+3]=255
  }
 }
 const map=new T.DataTexture(rgba,width,height)
 map.wrapS=T.RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

export const hairFinish=new T.MeshPhysicalMaterial({
 vertexColors:true,side:T.DoubleSide,map:fibres(),color:new T.Color(1.25,1.25,1.25),
 roughness:.74,specularIntensity:.32,sheen:.1,sheenColor:0xffe5f3,sheenRoughness:.85
})
