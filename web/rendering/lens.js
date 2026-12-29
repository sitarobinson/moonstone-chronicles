import {
 DepthTexture,HalfFloatType,LinearMipmapLinearFilter,Mesh,OrthographicCamera,PlaneGeometry,Scene,
 RGBFormat,RGBAFormat,ShaderMaterial,UnsignedByteType,UnsignedInt101111Type,UnsignedIntType,Vector2,WebGLRenderTarget
} from 'three'

// Multisampled color and depth, followed by a single full-screen pass.
// Work in metres so the contact shading and portrait focus stay consistent
// at every canvas size. Keep a simple rendering path for older GPUs.
export function lens(renderer,scene,camera){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 // The final pass only reads RGB. A packed HDR buffer halves the colour
 // traffic for both the multisample resolve and the bloom mip chain.
 const samples=hdr?Math.min(4,renderer.capabilities.maxSamples):0
 const context=hdr&&renderer.getContext()
 const packed=hdr&&context.getInternalformatParameter?.(
  context.RENDERBUFFER,context.R11F_G11F_B10F,context.SAMPLES
 )?.includes(samples)
 const depth=new DepthTexture(1,1,UnsignedIntType)
 const target=new WebGLRenderTarget(1,1,{
  samples,format:packed?RGBFormat:RGBAFormat,
  type:packed?UnsignedInt101111Type:hdr?HalfFloatType:UnsignedByteType,depthTexture:depth,
  generateMipmaps:true,minFilter:LinearMipmapLinearFilter
 })
 const screen=new Scene(),ortho=new OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={
  rgb:{value:target.texture},zBuffer:{value:depth},pixel:{value:new Vector2()},
  haze:{value:new Vector2(240,241)},focal:{value:8},portrait:{value:0},overhead:{value:false},nearFar:{value:new Vector2(camera.near,camera.far)}
 }
 const fx=new ShaderMaterial({
  depthTest:false,depthWrite:false,uniforms,
  vertexShader:`varying vec2 v;
  void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 v;
  uniform sampler2D rgb,zBuffer;
  uniform vec2 pixel,nearFar,haze;
  uniform float focal,portrait;
  uniform bool overhead;
  float metres(vec2 p){
   if(overhead)return mix(nearFar.x,nearFar.y,texture2D(zBuffer,p).r);
   return nearFar.x*nearFar.y/mix(nearFar.y,nearFar.x,texture2D(zBuffer,p).r);
  }
  vec3 shoulder(vec3 c){
   float high=max(c.r,max(c.g,c.b));
   if(high<=.77)return c;
   float mapped=1.-.0529/(high-.54);
   return mix(c*mapped/high,vec3(mapped),1.-1./(1.+.18*(high-.77)));
  }
  void main(){
   float z=metres(v);
   vec3 c=texture2D(rgb,v).rgb;
   vec2 unit=vec2(pixel.x/pixel.y,1.);
   // Compare opposite taps to cancel the slope of open ground.
   float ao=0.;
   vec2 direction=vec2(1.,0.);
   mat2 rot=mat2(.36236,.93204,-.93204,.36236);
   float scale=overhead?.004:min(.025,.098/max(z,1.));
   // Clear depth belongs to the sky and needs no contact shading.
   if(z<nearFar.y*.999)for(int j=0;j<5;j++){
    vec2 off=unit*direction*(.52+float(j)*.249)*scale;
    float l=z-metres(v-off),r=z-metres(v+off);
    float dl=l*(1.-smoothstep(.14,.87,abs(l)));
    float dr=r*(1.-smoothstep(.14,.87,abs(r)));
    ao+=smoothstep(.01,.146,dl+dr);
    direction=rot*direction;
   }
   // Contact shading must not trace the silhouettes of trails behind the mist.
   c*=1.-.36*ao*.2*(1.-smoothstep(haze.x,haze.y,z));
   float blur=overhead?0.:mix(.21*smoothstep(18.,39.,z),smoothstep(1.25,7.,z-focal),portrait);
   vec3 bloom=vec3(0.);
   vec3 b=vec3(0.);
   float lod=log2(max(1.,(.0018+.004*blur)/pixel.y));
   for(int j=0;j<8;j++){
    direction=mat2(-.73737,.67549,-.67549,-.73737)*direction;
    vec2 off=unit*direction*sqrt((float(j)+.5)/8.)*(.002+.007*blur);
    vec3 q=textureLod(rgb,v+off,lod).rgb;
    b+=q;
    bloom+=max(q-1.08,vec3(0.));
   }
   c=mix(c,b/8.,.96*blur)+bloom*.023;
   vec2 p=v-.5;
   c*=1.045-.68*dot(p,p);
   float grey=dot(c,vec3(.213,.715,.072));
   c=mix(vec3(grey),c,1.09);
   c=pow(max(c,vec3(0.)),vec3(1.065));
   c+=vec3(.004,.002,.012)*max(0.,1.-grey*3.);
   gl_FragColor=vec4(shoulder(max(c,vec3(0.))),1.);
   #include <colorspace_fragment>
  }`
 })
 screen.add(new Mesh(new PlaneGeometry(2,2),fx))
 let enabled=true,prepared=false
 return (portrait,focal,view=camera,source=scene)=>{
  if(enabled){
   const {width:w,height:h}=renderer.domElement
   const resized=w!==target.width||h!==target.height
   if(resized){
    target.setSize(w,h)
    uniforms.pixel.value.set(1/w,1/h)
   }
   if(source.fog?.isFog)uniforms.haze.value.set(source.fog.near,source.fog.far)
   else uniforms.haze.value.set(view.far,view.far+1)
   uniforms.portrait.value=portrait
   uniforms.focal.value=focal
   uniforms.nearFar.value.set(view.near,view.far)
   uniforms.overhead.value=!!view.isOrthographicCamera
   renderer.setRenderTarget(target)
   const gl=renderer.getContext()
   if(resized&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)enabled=false
   if(enabled&&!prepared&&source===scene){
    // Warm hidden effects with the same colour target and lights as play.
    // In particular Pip's scoring marks and steam first appear 20 and
    // 38 seconds into her routine, even when viewed from the street.
    renderer.compile?.(source,view)
    // Three defers program introspection until the first uniform lookup.
    // Finish that synchronous driver query before the loading screen drops.
    for(const program of renderer.info?.programs??[])program.getUniforms()
    prepared=true
   }
   if(enabled)renderer.render(source,view)
   renderer.setRenderTarget(null)
   if(enabled)renderer.render(screen,ortho)
   else target.dispose()
  }
  if(!enabled)renderer.render(source,view)
 }
}
