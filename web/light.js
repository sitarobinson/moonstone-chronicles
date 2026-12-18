import {
 BackSide,Color,DataTexture,DataUtils,DirectionalLight,EquirectangularReflectionMapping,FogExp2,
 HalfFloatType,HemisphereLight,LinearFilter,MathUtils,Mesh,RGBAFormat,ShaderMaterial,
 SphereGeometry,Vector3
} from 'three'
import {landing} from './reaches.js'

// The same warm sky and cool horizon light the varnish, silk and metal.
// Broad bright panels in the environment give curved surfaces reflections
// even in the shade of an eave.
function reflections(){
 const w=256,h=128,pixels=new Uint16Array(w*h*4)
 const sun=new Vector3(-.4,.83,.45).normalize()
 const direction=new Vector3()
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=(x/w-.5)*2*Math.PI,b=(y/h-.5)*Math.PI
  direction.set(Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a))
  const t=direction.y
  const sky=new Color(0xffdfbc).lerp(new Color(0x79caff),Math.max(0,t))
  if(t<0)sky.lerp(new Color(0xb18369),Math.min(1,-t*4))
  const panel=Math.max(0,direction.dot(sun))**36*6+
    (t>.15&&t<.67&&Math.cos(4*a)>.72?2:0)
  sky.multiplyScalar(t<0?.21:.49).addScalar(panel)
  const offset=4*(y*w+x)
  for(const [i,c] of [sky.r,sky.g,sky.b,1].entries())pixels[offset+i]=DataUtils.toHalfFloat(c)
 }
 const texture=new DataTexture(pixels,w,h,RGBAFormat,HalfFloatType)
 texture.mapping=EquirectangularReflectionMapping
 texture.minFilter=texture.magFilter=LinearFilter
 texture.needsUpdate=true
 return texture
}
function skydome(clock){
 const material=new ShaderMaterial({
  side:BackSide,depthWrite:false,uniforms:{clock},
  vertexShader:`varying vec3 vDir;
   void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 vDir;
   uniform float clock;
   float hash(vec2 v){
    vec3 p=fract(v.xyx*.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
   float noise2d(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   float clouds(vec2 p){
    float n=0.;
    for(int i=0;i<5;i++){
     n+=noise2d(p)*(.51/exp2(float(i)));
     p=mat2(1.84,1.14,-1.14,1.84)*p+7.4;
    }
    return n;
   }
   void main(){
    vec3 d=normalize(vDir);
    vec3 sky=mix(vec3(.96,1.18,1.36),vec3(.043,.37,.96),smoothstep(.01,.71,d.y));
    float s=max(0.,dot(d,normalize(vec3(-18.,41.,34.))));
    vec2 p=d.xz*1.82/max(.12,d.y+.075)+vec2(clock*.009,13.7);
    float n=clouds(p),v=clouds(p+vec2(.07,.053));
    float alpha=smoothstep(.515,.66,n)*smoothstep(.09,.34,d.y);
    vec3 cloud=mix(vec3(.69,.84,1.),vec3(1.8,1.66,1.47),clamp(.77+3.*(n-v),0.,1.));
    gl_FragColor=vec4(mix(sky,cloud,alpha)+vec3(1.,.84,.6)*(pow(s,14.)*.47+pow(s,890.)*9.),1.);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new Mesh(new SphereGeometry(164,36,24),material)
 mesh.renderOrder=50
 return mesh
}

export function light(scene,renderer,studio=false){
 const clock={value:0}
 if(studio)scene.background=new Color(0xc5c4d3)
 else scene.fog=new FogExp2(0xbedff3,.0125)
 const sky=skydome(clock)
 const sun=new DirectionalLight(0xffe5c2,2.84)
 sun.position.set(-18,41,34)
 sun.castShadow=true
 const max=renderer.capabilities.maxTextureSize
 const resolution=Math.min(max,innerWidth<800?1536:3072)
 sun.shadow.mapSize.set(resolution,resolution)
 Object.assign(sun.shadow.camera,{left:-26,right:26,bottom:-27,top:27,near:.5,far:116})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.000095;sun.shadow.normalBias=.018;sun.shadow.radius=2.25
 const bounce=new HemisphereLight(0xc6deff,0xffb796,1.15)
 const rim=new DirectionalLight(0xffe9cc,1.01)
 rim.position.set(8,11,-16)
 scene.add(sky,sun,sun.target,bounce,rim)
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 if(hdr){
  scene.environment??=reflections()
  scene.environmentIntensity=.81
 }
 return (cam,g,shadowCenter=null)=>{
  // Keep the whole silhouette in the shadow map during dragon close-ups.
  if(shadowCenter)sun.target.position.copy(shadowCenter)
  else sun.target.position.set(0,0,0)
  sky.position.copy(cam.position)
  clock.value=g.t
  const inside=!studio&&g.reaches.temple
  // Raise the sun over the first deck so shadows stay closer to the trees.
  const marsh=g.reaches.road&&g.reaches.area===0
  const trail=!studio&&g.reaches.trail?(marsh?MathUtils.smoothstep(landing.z-g.pos.z,0,6):1):0
  const reach=1-.55*trail
  sun.position.set(-18*reach,41,34*reach).add(sun.target.position)
  sun.shadow.intensity=1-.62*trail
  sky.visible=!studio&&!inside
  sun.intensity=inside?1.45:2.84
  sun.color.setHex(inside?[0xffca87,0x99afff,0x93ffda,0xb0deff][g.reaches.area]:0xffe5c2)
  bounce.intensity=(hdr?.97:1.62)+(g.room>=0?.36:0)
  rim.intensity=g.room>=0?.32:.77
 }
}
