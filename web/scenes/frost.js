import {
 DoubleSide,Group,InstancedBufferAttribute,InstancedBufferGeometry,MathUtils,Mesh,
 MeshBasicMaterial,PlaneGeometry,RingGeometry,ShaderMaterial,Shape,ShapeGeometry,Vector3
} from 'three'
import {bombRadius} from '../../game.js'
import {pulseTravel,pulseWindup} from '../gameplay/patrol.js'
const flightTime=pulseTravel-pulseWindup

// Every piece samples the same arc in world space. The cast position stays
// fixed if the heroine moves, and the effect can be scrubbed in either direction.
const path=`
 uniform vec3 start,finish,right;
 uniform float age,range;
 attribute vec4 seed;
 varying vec2 q;
 varying float fade,kind;

 const float arrival=${flightTime.toFixed(5)};
 const float tau=6.2831853;

 vec3 comet(float t){
  float u=clamp((t-.064)/(arrival-.064),0.,1.);
  u*=.62+.38*u;
  float arch=4.*u*(1.-u);
  return mix(start,finish,u)+arch*range*(vec3(0.,1.62,0.)+.96*right);
 }
 void place(vec4 p){
  fade*=smoothstep(.34,1.36,-p.z);
  gl_Position=projectionMatrix*p;
 }
`

// A white-blue stream and two much finer luminous strands winding around it.
const streamVertex=path+`
 vec4 strand(float t){
  vec3 p=comet(t);
  if(kind>0.){
   float u=clamp((t-.064)/(arrival-.064),0.,1.);
   float a=8.2*u-5.*age+kind*3.14159;
   p+=range*sin(3.14159*u)*.51*(right*cos(a)+vec3(0.,sin(a),0.));
  }
  return viewMatrix*vec4(p,1.);
 }
 void main(){
  kind=seed.x;
  float t=age-.364*(1.-uv.x);
  vec4 p=strand(t);
  vec2 tangent=strand(t+.002).xy-strand(t-.002).xy;
  vec2 normal=vec2(-tangent.y,tangent.x)/max(.00001,length(tangent));
  float width=kind==0.?.193:.051;
  p.xy+=normal*position.y*width*range*(.18+.82*uv.x);
  q=position.xy;
  fade=uv.x*(1.-smoothstep(arrival,arrival+.34,age));
  place(p);
 }
`
const streamFragment=`
 varying vec2 q;
 varying float fade,kind;
 void main(){
  float r=abs(q.y);
  vec3 ice=mix(vec3(.046,.65,1.76),vec3(1.8,2.9,3.),exp(-27.*r*r));
  vec3 c=kind==1.?vec3(2.6,1.45,.22):ice;
  gl_FragColor=vec4(c,fade*(1.-smoothstep(.07,1.,r)));
  #include <colorspace_fragment>
 }
`

// The same six-fold crystal opens at the casting hand and blooms at the
// destination. The middle instance travels with the leading edge of the trail.
const bloomVertex=path+`
 void main(){
  kind=seed.x;
  vec3 p=start;
  float radius=.23+.82*smoothstep(0.,.31,age);
  fade=1.-smoothstep(.12,.49,age);
  if(kind==1.){
   p=comet(age);
   fade=1.-smoothstep(arrival,arrival+.14,age);
   radius=(.74+.19*sin(age*13.))*range;
  }
  if(kind==2.){
   float u=clamp((age-arrival)/.82,0.,1.);
   p=finish;
   radius=(.48+4.94*(1.-(1.-u)*(1.-u)))*range;
   fade=smoothstep(0.,.034,u)*(1.-smoothstep(.26,1.,u));
  }
  vec4 mv=viewMatrix*vec4(p,1.);
  mv.xy+=position.xy*radius;
  float a=age*(kind==1.?5.:.82)+.19;
  q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
  place(mv);
 }
`
const bloomFragment=`
 varying vec2 q;
 varying float fade,kind;
 float stroke(float d,float w){
  float aa=max(.001,fwidth(d)*.64);
  return 1.-smoothstep(w-aa,w+aa,abs(d));
 }
 void main(){
  float r=length(q);
  if(r>1.)discard;
  // Fold the polar angle into a single arm with a fork and gold lozenge.
  float a=mod(atan(q.y,q.x+.00001)+.523599,1.047198)-.523599;
  vec2 p=vec2(cos(a),abs(sin(a)))*r;
  float branch=stroke(p.y,.012)*(1.-smoothstep(.47,.67,p.x));
  float fork=stroke(p.x-p.y-.36,.016)*(1.-smoothstep(.08,.16,p.y));
  float ring=stroke(r-.725,.014)+.49*stroke(r-.78,.005);
  float gold=stroke(abs(p.x-.739)+1.92*p.y,.146);
  float crystal=max(branch,fork);
  float haze=exp(-4.4*r*r)+.34*exp(-abs(r-.72)*17.);
  vec3 light=vec3(.06,.71,1.63);
  float opacity=.51*haze;
  if(kind==1.){
   light=mix(light,vec3(2.1,3.4,3.7),exp(-16.*r*r));
   opacity+=1.-smoothstep(.08,.4,r);
  }else{
   opacity+=.63*ring;
   light+=vec3(.39,.76,.95)*ring;
  }
  opacity=max(opacity,crystal);
  light+=vec3(.84,1.48,1.86)*crystal;
  light=mix(light,vec3(2.63,1.58,.32),gold);
  gl_FragColor=vec4(light,fade*min(1.,max(gold,opacity)));
  #include <colorspace_fragment>
 }
`

const dustVertex=path+`
 void main(){
  float a=tau*seed.y;
  float h=2.*seed.z-1.;
  float d=sqrt(max(0.,1.-h*h));
  vec3 dir=vec3(d*sin(a),h,d*cos(a));
  float u;
  float size;
  vec3 p;
  if(seed.x<28.){
   u=age/(.38+.41*seed.w);
   p=start+dir*(.21+.94*u)+vec3(0.,.42*u,0.);
   size=.096+.112*seed.z;
  }else if(seed.x<94.){
   float born=mix(.064,arrival,seed.w);
   u=(age-born)/(.28+.42*seed.y);
   p=comet(born)+dir*(.08+1.07*u)*range;
   size=(.09+.18*seed.w)*range;
  }else{
   u=(age-arrival)/(.58+.47*seed.w);
   p=finish+dir*(1.-(1.-u)*(1.-u))*(2.52+3.3*seed.w)*range;
   p.y-=1.48*u*u;
   size=(.16+.43*seed.w)*range;
  }
  float sparkle=.59+.41*cos(24.*age+51.*seed.z);
  fade=smoothstep(0.,.11,u)*(1.-smoothstep(.21,1.,u));
  kind=seed.w;
  vec4 mv=viewMatrix*vec4(p,1.);
  mv.xy+=position.xy*size*(.39+.61*sparkle)*fade;
  float b=.34*sin(3.*age+a);
  q=mat2(cos(b),sin(b),-sin(b),cos(b))*position.xy;
  place(mv);
 }
`
const dustFragment=`
 varying vec2 q;
 varying float fade,kind;
 void main(){
  vec2 p=abs(q);
  float star=p.x+p.y+7.*p.x*p.y;
  float glow=exp(-5.*dot(q,q));
  float alpha=.46*glow+1.-smoothstep(.33,1.,star);
  vec3 c=kind<.38?vec3(2.81,1.49,.21):vec3(.41,1.91,2.83);
  gl_FragColor=vec4(c,min(1.,alpha)*fade);
  #include <colorspace_fragment>
 }
`

// A burst of gold stars follows the edge of the Star Bomb's range.
function starBurst(scene){
 const burst=new Group()
 scene.add(burst)
 const gold=new MeshBasicMaterial({color:0xffea86,transparent:true,depthWrite:false,side:DoubleSide})
 const ring=new Mesh(new RingGeometry(.95,1,64),gold)
 ring.rotation.x=-Math.PI/2
 burst.add(ring)
 const shape=new Shape()
 for(let j=0;j<10;j++){
  const a=j*Math.PI/5,r=j%2?.41:1
  shape[j?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))
 }
 const geometry=new ShapeGeometry(shape)
 const stars=Array.from({length:24},()=>{
  const star=new Mesh(geometry,gold)
  burst.add(star)
  return star
 })
 return g=>{
  burst.visible=!!g.burst
  if(!g.burst)return
  const age=g.t-g.burst.at
  const radius=bombRadius*(1-(1-Math.min(1,age*1.7))**3)
  burst.position.copy(g.burst.pos)
  burst.position.y+=.12
  gold.opacity=1-MathUtils.smoothstep(age,.33,.98)
  ring.scale.setScalar(radius)
  stars.forEach((star,j)=>{
   const a=j*Math.PI/12,d=radius*(j%2?.97:.69)
   star.position.set(d*Math.sin(a),.5+(1.3+.71*Math.sin(j*13))*Math.sin(Math.PI*age),d*Math.cos(a))
   star.rotation.set(-.62,age*3+j,4*age)
   star.scale.setScalar(.29*gold.opacity)
  })
 }
}

export function createFrost(scene){
 const sparkle=starBurst(scene)
 const effect=new Group()
 effect.name='Frost Pulse'
 effect.visible=false
 scene.add(effect)
 const start=new Vector3(),finish=new Vector3(),right=new Vector3()
 const uniforms={age:{value:0},range:{value:1},start:{value:start},finish:{value:finish},right:{value:right}}
 function layer(count,segments,vertexShader,fragmentShader){
  const geometry=new InstancedBufferGeometry().copy(new PlaneGeometry(2,2,segments,1))
  const seeds=new Float32Array(count*4)
  for(let i=0;i<count;i++)seeds.set([i,i*.618034%1,i*.414214%1,i*.732051%1],i*4)
  geometry.setAttribute('seed',new InstancedBufferAttribute(seeds,4))
  geometry.instanceCount=count
  const material=new ShaderMaterial({vertexShader,fragmentShader,uniforms,
   transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true})
  const mesh=new Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=6+effect.children.length
  effect.add(mesh)
  return mesh
 }
 const stream=layer(3,80,streamVertex,streamFragment)
 const bloom=layer(3,1,bloomVertex,bloomFragment)
 layer(174,1,dustVertex,dustFragment)
 return game=>{
  sparkle(game)
  const age=(game.t-game.pulse)*game.pulseSpeed-pulseWindup
  effect.visible=age>=0&&age<flightTime+1.05
  if(!effect.visible)return
  stream.visible=age>.064&&age<flightTime+.34
  bloom.visible=age<flightTime+.82
  uniforms.age.value=age
  finish.copy(game.pulseTarget)
  start.copy(game.pulseOrigin)
  right.set(start.z-finish.z,0,finish.x-start.x)
  if(right.lengthSq()<1e-9)right.set(1,0,0)
  else right.normalize()
  uniforms.range.value=MathUtils.clamp(start.distanceTo(finish)/25,.84,1.84)
 }
}
