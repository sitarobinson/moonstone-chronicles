import {
 BackSide,DoubleSide,DataTexture,LinearFilter,LinearMipmapLinearFilter,Mesh,RepeatWrapping,ShaderMaterial,
 SphereGeometry,Vector3,Color
} from 'three'

// One repeatable texture supplies cloud density, stars and star halos.
// Bake the five noise octaves once instead of hashing each sky pixel.
function skyTexture(){
 const n=512,data=new Uint8Array(n*n*4)
 let seed=451
 const random=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296)
 const mix=(x,y,k)=>x+(y-x)*k
 const soft=u=>u*u*(3-2*u)
 for(let size=8,weight=131;size<=128;size*=2,weight*=.49){
  const field=Float32Array.from({length:size*size},random)
  const at=(x,y)=>field[(y%size)*size+x%size]
  for(let i=0;i<n*n;i++){
   const x=i%n*size/n,y=Math.floor(i/n)*size/n,u=Math.floor(x),v=Math.floor(y)
   const a=soft(x-u),b=soft(y-v)
   data[i*4]+=Math.round(weight*mix(mix(at(u,v),at(u+1,v),a),mix(at(u,v+1),at(u+1,v+1),a),b))
  }
 }
 for(let k=0;k<305;k++){
  const x=5+Math.floor(random()*(n-10)),y=5+Math.floor(random()*(n-10))
  const power=.16+.84*random()**3
  for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
   const idx=4*((y+j)*n+x+i),d=i*i+j*j
   data[idx+1]=255*power*Math.exp(-d/(.32+.46*power))
   data[idx+2]=255*power*power*Math.exp(-d*.18)
   data[idx+3]=k%2?255:0
  }
 }
 const map=new DataTexture(data,n,n)
 map.wrapS=map.wrapT=RepeatWrapping
 map.magFilter=LinearFilter
 map.minFilter=LinearMipmapLinearFilter
 map.generateMipmaps=map.needsUpdate=true
 return map
}

// Distant ridges and the sky share these values, including the gradual
// horizon change on each bridge. Local fog still conceals unexplored paths.
export function atmosphere(){
 return {horizon:{value:new Color()},sun:{value:new Vector3()},dusk:{value:0},gold:{value:0}}
}

const gradient=`
 uniform vec3 horizon,sun;
 uniform float dusk,gold;
 vec3 skyColor(float elevation,float facing){
  vec3 high=mix(vec3(.043,.37,.96),vec3(.012,.017,.09),dusk);
  high=mix(high,vec3(.21,.18,.52),.58*gold);
  return mix(horizon+vec3(1.5,.62,.12)*gold*facing,high,smoothstep(.04,.73,elevation));
 }`

export function mountainMaterial(uniforms=atmosphere()){
 return new ShaderMaterial({
  uniforms,side:DoubleSide,vertexColors:true,
  vertexShader:`${gradient}
   varying vec3 ridge;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    vec3 ray=world.xyz-cameraPosition;
    float distanceToEye=length(ray);
    vec3 d=ray/distanceToEye;
    float facing=max(0.,dot(d,sun));
    vec3 haze=skyColor(d.y,pow(facing,5.));
    haze+=vec3(1.,.66,.29)*pow(facing,19.)*(.34*(1.-dusk)+gold*1.6);
    // Let the foothills dissolve into the haze. A little side light and
    // blue in the snow keep the two ridgelines distinct even at twilight.
    float detail=smoothstep(.025,.24,d.y)*mix(1.,.61,smoothstep(125.,560.,distanceToEye));
    float light=.56+.44*abs(dot(normal,sun));
    vec3 stone=color*light*mix(vec3(.6,.79,1.),vec3(.035,.06,.16),dusk);
    float ice=smoothstep(.44,.9,color.r);
    stone+=ice*light*mix(vec3(.6,.61,.65),vec3(.055,.09,.18),dusk);
    ridge=mix(haze,stone,.44*detail);
    // Keep distant peaks inside the 164 m sky dome without extending
    // the gameplay camera's depth range or changing their bearing.
    vec4 eye=viewMatrix*world;
    if(!isOrthographic && distanceToEye>100.){
     eye.xyz*=(100.+58.*(1.-100./distanceToEye))/distanceToEye;
    }
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`varying vec3 ridge;
   void main(){
    gl_FragColor=vec4(ridge,1.);
    #include <colorspace_fragment>
   }`
 })
}

export function skydome(air=atmosphere()){
 const uniforms={
  ...air,clock:{value:0},skyMap:{value:skyTexture()},
  moon:{value:new Vector3()},bright:{value:new Vector3()},
  sunUp:{value:0},moonUp:{value:0}
 }
 const material=new ShaderMaterial({
  side:BackSide,depthWrite:false,uniforms,
  vertexShader:`varying vec3 vDir;
   void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 vDir;
   uniform sampler2D skyMap;
   ${gradient}
   uniform float clock,sunUp,moonUp;
   uniform vec3 moon,bright;
   void main(){
    vec3 d=normalize(vDir);
    float lightDot=max(0.,dot(d,sun));
    float facing=pow(lightDot,5.);
    vec3 sky=skyColor(d.y,facing);
    float veil=smoothstep(.025,.41,d.y);
    if(dusk>.01){
     vec2 uv=vec2(atan(d.x,-d.z)*.7957747,d.y*1.63);
     vec4 stars=texture2D(skyMap,uv);
     float pulse=.86+.14*sin(clock*1.7+floor(uv.y*512.));
     sky+=dusk*dusk*veil*mix(vec3(1.,.78,.49),vec3(.56,.84,1.),stars.a)*
      (stars.g*stars.g*4.6*pow(pulse,2.)+stars.b*.13);
    }
    float shine=pow(lightDot,19.);
    sky+=vec3(1.,.66,.29)*shine*(.34*(1.-dusk)+gold*1.6);
    if(sunUp>0.){
     float r=length(d-sun);
     float disc=1.-smoothstep(.049,.052,r);
     sky+=sunUp*vec3(1.,.78,.38)*(disc*7.+exp(-r*19.)*1.76);
    }
    if(moonUp>0.){
     float r=length(d-moon)/.061;
     float lit=.5+.5*bright.z;
     sky+=vec3(.51,.71,1.)*moonUp*lit*(.56*exp(-r*.91)+.094*exp(-r*.22));
     if(r<1.03){
      vec3 east=normalize(cross(moon,vec3(0.,1.,0.)));
      vec2 xy=vec2(dot(d,east),dot(d,cross(east,moon)))/.061;
      vec3 n=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
      float terminator=smoothstep(-.033,.033,dot(n,bright));
      float maria=textureLod(skyMap,xy*.32+vec2(.21,.73),.65).r;
      vec3 rock=mix(vec3(.105,.155,.31),vec3(2.1,2.,1.72)*(.79+.4*maria),terminator);
      rock*=.83+.17*n.z;
      vec3 face=mix(sky+terminator*vec3(1.4,1.45,1.5),rock,dusk);
      sky=mix(sky,face,moonUp*(1.-smoothstep(.978,1.02,r)));
     }
    }
    vec2 p=d.xz*.255/max(.15,d.y+.075)+vec2(clock*.0012,.53);
    float n=texture2D(skyMap,p).r;
    float v=texture2D(skyMap,p+vec2(.009,.007)).r;
    vec3 base=mix(vec3(.66,.81,1.),vec3(.041,.053,.154),dusk);
    vec3 edge=mix(vec3(1.8,1.66,1.47),vec3(.22,.29,.56),dusk);
    edge=mix(edge,vec3(1.68,.60,.28)*(1.+facing),gold);
    vec3 cloud=mix(base,edge,clamp(.7+3.7*(n-v),0.,1.));
    float cover=smoothstep(.52,.69,n)*veil*(1.-.52*dusk);
    cover*=1.-.89*max(shine,pow(max(0.,dot(d,moon)),60.)*moonUp);
    gl_FragColor=vec4(mix(sky,cloud,cover),1.);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new Mesh(new SphereGeometry(164,36,24),material)
 mesh.name='Local sky'
 mesh.renderOrder=50
 return mesh
}
