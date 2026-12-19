import {
 BufferAttribute,Color,DoubleSide,DynamicDrawUsage,Float32BufferAttribute,Group,MathUtils,Mesh,
 MeshBasicMaterial,MeshPhysicalMaterial,MeshStandardMaterial,OctahedronGeometry,PlaneGeometry,
 ShaderMaterial,SphereGeometry
} from 'three'
import {circuit} from '../../gameplay/patrol.js'
import {cornea} from '../face.js'

const {sin,cos,PI,abs,exp,sqrt,max}=Math
const bell=x=>exp(-x*x)
const {lerp,smoothstep}=MathUtils
// Angle from the snout and height locate every feature on the same skin.
function surface(a,y,h=0,open=0){
 const r=sqrt(max(0,1-((y-1.57)/1.12)**2))
 const cheek=bell((abs(a)-.85)/.41)*bell((y-1.23)/.29)
 const nose=bell(a/.6)*bell((y-1.13)/.242)
 const lip=bell(a/.67)*bell((y-.913)/.245)
 // All longitudes converge at the chin. Keep the pole round during a laugh.
 const weight=smoothstep(y,.45,.81)
 const jaw=lerp(.43,bell(a/.82),weight)*(1-smoothstep(y,.76,1.036))
 const depth=1.17*r+.391*nose*weight+(.432*lip+.13*cheek-.082*jaw*open)*weight
 return [-2.72-(depth+h)*cos(a),y-.29*jaw*open,(1.34*r+(.14*nose+.107*cheek)*weight+h)*sin(a)]
}

function skin(root){
 const geo=new PlaneGeometry(1,1,192,100)
 const p=geo.attributes.position,colors=[],drop=[]
 const base=new Color(0x7fd9ff),pink=new Color(0xff89bc),pearl=new Color(0xe3fbff)
 const shadow=new Color(0x4276ce),c=new Color()
 for(let i=0;i<p.count;i++){
  const a=PI*((i%193)/96-1),u=abs(a)
  const y=1.57+1.12*cos(PI*Math.floor(i/193)/100)
  const rest=surface(a,y),wide=surface(a,y,0,1)
  p.setXYZ(i,...rest)
  drop.push(...wide.map((v,k)=>v-rest[k]))
  c.copy(base).lerp(shadow,.66*smoothstep(u,1.2,3)+.28*bell((u-.72)/.39)*bell((y-1.94)/.35))
  c.lerp(pearl,.98*bell(u/.76)*bell((y-.91)/.405))
  c.lerp(pink,.77*bell((u-.942)/.21)*bell((y-1.235)/.112))
  colors.push(...c)
 }
 geo.setAttribute('color',new Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=[new Float32BufferAttribute(drop,3)]
 const head=new Mesh(geo,new MeshPhysicalMaterial({vertexColors:true,roughness:.51,clearcoat:.16,side:DoubleSide}))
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
 const lines=[ink,ink,brow].map(mat=>patch(root,mat,cols,1).geometry.attributes.position)
 return (blink,focus,joy,lift,x,y,sad,laugh)=>{
  const {uniforms}=lens.material
  uniforms.gaze.value.set(x+.174*s,y)
  uniforms.dilation.value=1+.12*joy-.18*focus+.25*sad
  lens.visible=blink<.985
  for(let i=0;i<=cols;i++){
   const t=i/cols,u=-cos(PI*t),arc=sin(PI*t),a=s*(.661+.321*u)
   const mid=1.664+(.025-.112*sad+.133*focus)*u
   const seam=mid+(.13*joy+.09*laugh-.036)*arc
   const hi=lerp(mid+arc*(.416+.036*lift-.182*focus-.057*sad),seam,blink)
   const lo=lerp(mid-arc*(.377-.126*joy-.048*focus),seam,blink)
   const bulge=v=>.015+.084*max(0,1-u*u-((v-mid)/.444)**2)
   for(let j=0;j<=rows;j++){
    const v=lerp(hi,lo,j/rows),k=j*(cols+1)+i
    p.setXYZ(k,...surface(a,v,bulge(v)))
    iris.setXY(k,s*(.162+u*.111),-.045+(v-1.68)*.284)
   }
   function ribbon(line,v,w,d){
    line.setXYZ(i,...surface(a,v+w,d))
    line.setXYZ(i+cols+1,...surface(a,v-w,d))
   }
   ribbon(lines[0],hi,.007+.028*arc+.009*t,bulge(hi)+.015)
   ribbon(lines[1],lo,.003+.01*arc,bulge(lo)+.009)
   const arch=2.14+.091*arc-.03*u+.083*lift+.19*focus*(u-1)-.15*sad*u-.058*blink-.1*laugh
   ribbon(lines[2],arch,.046*arc**.7*(1-.33*u),.022)
  }
  for(const attr of [p,iris,...lines])attr.needsUpdate=true
 }
}

export function dragonFace(dragon,ears){
 const root=new Group()
 dragon.add(root)
 const head=skin(root)
 const lips=mouth(root)
 const ink=new MeshBasicMaterial({color:0x201739,side:DoubleSide})
 const brow=new MeshBasicMaterial({color:0x355493,side:DoubleSide})
 const pearl=new MeshStandardMaterial({color:0xfff7d9})
 const gold=new MeshStandardMaterial({color:0xffcb63})
 const gem=new OctahedronGeometry(1,1)
 const oval=new SphereGeometry(1,24,14)
 function detail(mat,a,y,w,h,d,shape=oval){
  const m=new Mesh(shape,mat)
  m.position.set(...surface(a,y,.004))
  m.scale.set(d,h,w)
  m.rotation.set(0,a,y>2?-.83:-.49,'YZX')
  root.add(m)
 }
 detail(gold,0,2.366,.128,.226,.079,gem)
 const eyes=[-1,1].map(s=>{
  detail(pearl,s*.302,2.31,.054,.086,.05,gem)
  detail(brow,s*.175,1.215,.069,.047,.031)
  for(const [a,y,r] of [[.884,1.23,.031],[.983,1.274,.044],[1.06,1.205,.024]]){
   detail(pearl,s*a,y,r,r,.021)
  }
  return eye(root,s,ink,brow)
 })
 return (t,roar,attack,climb)=>{
  const f=expression(t,roar,attack,climb)
  for(const ear of ears){
   const side=Math.sign(ear.position.z)
   const flick=.08*sin(t*3.4+side)+.25*f.laugh*(f.open-.55)
   ear.rotation.x=side*(1.06*f.sad+.36*f.focus-.14*f.joy+flick)
   ear.rotation.y=side*(.38*f.focus+.09*f.sad)
  }
  head.morphTargetInfluences[0]=f.open
  lips(f)
  const glance=.16*Math.tanh(3*sin(1.52*t))*(1-f.focus)
  for(let i=0;i<2;i++){
   const lift=(.44+.49*sin(2.32*t+i*1.6))*(1-f.focus-f.sad)
   eyes[i](f.blink,f.focus,f.joy,lift,glance,.09*cos(t*2)-.23*attack-.21*f.sad,f.sad,f.laugh)
  }
 }
}

// Use simulation time so seeking in the studio reproduces the same expression.
export function expression(t,roar,attack,climb){
 const phase=t%circuit
 const window=(a,b)=>smoothstep(phase,a,a+.32)*(1-smoothstep(phase,b-.32,b))
 const sad=max(window(8,10.6),climb)
 const focus=max(attack,roar*window(.6,2.84))*(1-sad)
 const laugh=window(3,4.96)
 const pulse=.5+.5*cos((phase-3.48)*15)
 const joy=max(laugh,window(25,27.8),(.71+.29*cos(1.3*t))*(1-sad)*(1-focus))
 const open=max(roar*(1-sad),laugh*(.32+.68*pulse),.11*joy)
 const blink=max(bell((t%4.73-3.24)/.079),bell((t%11.7-6.6)/.087),laugh)
 return {joy,focus,laugh,sad,blink,open}
}

// A curved lip surface follows the chin morph. Tongue and milk teeth are
// clipped to the opening so they disappear naturally as the mouth closes.
function mouth(root){
 const material=new ShaderMaterial({
  side:DoubleSide,
  uniforms:{open:{value:0}},
  vertexShader:`
   varying vec2 st;
   void main(){
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 st;
   uniform float open;
   void main(){
    float x=abs(2.*st.x-1.),y=st.y;
    float show=smoothstep(.14,.52,open);
    vec3 ink=vec3(.086,.019,.048);
    vec3 shade=mix(vec3(.38,.026,.083),vec3(.045,.006,.035),y);
    float tongue=1.-smoothstep(.36,.41,y+.81*x*x);
    shade=mix(shade,mix(vec3(.8,.052,.14),vec3(1.,.32,.41),y*2.4),tongue);
    float tooth=length(vec2((x-.56)*9.,(1.-y)*2.65));
    shade=mix(shade,vec3(1.,.92,.77),1.-smoothstep(.91,1.,tooth));
    float rim=smoothstep(.0,.11,min(y,1.-y))*smoothstep(.0,.18,1.-x);
    gl_FragColor=vec4(mix(ink,shade,show*rim),1.);
    #include <colorspace_fragment>
   }`
 })
 const cols=48,rows=12
 const p=patch(root,material,cols,rows).geometry.attributes.position
 return ({joy,focus,sad,open,laugh})=>{
  material.uniforms.open.value=open
  for(let i=0;i<=cols;i++){
   const u=i*2/cols-1,a=(.57+.139*joy-.209*sad)*u
   const arc=max(0,1-u*u)**.74
   const corners=.064+.159*joy-.184*sad-.084*focus
   const mid=.943+.092*sad+corners*u*u+.018*joy*(1-open)*bell(u/.2)
   const top=mid+(.026+.096*open)*arc
   const bottom=mid-(.027+(.086+.014*laugh)*open)*arc
   for(let j=0;j<=rows;j++){
    p.setXYZ(j*(cols+1)+i,...surface(a,lerp(top,bottom,j/rows),.015,open))
   }
  }
  p.needsUpdate=true
 }
}
