import {
 BufferAttribute,Color,DoubleSide,DynamicDrawUsage,Float32BufferAttribute,Group,MathUtils,Mesh,
 MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,ShaderMaterial,SphereGeometry
} from 'three'
import {circuit} from '../../gameplay/patrol.js'
import {breathOrigin,dragonHeadX} from '../../rigs/dragon.js'
import {cornea} from '../face.js'

const {sin,cos,PI,abs,exp,sqrt,max}=Math
const bell=x=>exp(-x*x)
const {lerp,smoothstep}=MathUtils
// The eyelids, nose, smile and jaw use the same rounded, short muzzle.
const lipY=1.018
export function surface(a,y,h=0,open=0){
 const r=sqrt(max(0,1-((y-1.78)/1.3)**2))
 const low=smoothstep(y,.48,.82)
 const cheek=bell((abs(a)-1.4)/.61)*bell((y-1.16)/.39)
 const nose=bell(a/.378)*bell((y-1.19)/.323)
 const jaw=lerp(.56,bell(a/.85),low)*(1-smoothstep(y,.69,1.197))
 const depth=1.225*r+(.204*nose+.079*cheek-.04*jaw*open)*low
 const width=1.396*r+(.084*cheek+.309*bell((y-.974)/.537))*low
 return [dragonHeadX-(depth+h)*cos(a),y-.116*jaw*open,(width+h)*sin(a)]
}

function skin(root){
 const geo=new PlaneGeometry(1,1,192,100)
 const p=geo.attributes.position,colors=[],drop=[],lift=[]
 const base=new Color(0xfffbf4),pink=new Color(0xff8878),c=new Color()
 const shadow=new Color(0xffbdba)
 for(let i=0;i<p.count;i++){
  const a=PI*((i%193)/96-1),u=abs(a)
  const y=1.78+1.3*cos(PI*Math.floor(i/193)/100)
  const rest=surface(a,y),wide=surface(a,y,0,1)
  drop.push(...wide.map((v,k)=>v-rest[k]))
  c.copy(base).lerp(shadow,.87*smoothstep(u,1.28,2.74)+.12*smoothstep(y,2.2,2.76))
  // A soft contact shadow under the central crest and its swept sides.
  const edge=smoothstep(y,2.127,2.586)
  c.lerp(shadow,.5*edge*bell(u/(.105+.718*edge)))
  p.setXYZ(i,...rest)
  // Raise the blush on a chuckle without lifting the eyes or nose.
  const cheek=bell((u-.659)/.244)*bell((y-1.245)/.202)
  lift.push(-.019*cheek,.067*cheek,.021*cheek*sin(a))
  const blush=bell((u-.624)/.37)*bell((y-1.236)/.227)
  c.lerp(pink,.89*blush+.36*bell(u/.24)*bell((y-1.226)/.096))
  for(const offset of [.585,.65,.715]){
   c.lerp(pink,.93*bell((u-offset-.55*(y-1.155))/.019)*bell((y-1.155)/.062))
  }
  colors.push(...c)
 }
 geo.setAttribute('color',new Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=[drop,lift].map(offset=>new Float32BufferAttribute(offset,3))
 const material=new MeshStandardMaterial({vertexColors:true,roughness:.81,emissive:0x9b8085,side:DoubleSide})
 const head=new Mesh(geo,material)
 head.castShadow=head.receiveShadow=true
 root.add(head)
 return head
}

function patch(root,mat,w,h){
 const geo=new PlaneGeometry(1,1,w,h)
 const mesh=new Mesh(geo,mat)
 mesh.frustumCulled=false
 root.add(mesh)
 geo.attributes.position.setUsage(DynamicDrawUsage)
 return mesh
}

function eye(root,s,ink,brow){
 const cols=36,rows=16
 const lens=patch(root,cornea(s,true),cols,rows)
 const p=lens.geometry.attributes.position
 const iris=new BufferAttribute(new Float32Array(2*p.count),2).setUsage(DynamicDrawUsage)
 lens.geometry.setAttribute('iris',iris)
 const lines=[ink,brow].map(mat=>patch(root,mat,cols,1).geometry.attributes.position)
 return ({blink,focus,joy,sad,laugh,open},lift,x,y)=>{
  const {uniforms}=lens.material
  uniforms.gaze.value.set(x,y)
  uniforms.dilation.value=1+.12*joy-.18*focus+.25*sad
  lens.visible=blink<.985
  const giggle=laugh*open
  for(let i=0;i<=cols;i++){
   const t=i/cols,u=-cos(PI*t),arc=sin(PI*t),a=s*(.501+(.199+.019*laugh)*u)
   // Drop the inner upper lid for a glare. Keep the round lower eye
   // and a complete catchlight instead of tilting the entire iris.
   const mid=1.549+(.012-.078*sad+.021*focus)*u
   const seam=mid+(.12*joy-.036)*arc+(.045*arc-.062)*laugh+.047*giggle*arc
   const upper=.398+.014*lift-.026*sad-focus*(.143-.112*u)
   const hi=lerp(mid+arc**(1.22-.48*focus)*upper,seam,blink)
   const lo=lerp(mid-arc**.78*(.306-.04*joy-.03*focus-.053*laugh),seam,blink)
   const bulge=v=>.012+.045*max(0,1-u*u-((v-mid)/.35)**2)
   for(let j=0;j<=rows;j++){
    const v=lerp(hi,lo,j/rows),k=j*(cols+1)+i
    p.setXYZ(k,...surface(a,v,bulge(v)))
    iris.setXY(k,s*u,(v-1.591+.078*focus)/.372)
   }
   const edge=.004+(.01+.015*blink+.007*giggle+.015*focus)*arc
   lines[0].setXYZ(i,...surface(a,hi+edge,bulge(hi)+.01))
   lines[0].setXYZ(i+cols+1,...surface(a,hi-edge,bulge(hi)+.01))
   const arch=2.076+.018*arc-.017*u+.031*lift-.112*sad*u-.045*blink
    +focus*(.084*u-.121+.026*arc)+laugh*(.033*arc-.022)+.036*giggle
   const angle=s*(.342+.127*sad+.085*focus+.105*laugh+(.035+.138*sad+.089*focus+.052*laugh)*u)
   const size=(.011+.018*sad+.018*focus*(1-.42*u)+.004*laugh)*arc**.74
   lines[1].setXYZ(i,...surface(angle,arch+size,.018))
   lines[1].setXYZ(i+cols+1,...surface(angle,arch-size,.018))
  }
  for(const attr of [p,iris,...lines])attr.needsUpdate=true
 }
}

export function dragonFace(dragon,frills){
 const root=new Group()
 dragon.add(root)
 const head=skin(root)
 const lips=mouth(root)
 const ink=new MeshBasicMaterial({color:0x381833,side:DoubleSide})
 const brow=new MeshBasicMaterial({color:0xce7981,side:DoubleSide})
 const slit=new SphereGeometry(1,16,10)
 for(const s of [-1,1]){
  const nostril=new Mesh(slit,brow)
  nostril.position.set(...surface(.074*s,1.242,.006))
  nostril.scale.set(.011,.012,.036)
  nostril.rotation.x=-s*.48
  root.add(nostril)
 }
 const eyes=[-1,1].map(s=>eye(root,s,ink,brow))
 return (t,roar,attack,climb)=>{
  const f=expression(t,roar,attack,climb)
  for(const fan of frills){
   const side=Math.sign(fan.position.z)
   fan.rotation.x=side*(.132*f.sad-.043*f.joy+.022*sin(t*3.4+side))
   fan.rotation.y=side*(.134*f.sad-.154*f.open-.05*f.focus)
  }
  head.morphTargetInfluences[0]=f.open
  head.morphTargetInfluences[1]=f.laugh*(.43+.57*f.open)
  lips(f)
  const glance=.13*Math.tanh(3*sin(1.52*t))*(1-f.focus)
  for(let i=0;i<2;i++){
   const lift=(.44+.49*sin(2.32*t+i*1.6))*(1-f.focus-f.sad)
   eyes[i](f,lift,glance,.09*cos(t*2)-.23*attack-.21*f.sad)
  }
 }
}

// Use simulation time so seeking in the studio reproduces the same expression.
export function expression(t,roar,attack,climb){
 const phase=t%circuit
 const window=(a,b)=>smoothstep(phase,a,a+.32)*(1-smoothstep(phase,b-.32,b))
 const sad=max(window(8,10.6),climb)
 // The brows knit on the first breath and hold as the roar fades.
 const focus=max(attack,smoothstep(roar,0,.045)*window(.36,3.13))*(1-sad)
 const laugh=window(3,4.96)*(1-sad)*(1-focus)
 // Each chuckle is softer, with a longer breath before the last one.
 const pulse=max(bell((phase-3.48)/.145),.81*bell((phase-3.9)/.129),.61*bell((phase-4.42)/.17))
 const joy=max(smoothstep(laugh,0,.5),window(25,27.8),smoothstep(cos(1.3*t),.54,1)*(1-sad)*(1-focus))
 const open=max(roar*(1-sad),laugh*(.18+.82*pulse),.11*joy)
 const blink=max(bell((t%4.73-3.24)/.079),bell((t%11.7-6.6)/.087),laugh)
 return {joy,focus,laugh,sad,blink,open}
}

// A curved lip surface follows the chin morph. Tongue and milk teeth are
// clipped to the opening so they disappear naturally as the mouth closes.
function mouth(root){
 const material=new ShaderMaterial({
  side:DoubleSide,
  uniforms:{open:{value:0},anger:{value:0},laugh:{value:0}},
  vertexShader:`
   varying vec2 st;
   void main(){
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 st;
   uniform float open,anger,laugh;
   void main(){
    float x=abs(2.*st.x-1.),y=st.y;
    float show=smoothstep(.14,.52,open);
    vec3 ink=mix(vec3(.47,.085,.135),vec3(.086,.019,.048),show);
    vec3 shade=mix(vec3(.38,.026,.083),vec3(.045,.006,.035),y);
    float tip=.38+.085*laugh-.19*anger;
    float tongue=1.-smoothstep(tip-.045,tip,y+.56*x*x);
    shade=mix(shade,mix(vec3(.86,.094,.16),vec3(1.,.36,.41),y*2.),tongue);
    float tooth=abs(x-.54)+.26*(1.-y);
    float fang=(1.-smoothstep(.106,.143,tooth))*smoothstep(.55,.72,y);
    shade=mix(shade,vec3(1.,.92,.77),fang*(1.-laugh));
    float rim=smoothstep(.0,.11,min(y,1.-y))*smoothstep(.0,.18,1.-x);
    gl_FragColor=vec4(mix(ink,shade,show*rim),1.);
    #include <colorspace_fragment>
   }`
 })
 const cols=48,rows=12
 const p=patch(root,material,cols,rows).geometry.attributes.position
 return ({joy,focus,sad,open,laugh})=>{
  material.uniforms.open.value=open
  material.uniforms.anger.value=focus
  material.uniforms.laugh.value=laugh
  // Keep a gap below the nose. Most of the opening comes from the
  // lower lip, with the corners staying raised between chuckles.
  const width=.176+.02*joy+.018*laugh+.047*open
  for(let i=0;i<=cols;i++){
   const u=i*2/cols-1,a=width*u
   const arc=max(0,1-u*u)
   const pout=.048*bell(u/.36)-.018+.041*abs(u)**5-.078*sad*u*u
   const smile=(.068-.021*laugh)*u*u+.053*(1-open)*(1-.72*laugh)*bell(u/.35)
   const scowl=.022-.059*u*u+.017*(1-open)*bell((abs(u)-.44)/.28)
   const mid=lipY+lerp(lerp(pout,scowl,focus),smile,joy)
   const top=mid+(.009+(.052-.032*laugh)*open)*arc**.74
   const bottom=mid-(.009+(.092+.061*laugh)*open)*arc**.54
   if(i===cols/2)breathOrigin.set(...surface(0,(top+bottom)/2,.046,open))
   for(let j=0;j<=rows;j++){
    p.setXYZ(j*(cols+1)+i,...surface(a,lerp(top,bottom,j/rows),.015,open))
   }
  }
  p.needsUpdate=true
 }
}
