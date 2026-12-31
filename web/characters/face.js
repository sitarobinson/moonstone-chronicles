import {
 BufferAttribute,Color,DoubleSide,DynamicDrawUsage,Group,MathUtils,Mesh,
 MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,ShaderMaterial,Sphere,Vector2,Vector3
} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,sqrt,abs,max,min,exp,PI}=Math
const {smoothstep}=MathUtils
const bell=x=>exp(-x*x)
const mix=(a,b,t)=>a+(b-a)*t

// Cross sections of the skull, from the chin to the crown. Sample a smooth
// profile once so lips, eyelids and brows all sit on the same curved skin.
// Keep the temples nearly vertical. The widest section sits below the
// eyes, where the cheek rolls forward and rounds under into the jaw.
const profile=[
 [-.366,.004,.006,-.104],[-.359,.089,.091,-.112],[-.334,.183,.179,-.112],
 [-.296,.269,.255,-.105],[-.25,.33,.306,-.087],[-.201,.369,.337,-.072],
 [-.157,.379,.349,-.063],[-.116,.375,.352,-.061],[-.075,.365,.353,-.06],
 [-.022,.362,.354,-.056],[.06,.362,.36,-.046],[.148,.36,.352,-.031],
 [.225,.349,.327,-.014],[.307,.299,.289,0],[.386,.178,.176,.013],[.43,.007,.009,.005]
]
// The hero, Bram and Lio share the same tapered jaw and straighter
// temples. Use this profile for the skin and every moving facial feature.
const maleProfile=[
 [-.409,.003,.005,-.174],[-.402,.026,.055,-.174],[-.374,.113,.139,-.166],
 [-.329,.212,.217,-.137],[-.276,.282,.281,-.103],[-.215,.325,.325,-.077],
 [-.147,.345,.344,-.065],[-.091,.354,.353,-.06],[-.045,.358,.355,-.056],
 ...profile.slice(9)
]
const sections=144
function skull(profile,cheek,noseY=-.136){
 const rows=Array.from({length:sections+1},(_,i)=>{
  const y=mix(profile[0][0],profile.at(-1)[0],i/sections)
  let j=1
  while(j<profile.length-1&&y>profile[j][0])j++
  const lo=profile[j-1],hi=profile[j],a=profile[max(0,j-2)],b=profile[min(profile.length-1,j+1)]
  const d=hi[0]-lo[0],t=(y-lo[0])/d
  function curve(k){
   const l=(hi[k]-a[k])/(hi[0]-a[0]),r=(b[k]-lo[k])/(b[0]-lo[0])
   return mix(lo[k],hi[k],t*t*(3-2*t))+d*t*(1-t)*((1-t)*l-t*r)
  }
  return [y,curve(1),curve(2),curve(3)]
 })
 function contour(x,y){
  // A soft bridge and button nose, with a shallow recess under each brow.
  return -.016*bell(x/.031)*bell((y-noseY)/.024)-.006*bell(x/.028)*bell((y+.093)/.066)
   -cheek*bell((abs(x)-.249)/.115)*bell((y+.201)/.077)+.009*bell((abs(x)-.18)/.113)*bell((y-.007)/.128)
 }
 function depth(x,y){
  const h=(y-rows[0][0])*sections/(rows[sections][0]-rows[0][0])
  const k=Math.floor(h),a=rows[k],b=rows[k+1],f=h-k
  const u=x/mix(a[1],b[1],f)
  return mix(a[3],b[3],f)-mix(a[2],b[2],f)*sqrt(max(0,1-u*u))+contour(x,y)
 }
 return {rows,depth,contour,noseY}
}
const rounded=skull(profile,.021),angular=skull(maleProfile,.012,-.17)

// A fine grid with stable topology. Animate only the control surface, never
// rebuild a geometry or material on a blink.
function patch(root,cols,lines,mat){
 const geo=new PlaneGeometry(1,1,cols,lines)
 const p=geo.attributes.position
 p.setUsage(DynamicDrawUsage)
 const mesh=new Mesh(geo,mat)
 // All expressions stay inside the head. A fixed local bound covers
 // moving lids and lips without recomputing it on each blink.
 geo.boundingSphere=new Sphere()
 geo.boundingSphere.radius=.8
 root.add(mesh)
 return mesh
}
// The same indices fit every villager's skin. Far away, take every
// other grid line from the original surface, keeping the seam, normals,
// expressions and UVs. Switch draw ranges without rebuilding GPU buffers.
let skinGrid
function distantSkin(mesh,grids){
 const geo=mesh.geometry,full=geo.index.count
 if(!skinGrid){
  const indices=new Uint16Array(full+full/4)
  indices.set(geo.index.array)
  let i=full,base=0
  for(const grid of grids){
   const {widthSegments:w,heightSegments:h}=grid.parameters
   const stride=w+1
   for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
    const a=base+y*stride+x,b=a+2*stride
    indices.set([a,b,a+2,b,b+2,a+2],i)
    i+=6
   }
   base+=grid.attributes.position.count
  }
  skinGrid=new BufferAttribute(indices,1)
 }
 geo.setIndex(skinGrid)
 geo.setDrawRange(0,full)
 mesh.onBeforeRender=mesh.onBeforeShadow=(_,__,camera)=>{
  const p=mesh.matrixWorld.elements,c=camera.matrixWorld.elements
  const d2=(p[12]-c[12])**2+(p[13]-c[13])**2+(p[14]-c[14])**2
  const far=camera.isPerspectiveCamera&&d2>(geo.drawRange.start?12:14)**2
  geo.setDrawRange(far?full:0,far?full/4:full)
 }
}
const templeWarmth=.31
// Keep the ears in the face mesh so the temple and ear share their warm
// fill, shadows and skin tone, even under hair or in dim interiors.
function ear(side,villager,male,tint,warm){
 const [x,y,z,w,h,d,tilt]=villager?[.37,-.116,-.042,.059,.084,.054,0]:
  male?[.363,-.114,-.05,.073,.087,.057,.38]:[.376,-.114,-.054,.072,.097,.06,.44]
 const grid=male&&!villager?new PlaneGeometry(1,1,40,28):new PlaneGeometry(1,1,24,16)
 const {position,normal,uv}=grid.attributes
 const colors=new Float32Array(position.count*3),tone=new Color(),n=new Vector3()
 const temple=new Vector3(side*cos(tilt),sin(tilt),-.2).normalize()
 for(let i=0;i<position.count;i++){
  const a=uv.getX(i)*2*PI,b=(uv.getY(i)-.5)*PI
  const u=sin(a)*cos(b),v=sin(b),f=cos(a)*cos(b)
  position.setXYZ(i,u*w,v*h,f*d)
  // Soften the shadow on the lobe and keep the inner curve slightly warmer.
  n.set(u,v,f).lerp(temple,.42).normalize()
  normal.setXYZ(i,n.x,n.y,n.z)
  const inner=bell((v-.06)/.48)*bell((f+.19)/.48)
  tone.copy(tint).lerp(warm,templeWarmth+.13*inner).toArray(colors,3*i)
  uv.setXY(i,4,4) // Outside the painted cheek and freckle area.
 }
 grid.setAttribute('color',new BufferAttribute(colors,3))
 return grid.rotateZ(-side*tilt).translate(side*x,y,z)
}
function skin(root,tone=0xffe8d3,{villager,customSkin,male,freckles,shape:{rows,contour,noseY}}){
 const material=new MeshStandardMaterial({vertexColors:true,roughness:.69,emissive:0x9b705b})
 // Scale the warm fill with the complexion, including in dim interiors.
 const tint=new Color(tone),warm=new Color(0xf89876),shadow=new Color(0xb45850)
 const glow=customSkin?tint.r:1
 if(customSkin)material.emissive.multiply(tint)
 if(freckles)material.defines={FRECKLES:1}
 material.onBeforeCompile=shader=>{
  shader.uniforms.blushScale={value:(.21+.79*glow)*(male?.72:1)}
  shader.vertexShader='varying vec2 cheekUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   cheekUV=uv;
   cheekUV.x+=10.*smoothstep(-.17,-.1,position.z);
  `)
  shader.fragmentShader='uniform float blushScale; varying vec2 cheekUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float radius=length(cheekUV);
   float edge=max(.036,fwidth(radius));
   float blush=1.-smoothstep(.12,1.67+edge,radius);
   outgoingLight=mix(outgoingLight,vec3(1.12,.14,.19)*blushScale,.46*blush*blushScale);
   #ifdef FRECKLES
    vec2 p=cheekUV*vec2(1.8,1.);
    float spot=min(length(p-vec2(-.58,-.45)),min(length(p-vec2(.11,-.79)),length(p-vec2(.75,-.27))));
    outgoingLight*=.57+.43*smoothstep(.075,.148+edge,spot);
   #endif
   #include <opaque_fragment>
  `)
 }
 const geo=new PlaneGeometry(1,1,128,sections)
 const p=geo.attributes.position,colors=new Float32Array(3*p.count)
 if(customSkin){
  warm.multiply(tint)
  shadow.multiply(tint)
 }
 const jaw=[],cheek=[]
 rows.forEach(([y,w,d,z0],j)=>{
  for(let k=0;k<=128;k++){
   const a=2*PI*(k/128-.5),x=w*sin(a),u=abs(x),front=max(0,cos(a))
   const z=z0-d*cos(a)+contour(x,y)*smoothstep(front,.1,.5)
   const index=j*129+k
   p.setXYZ(index,x,y,z)
   // Interpolate local cheek coordinates before shading to keep the
   // painted edges smooth as the cheek lifts and the jaw opens.
   geo.attributes.uv.setXY(index,(u-.222)/.081,(y+(male?.201:.174)+.105*(u-.222))/.045)
   const cheekGlow=bell((u-.23)/.116)*bell((y+(male?.199:.17))/.074)*front
   const nose=bell(x/.035)*bell((y-noseY+.014)/.022)*front
   const lid=bell((u-.168)/.112)*bell((y-.06)/.059)*front
   const c=tint.clone().lerp(warm,templeWarmth*(1-front)+.22*cheekGlow+.30*nose)
   c.lerp(shadow,.23*lid+.36*smoothstep(y,.065,.24)+.31*(1-smoothstep(y,-.37,-.294)))
   c.lerp(warm,.09*cheekGlow)
   const tip=bell((x-.006)/.013)*bell((y-noseY-.008)/.006)*front
   c.g+=.41*tip*glow
   c.b+=.43*tip*glow
   c.toArray(colors,3*index)
   jaw.push(0,-.018*(1-smoothstep(y,-.36,-.19)),.009*front*(1-smoothstep(y,-.34,-.22)))
   cheek.push(0,.005*cheekGlow,-.006*cheekGlow)
  }
 })
 geo.setAttribute('color',new BufferAttribute(colors,3))
 geo.computeVertexNormals()
 const grids=[geo,ear(-1,villager,male,tint,warm),ear(1,villager,male,tint,warm)]
 const surface=mergeGeometries(grids)
 surface.boundingSphere=new Sphere(undefined,.8)
 surface.morphTargetsRelative=true
 surface.morphAttributes.position=[jaw,cheek].map(delta=>{
  // Only the face moves with speech. Leave both ears at rest.
  const values=new Float32Array(surface.attributes.position.count*3)
  values.set(delta)
  return new BufferAttribute(values,3)
 })
 const mesh=new Mesh(surface,material)
 mesh.name='Facial skin'
 root.add(mesh)
 if(villager)distantSkin(mesh,grids)
 mesh.castShadow=mesh.receiveShadow=true
 return f=>{
  mesh.morphTargetInfluences[0]=f.part
  mesh.morphTargetInfluences[1]=max(f.joy,f.hurt)
 }
}

const vertexShader=`
 #ifdef IRIS_COORDINATES
 attribute vec2 iris;
 #endif
 varying vec3 pt;
 varying vec2 st;
 void main(){
  #ifdef IRIS_COORDINATES
  pt=vec3(iris,0.);
  #else
  pt=position;
  #endif
  st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`

// Iris coordinates stay fixed as the lid slides over the cornea. A separate
// light reflection crosses the moving pupil and the lower pool of colour.
export function cornea(side,coordinates=false,irisColor=new Color(.13,.285,.53)){
 return new ShaderMaterial({
  side:DoubleSide,uniforms:{irisColor:{value:irisColor},sideSign:{value:side},gaze:{value:new Vector2()},dilation:{value:1}},
  defines:coordinates?{IRIS_COORDINATES:1}:{PUPIL_RADIUS:.31},vertexShader,
  fragmentShader:`
   varying vec3 pt;
   varying vec2 st;
   uniform float sideSign,dilation;
   uniform vec3 irisColor;
   uniform vec2 gaze;
   float disc(float d,float r){
    float aa=max(.004,fwidth(d)*.57);
    return 1.-smoothstep(r-aa,r+aa,d);
   }
   void main(){
    #ifdef IRIS_COORDINATES
    // Dragon eyes fill the lid, graduating from plum into a peach glow.
    vec2 q=pt.xy+vec2(gaze.x,-gaze.y);
    float lit=smoothstep(-.73,1.04,-q.y-.17*q.x*q.x);
    vec3 color=mix(vec3(.022,.006,.045),vec3(1.03,.091,.24),pow(lit,1.67));
    color=mix(color,vec3(1.2,.43,.22),smoothstep(.45,.98,lit));
    float pupil=length((q-vec2(0.,.21))*vec2(1.,.78));
    color=mix(color,vec3(.018,.002,.025),.29*disc(pupil,.45*dilation));
    vec2 reflected=pt.xy+.53*vec2(gaze.x,-gaze.y);
    vec2 spot=reflected-vec2(-.315*sideSign,.433);
    spot.y+=spot.x*sideSign*.36;
    float halo=length(spot*vec2(.84,1.24));
    color+=vec3(.31,.09,.18)*exp(-halo*5.);
    color=mix(color,vec3(1.55,1.46,1.4),disc(halo,.245));
    color+=vec3(.77,.42,.56)*disc(length(reflected-vec2(.41*sideSign,.12)),.056);
    color+=vec3(.57,.24,.17)*disc(length(reflected+vec2(.47*sideSign,.47)),.038);
    #elif defined MALE_EYES
    // A dark upper reflection, a bright crescent below the pupil and
    // two tapered reflections across the rim of the iris.
    vec2 q=(pt.xy-vec2(.169*sideSign,-.079))/vec2(.086,.099)+vec2(gaze.x,-gaze.y);
    float r=length(q);
    vec2 reflected=q-vec2(gaze.x,-gaze.y)*.32;
    vec3 ink=vec3(.006,.003,.004);
    float pool=length(q-vec2(0.,.19));
    float lit=smoothstep(.41,.96,pool)*(1.-smoothstep(.78,.986,r));
    vec3 iris=irisColor*(.1+.94*lit)+vec3(.36,.32,.145)*pow(lit,3.);
    iris+=.16*irisColor*exp(-pow(abs(r-.8)*13.,2.))*lit;
    iris=mix(iris,ink,disc(length((q-vec2(0.,.115))*vec2(1.,.79)),.367*dilation));
    float shade=reflected.y-.035+.104*reflected.x*reflected.x;
    iris=mix(iris,ink+irisColor*.013,smoothstep(-.036,.005,shade));
    iris=mix(iris,ink,smoothstep(.86,.995,r));
    vec3 white=mix(vec3(1.,.979,.946),vec3(.45,.38,.43),smoothstep(.42,.82,st.y));
    vec3 color=mix(white,iris,disc(r,1.));
    vec2 spot=reflected-vec2(.46,.38);
    spot.y-=.22*spot.x;
    color=mix(color,vec3(1.13,1.09,1.05),disc(length(spot*vec2(.79,1.27)),.14));
    vec2 glint=vec2(abs(reflected.x),reflected.y)-vec2(.61,-.595);
    glint.y+=glint.x*.81;
    float arc=length(glint*vec2(.85,2.1))-.28*glint.x;
    color=mix(color,vec3(1.07),disc(arc,.159));
    #else
    // The upper lid shades the iris. Let the lower half pick up soft skylight.
    vec2 q=(pt.xy-vec2(.17*sideSign,-.069))/vec2(.073,.093)+vec2(gaze.x,-gaze.y);
    // Flatten the bottom of the iris slightly, leaving a fine ink edge.
    float r=length(q)+.065*smoothstep(.75,1.,-q.y);
    // A shadow from the upper lid crosses the pupil. Reflections move
    // less than the iris itself when the character changes her gaze.
    vec3 ink=vec3(.017,.013,.054);
    vec3 tint=mix(irisColor,vec3(.22,.31,.57),.11);
    float light=1.-smoothstep(-.68,.56,q.y);
    vec3 iris=mix(ink,tint,.07+.73*light);
    vec2 reflected=q-vec2(gaze.x,-gaze.y)*.32;
    float sky=reflected.y-.18*reflected.x+.075*reflected.x*reflected.x;
    iris+=vec3(.083,.092,.16)*smoothstep(.38,.44,sky)*(1.-smoothstep(.52,.98,sky));
    float pool=-q.y-.79*q.x*q.x;
    iris+=vec3(.1,.18,.22)*smoothstep(.18,.81,pool);
    iris=mix(iris,tint*.52+vec3(.39,.46,.49),.81*smoothstep(.66,.79,pool));
    iris=mix(iris,ink,smoothstep(.84,.995,r)*(.83-.51*light));
    float pupil=length((q-vec2(0.,.025))*vec2(1.,.79))/dilation;
    iris*=1.-disc(pupil,PUPIL_RADIUS);
    float mask=disc(r,1.);
    vec3 white=mix(vec3(.99,.94,.9),vec3(.51,.36,.44),smoothstep(.57,1.,st.y));
    vec3 color=mix(white,iris,mask);
    float halo=length((reflected-vec2(.15,.65))*vec2(.91,1.));
    color+=vec3(.21,.26,.33)*exp(-halo*6.);
    color=mix(color,vec3(1.,1.03,1.12),disc(halo,.122));
    vec2 glint=reflected-vec2(.69,-.54);
    glint.y-=glint.x*.52;
    color+=vec3(1.02,1.05,1.1)*disc(length(glint*vec2(.89,1.32)),.145);
    color+=vec3(.69,.81,.92)*disc(length(reflected+vec2(.65,.28)),.045);
    color+=vec3(.28,.36,.44)*disc(length(reflected+vec2(.37,.55)),.032);
    #endif
    gl_FragColor=vec4(color,1.);
    #if !defined(IRIS_COORDINATES) && !defined(MALE_EYES)
    // Let the white fade into the cheek and the inner corner.
    gl_FragColor.a=max(mask,.9*smoothstep(0.,.34,st.y)*smoothstep(.02,.41,st.x));
    #endif
    #include <colorspace_fragment>
   }`
 })
}

// Thin tapered ribbons follow the motion of the upper lid, lash tips and brow.
function stroke(root,mat,steps=36){
 const mesh=patch(root,steps,1,mat)
 const p=mesh.geometry.attributes.position
 return (sample,visible=true)=>{
  mesh.visible=visible
  if(!visible)return
  let lastX,lastY,lastZ,lastWidth
  for(let i=0;i<=steps;i++){
   const [x,y,z,w]=sample(i/steps)
   const dx=x-lastX,dy=y-lastY
   if(i){
    const scale=1/Math.hypot(dx,dy)
    const vertex=(k,cx,cy,cz,r)=>{
     p.setXYZ(k,cx-dy*scale*r,cy+dx*scale*r,cz)
     p.setXYZ(k+steps+1,cx+dy*scale*r,cy-dx*scale*r,cz)
    }
    if(i===1)vertex(0,lastX,lastY,lastZ,lastWidth)
    vertex(i,x,y,z,w)
   }
   lastX=x;lastY=y;lastZ=z;lastWidth=w
  }
  p.needsUpdate=true
 }
}

// Precompute the two lash silhouettes along the same eyelid curve.
// A smooth lash follows the arch without the high crest or outer flicks.
const eyeColumns=56
const wingedLashes=Array.from({length:eyeColumns+1},(_,i)=>{
 const t=i/eyeColumns,arc=sin(PI*t)
 const peak=(at,width)=>max(0,1-abs(t-at)/width)
 const crest=peak(.518,.036),wing=peak(.839,.161),tip=peak(.804,.027)
 const reach=.048*wing+.009*tip
 const rise=(.03+.021*t)*arc+.01*wing+.009*tip+.011*crest
 return {u:-cos(t*PI),arc,reach,rise}
})

const smoothLashes=wingedLashes.map(({u,arc})=>({
 u,arc,reach:0,rise:(.023+.005*u)*arc**.67
}))

function eye(root,s,ink,brow,crease,irisColor,{older,male,shape:{depth}}){
 const lashProfile=male?smoothLashes:wingedLashes
 if(older){
  for(const j of [0,1])stroke(root,crease,12)(t=>{
   const x=s*(.274+.054*t),y=-.121-.022*j+(.017-.018*j)*t*t
   return [x,y,depth(x,y)-.004,.0035*sin(PI*t)]
  })
 }
 const cols=eyeColumns,lines=26,center=male?.17:.166,radius=male?.105:.102
 const eye=patch(root,cols,lines,cornea(s,false,irisColor))
 if(male)eye.material.defines.MALE_EYES=1
 eye.material.transparent=true
 eye.material.depthWrite=false
 eye.material.forceSinglePass=true
 const positions=eye.geometry.attributes.position
 const arch=stroke(root,brow),fold=stroke(root,crease)
 const pinch=stroke(root,ink,20)
 const rim=male?stroke(root,ink):null
 const lashes=patch(root,cols,3,ink).geometry.attributes.position
 let blink,resolve,hurt,joy,alarm,curious
 return f=>{
  const shut=f.shut
  const open=1-shut
  const squeeze=f.resolve*.33+f.hurt*.45+f.joy*.035
  const wide=.105*f.alarm-.035*f.curious
  const closedLash=(male?.02:.017)+.01*f.hurt
  function edge(u,top){
   const arc=sqrt(max(0,1-u*u))
   // A high inner corner, an arch over the pupil and a lower outer corner.
   // Both edges share the same seam so the opening collapses on a blink.
   const seam=mix(-.063+.006*u+(-.017+.048*f.joy)*arc,-.064+.036*u+.008*arc,f.hurt)
   // Apply the same expression to each resting lid shape.
   const corner=male?-.074-.004*u:-.056-.021*u
   const upper=(male?.082+.006*u:.075+.017*u)+.075*(wide-squeeze)+.025*f.resolve*u
   const lower=(male?-.098+.004*u:-.102+.022*u)+.008*f.joy-.01*f.alarm
   const offset=top?upper*arc**(male?.81:1.14):lower*arc**(male?.46:.84)
   return mix(seam,corner+offset,open)
  }
  function surface(x,y){
   const u=(s*x-center)/radius,v=(y+.069)/.111
   return depth(x,y)-.005-.023*max(0,1-u*u-v*v)
  }
  eye.visible=open>.021
  eye.material.uniforms.gaze.value.set(.30*f.lookX,.245*f.lookY)
  eye.material.uniforms.dilation.value=1+.078*f.joy-.089*f.alarm
  // Gaze is a shader uniform. Only reshape the cornea and lashes when
  // an actual change to the lids or brows requires new vertex positions.
  if(blink===shut&&resolve===f.resolve&&hurt===f.hurt&&
   joy===f.joy&&alarm===f.alarm&&curious===f.curious)return
  blink=shut;resolve=f.resolve;hurt=f.hurt
  joy=f.joy;alarm=f.alarm;curious=f.curious
  for(let i=0;i<=cols;i++){
   const {u,arc,reach,rise}=lashProfile[i]
   const x=s*(center+radius*u),hi=edge(u,true),lo=edge(u,false)
   if(eye.visible){
    for(let j=0;j<=lines;j++){
     const y=mix(hi,lo,j/lines)
     positions.setXYZ(j*(cols+1)+i,x,y,surface(x,y))
    }
   }
   // Follow the curvature of the cheek, even across the widest part.
   for(let j=0;j<=3;j++){
    const v=j/3,lx=x+s*reach*v*(.45+.55*open)
    const ly=hi-.002*arc+v*mix(closedLash*arc,rise,open)
    lashes.setXYZ(j*(cols+1)+i,lx,ly,surface(lx,ly)-.005)
   }
  }
  positions.needsUpdate=eye.visible
  lashes.needsUpdate=true
  if(rim)rim(t=>{
   const u=-cos(PI*t),x=s*(center+radius*u),y=edge(u,false)
   return [x,y,surface(x,y)-.004,.0033*sin(PI*t)**.55*open]
  },eye.visible)
  // The cheek pushes up against a tightly shut lid during a wince.
  pinch(t=>{
   const u=-.76+1.57*t,x=s*(center+radius*u)
   const y=edge(-.76,false)-.035*t+.008*sin(PI*t)
   return [x,y,surface(x,y)-.011,.008*sin(PI*t)**.6*smoothstep(shut,.7,1)*f.hurt]
  },shut>.7&&f.hurt>0)
  fold(t=>{
   const u=1.13*t-.93,x=s*(center+radius*u)
   const gap=male?.023+.012*t:.034+.02*t
   const y=edge(u,true)+mix(gap,.006+.02*t,shut)
   return [x,y,depth(x,y)-.004,.0026*sin(PI*t)]
  })
  arch(t=>{
   const x=s*((male?.059+.208*t:.072+.174*t)-.021*f.hurt*(1-t))
   const base=(older?.121:male?.078:.109)+.022*sin(PI*(t+.04))+.006*t
   const y=base+.026*f.alarm
     +(.051*f.resolve-.02*f.alarm)*(t-.78)-.013*shut+f.hurt*(.024-.092*t-.023*sin(PI*t))
   const weight=male?((older?.019:.014)+.004*f.hurt)*(1.32-.96*t):(.005+.004*f.hurt)*(1.2-.52*t)
   return [x,y,depth(x,y)-(male?.008:.007),.0006+weight*sin(PI*t)**.64]
  })
 }
}

function mouth(root,{depth,noseY},tone=0xffe8d3){
 const cols=44,lines=16
 const mat=new ShaderMaterial({
  side:DoubleSide,uniforms:{open:{value:0},joy:{value:0},hurt:{value:0}},vertexShader,
  fragmentShader:`
   varying vec2 st;
   uniform float open,joy,hurt;
   void main(){
    float x=2.*st.x-1.,y=1.-st.y;
    float tongue=smoothstep(.42-.23*joy,.46-.23*joy,y-.27*x*x+.02*x);
    vec3 interior=mix(vec3(.29,.002,.011),vec3(.49,.016,.054),y);
    vec3 lip=mix(vec3(.61,.003,.032),vec3(1.05,.051,.11),y);
    vec3 color=mix(interior,lip,tongue);
    float teeth=1.-smoothstep(.46,.53,y+.22*x*x-.07*x);
    color=mix(color,mix(interior,vec3(1.,.87,.8),teeth),hurt);
    float border=smoothstep(.0,.095,min(y,1.-y))*smoothstep(.0,.15,1.-abs(x));
    gl_FragColor=vec4(mix(vec3(.148,.019,.03),color,open*border),1.);
    #include <colorspace_fragment>
   }`
 })
 const lips=patch(root,cols,lines,mat)
 const p=lips.geometry.attributes.position
 const highlight=stroke(root,new MeshBasicMaterial({color:new Color(0xffccaa).multiplyScalar(new Color(tone).r),side:DoubleSide}),16)
 return f=>{
  const {part,smile,width}=f
  const h=.005+(.111+.029*f.joy)*part
  const y0=noseY-.078+.025*part-.006*smile
  mat.uniforms.open.value=smoothstep(part,0,.19)
  mat.uniforms.joy.value=f.joy
  mat.uniforms.hurt.value=f.hurt
  const join=u=>y0+.032*smile*u*u+.007*f.hurt*sin(4*u)
  function z(x,y){
   return depth(x,y+.018*part*(1-smoothstep(y,-.376,-.19)))-.0045
  }
  for(let i=0;i<=cols;i++){
   const u=i/cols*2-1,x=width*u
   const taper=max(0,1-u*u)**mix(.83,.53,max(f.alarm,f.joy))
   const top=join(u)+(.002+.012*part+.012*f.alarm+.054*f.joy)*taper
   const bottom=join(u)-h*taper
   for(let j=0;j<=lines;j++){
    const y=mix(top,bottom,j/lines)
    p.setXYZ(j*(cols+1)+i,x,y,z(x,y))
   }
  }
  p.needsUpdate=true
  highlight(t=>{
   const x=(t-.31)*.031,y=y0-h-.009+.003*t*t
   return [x,y,z(x,y),.0017*sin(PI*t)]
  })
 }
}

export function createFace(head,scale,tone,irisColor,features={}){
 const {older,male}=features
 const shape=male?angular:rounded
 const root=new Group()
 root.scale.setScalar(scale)
 head.add(root)
 const matte=color=>new MeshBasicMaterial({color,side:DoubleSide})
 const model={...features,shape}
 const colors=[matte(male?0x190e18:0x372433),matte(older?0x554c59:male?0x281824:0x56222a),
  matte(older?0x964e3d:0xc36c63),irisColor,model]
 const parts=[skin(root,tone,model),eye(root,-1,...colors),eye(root,1,...colors),
  mouth(root,shape,features.customSkin?tone:undefined)]
 function animate(face){for(const update of parts)update(face)}
 animate.dispose=()=>{
  const materials=new Set()
  root.traverse(m=>{if(m.material)materials.add(m.material)})
  for(const material of materials)material.dispose()
 }
 return animate
}
