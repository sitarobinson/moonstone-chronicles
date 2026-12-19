import {
 BufferGeometry,CatmullRomCurve3,Color,DataTexture,DoubleSide,Float32BufferAttribute,LinearFilter,
 LinearMipmapLinearFilter,MathUtils,Mesh,MeshPhysicalMaterial,RepeatWrapping,Vector3
} from 'three'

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
 const map=new DataTexture(rgba,width,height)
 map.wrapS=RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=LinearMipmapLinearFilter
 map.magFilter=LinearFilter
 map.needsUpdate=true
 return map
}

export const hairFinish=new MeshPhysicalMaterial({
 vertexColors:true,side:DoubleSide,map:fibres(),color:new Color(1.25,1.25,1.25),
 roughness:.74,specularIntensity:.32,sheen:.1,sheenColor:0xffe5f3,sheenRoughness:.85
})

const {sin,cos,PI:pi}=Math
const V=Vector3
export function hairLocks(head,color,{mulberry=false,detail=40}={}){
 // Each lock is a flattened, tapered ribbon with a rounded underside. Carry
 // the grain around bends with the cross section so it follows the hair.
 return function lock(points,r,tint,{parent=head,steps=detail,flat=.62,crown=false,glint=.37,drape=false,highlight=false}={}){
  const path=new CatmullRomCurve3(points.map(p=>new V(...p)))
  const frames=path.computeFrenetFrames(steps,false)
  const dark=new Color(0x260720),mid=new Color(tint),light=new Color(0xc864ad)
  if(!mulberry){
   dark.copy(color).multiplyScalar(.16)
   mid.copy(color).multiplyScalar(.75+mid.r*2)
   light.copy(color).lerp(new Color(0xfff0dc),color.r<.04?.19:.36)
  }else mid.multiply(new Color(1.34,.51,.95))
  const sides=detail<30?18:r>.11?42:r>.06?32:r>.035?24:12
  const xyz=[],rgb=[],index=[],uv=[]
  // Keep the wide axis in the plane of the bangs, then twist at the tip.
  const roll=Math.atan2(-frames.binormals[0].z,-frames.normals[0].z)
  for(let i=0;i<=steps;i++){
   const t=i/steps,p=path.getPointAt(t),axis=frames.tangents[i]
   const depth=crown?p.clone().sub(new V(0,.07,.085)):frames.normals[i].clone()
   if(!crown){
    const phase=roll+.57*t
    depth.multiplyScalar(cos(phase)).addScaledVector(frames.binormals[i],sin(phase))
   }
   const wide=new V().crossVectors(axis,depth).normalize()
   depth.crossVectors(wide,axis)
   const scale=drape ? .013+sin(pi*t**.95)**.55*(1.04-.14*t) : crown ? .14+1.02*sin(pi*t)**.58
                     : (.025+.99*Math.min(1,t*9))*(.90+.10*sin(pi*t*1.47))*(1-.996*t**3)
   for(let k=0;k<sides;k++){
    const a=2*pi*k/sides,grain=6*a+t*2.75+.74*sin(4*t+2*a)
    const ridge=cos(grain)+.46*cos(1.5*grain+.8)
    const radius=r*scale*(1+.021*ridge)
    const v=p.clone().addScaledVector(wide,radius*cos(a)).addScaledVector(depth,radius*flat*sin(a))
    xyz.push(...v)
    const exposed=crown ? .5+.5*sin(a) : .32+.68*Math.abs(sin(a))
    // Carry the fibres around bends without a seam on the underside.
    uv.push(.5+.32*cos(a+.21*t+.05*sin(5*t+a)),t)
    const value=Math.min(1,.27+.48*exposed+v.y*.17+ridge*.137)
    const band=Math.exp(-((t-glint+.04*sin(2*a))**2)/.014)
    // Catch a narrow, tapering strip of light on the swept fringe.
    const streak=highlight?band*Math.max(0,cos(a*2+.86-.72*t))**14:0
    const glow=exposed*(.048+.034*cos(grain)+band*(drape?.084:.16))+.32*streak
    rgb.push(...dark.clone().lerp(mid,value).lerp(light,glow))
    if(i){
     const u=(i-1)*sides+k,w=(i-1)*sides+(k+1)%sides
     index.push(u,w,u+sides,w,w+sides,u+sides)
    }
   }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new Float32BufferAttribute(rgb,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  parent.add(new Mesh(geometry,hairFinish))
 }
}

// Sweep broad, overlapping sections from the part. The lower fringe
// splits just above the brows. Shorten it under a hat or over glasses.
export function sidePart(lock,{hat=false,glasses=false,shaggy=false}={}){
 const lift=glasses?.15:.09
 function strand(points,width,tint){
  if(hat)points=points.map(([x,y,z])=>{
   const h=Math.min(.335,y*.68+lift)
   // Pull the roots inside the band of the tilted cap.
   const tuck=glasses?MathUtils.smoothstep(h,.205,.335):0
   return [x*(1-.25*tuck),h-.06*x*tuck,z*(.927-.24*tuck)]
  })
  lock(points,width,tint,{flat:.56,glint:.54,highlight:true})
 }
 strand([[.053,.414,-.092],[.262,.404,-.174],[.387,.235,-.218],[.424,.116,-.174],[.493,.048,-.117]],.137,0x6d245c)
 strand([[.069,.396,-.125],[.228,.382,-.267],[.366,.212,-.294],[.377,.05,-.228],[.342,-.053,-.182]],.114,0x823373)
 strand([[.113,.377,-.148],[.212,.331,-.33],[.326,.205,-.32],[.364,.09,-.253]],.073,0x742d73)
 strand([[.113,.403,-.051],[-.111,.468,-.197],[-.327,.376,-.216],[-.435,.246,-.161],[-.514,.206,-.109]],.153,0x6d245c)
 strand([[.076,.427,-.124],[-.114,.391,-.311],[-.291,.219,-.365],[-.383,.132,-.277],[-.451,.111,-.201]],.136,0x742d73)
 strand([[.084,.407,-.151],[-.048,.368,-.345],[-.203,.254,-.398],[-.298,.136,-.344],[-.346,shaggy?-.025:.047,-.26]],.106,0x853573)
 strand([[.082,.395,-.199],[.028,.33,-.384],[.012,.183,-.436],[-.019,.104,-.453],[-.101,shaggy?.026:.064,-.443]],.102,0x712464)
 strand([[.093,.412,-.152],[.036,.392,-.316],[-.067,.262,-.453],[-.122,.122,-.46],[-.204,shaggy?.029:.088,-.4]],.095,0x873578)
 if(shaggy)strand([[.095,.365,-.258],[.054,.265,-.42],[.048,.141,-.452],[-.023,.058,-.471],[-.087,.035,-.454]],.049,0x83366f)
}
