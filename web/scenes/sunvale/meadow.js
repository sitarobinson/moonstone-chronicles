import {
 AdditiveBlending,Color,DoubleSide,Float32BufferAttribute,FrontSide,Group,
 InstancedBufferAttribute,InstancedBufferGeometry,Mesh,NormalBlending,ShaderMaterial
} from 'three'
import {height} from '../../gameplay/sites.js'

// A folded petal, a butterfly and a soft sun mote. The instance seeds never
// change. All motion follows adventure time so the journal freezes the breeze.
function model(build) {
  const pos=[],colors=[],indices=[]
  function vertex(x,y,z,tint){
    pos.push(x,y,z)
    colors.push(...new Color(tint))
    return pos.length/3-1
  }
  build(vertex,(...ids)=>indices.push(...ids))
  const g=new InstancedBufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  return g
}

function petal(vertex,tri){
  const root=vertex(0,-.038,0,0xf66489)
  for(const side of [-1,1]){
    const k=vertex(side*.023,-.005,.008,0xff98aa)
    vertex(side*.026,.026,.003,0xffb8c6)
    vertex(side*.012,.042,-.004,0xffe8dd)
    vertex(0,.032,-.007,0xffdfd5)
    vertex(0,.001,-.009,0xffb1c0)
    tri(root,k,k+4,k,k+1,k+4,k+1,k+2,k+4,k+2,k+3,k+4)
  }
}

function butterfly(vertex,tri){
  // A border of dark scales frames both pairs of wings. Shape points are
  // centimeters from the body, with the antennae toward local -Z.
  for(const s of [-1,1]){
    const point=(x,z,c,y=.001*x)=>vertex(s*x*.01,y,z*.01,c)
    function wing(center,outline,root,tip){
      const [x,z]=center
      const a=point(x,z,root)
      for(const [u,v] of outline){
        point(u,v,0x242247)
        point(x*.14+.86*u,z*.14+.86*v,tip)
      }
      for(let i=0;i<outline.length;i++){
        const j=a+1+i*2,k=a+1+(i+1)%outline.length*2
        tri(a,j+1,k+1,j,k,j+1,k,k+1,j+1)
      }
    }
    wing([4.4,2.7],[[0,.1],[8.4,.3],[9.2,3.9],[7.3,5.7],[6.8,7.7],[5.7,6.2],[3.1,6.4],[.1,2.4]],0x269adf,0x7065ff)
    wing([4.6,-1.8],[[0,-1.8],[4,-5.1],[10.6,-7.1],[12,-6.7],[11.2,-2.2],[9.1,.4],[3,1.9],[0,1]],0x178ee6,0x78fff7)
    for(const [u,v] of [[10.6,-5.7],[10,-3.6],[7.6,3.9]]){
      const j=point(u-.71,v,0xffffce,.014)
      point(u,v-.67,0xffffff,.014)
      point(u+.71,v,0xffffce,.014)
      point(u,v+.67,0xffffce,.014)
      tri(j,j+1,j+2,j,j+2,j+3)
    }
    const k=point(0,-3,0x1c253f,.003)
    point(.74,-1.3,0x2c2667,.004)
    point(0,4.14,0x231936,.004)
    point(1.62,-5.56,0x262344,.006)
    tri(k,k+1,k+2,k,k+1,k+3)
  }
}

function mote(vertex,tri){
  for(const x of [-1,1])for(const y of [-1,1])vertex(x,y,0,0xffe7a8)
  tri(0,2,1,1,2,3)
}

const vertexShader=`
  uniform float time,night;
  attribute vec4 seed;
  attribute vec3 color;
  varying vec3 tint;
  varying vec2 disc;
  varying float alpha;
  mat2 turn(float a){
    return mat2(cos(a),sin(a),-sin(a),cos(a));
  }
  void main(){
    float i=seed.w;
    vec3 p=seed.xyz;
    vec3 local=position;
    float phase=2.17*i;
    tint=color;
    alpha=1.;
    disc=position.xy;
    #ifdef PETAL
      float u=fract(time*(.077+.012*mod(i,4.))+i*.618034);
      float a=time*2.19+17.*i;
      p+=vec3(11.46*u+.76*sin(a),-5.95*u+.18*sin(a),3.*u+.78*cos(a*.5));
      local.xy=turn(phase+time*1.57)*local.xy;
      local.yz=turn(a*.79)*local.yz;
      local.xz=turn(1.02*sin(a*.58))*local.xz;
      local*=min(1.,16.*u*(1.-u))*(.97+.32*cos(i));
      tint*=1.04+.23*cos(a);
      local*=1.-smoothstep(.12,.92,night);
      tint*=mix(vec3(1.),vec3(.38,.42,.77),night);
    #endif
    #ifdef BUTTERFLY
      float a=time*(1.24+.19*cos(i))+phase;
      float b=time*2.23+i;
      p+=vec3(.54*sin(a),.26*sin(b)+.078*sin(b*2.7),.35*cos(a));
      float beat=.34+.94*sin(time*(37.+2.*cos(i))+i*2.);
      if(abs(local.x)>.017) local.xy=turn(sign(local.x)*beat)*local.xy;
      local.yz=turn(.34*cos(b))*local.yz;
      local.xz=turn(-a+1.5708)*local.xz;
      local*=1.+.14*cos(i);
      tint*=1.03+.36*cos(beat+a);
      float settle=smoothstep(.06,.7,night);
      p.y-=.5*settle;
      local*=1.-settle;
    #endif
    #ifdef POLLEN
      p+=vec3(.66*sin(phase+time*.65),.38*cos(phase+time*.78),.29*cos(phase+time*.58));
    #endif
    #ifdef FIREFLY
      // Slow loops at flower height, each with its own drift and pulse.
      float a=phase+time*(.57+.22*cos(i));
      float b=time*.93+phase*1.79;
      p+=vec3(.47*sin(a)+.12*cos(b),.19*sin(b)+.08*cos(a*2.1),.38*cos(a*1.37));
    #endif
    vec4 mv=viewMatrix*vec4(p,1.);
    float fade=smoothstep(1.25,3.85,-mv.z)*(1.-smoothstep(18.,36.,-mv.z));
    #ifdef POLLEN
      mv.xy+=local.xy*(.034+.012*sin(phase));
      alpha=fade*(.16+.89*pow(.5+.5*sin(phase+time*1.85),4.));
      alpha*=1.-smoothstep(.04,.83,night);
    #elif defined(FIREFLY)
      float beat=phase+time*(1.63+.49*sin(i))+.35*sin(b);
      float pulse=pow(.5+.5*sin(beat),4.);
      tint=vec3(1.82,1.02+.22*cos(i),.19+.16*pulse);
      mv.xy+=local.xy*(.124+.023*sin(i)+.019*pulse);
      alpha=fade*smoothstep(.26,.92,night)*(.024+.96*pulse);
    #else
      mv.xyz+=mat3(viewMatrix)*local*fade;
    #endif
    gl_Position=projectionMatrix*mv;
  }
`

const fragmentShader=`
  varying vec3 tint;
  varying float alpha;
  varying vec2 disc;
  void main(){
    float opacity=alpha;
    #ifdef POLLEN
      float d=dot(disc,disc);
      opacity*=.92*exp(-24.*d)+.22*exp(-4.1*d);
    #elif defined(FIREFLY)
      float d=dot(disc,disc);
      opacity*=.94*exp(-136.*d)+.23*exp(-21.*d)+.09*exp(-4.6*d);
    #endif
    gl_FragColor=vec4(tint,opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createMeadow(scene){
  const breeze=new Group(), time={value:0}, dusk={value:0}
  function scatter(kind,build,seeds){
    const geometry=model(build)
    geometry.instanceCount=seeds.length/4
    geometry.setAttribute('seed',new InstancedBufferAttribute(new Float32Array(seeds),4))
    const glow=kind==='POLLEN'||kind==='FIREFLY'
    const material=new ShaderMaterial({
      defines:{[kind]:1},uniforms:{time,night:dusk},vertexShader,fragmentShader,
      side:glow?FrontSide:DoubleSide,transparent:glow,depthWrite:!glow,
      blending:glow?AdditiveBlending:NormalBlending
    })
    const batch=new Mesh(geometry,material)
    batch.frustumCulled=false
    breeze.add(batch)
    return batch
  }

  const blooms=[],beds=[],dust=[],lights=[]
  for(let i=0;i<104;i++){
    const x=-11+1.85*Math.cos(i*2.31),z=14+2.72*Math.sin(i*1.54)
    blooms.push(x,height(x+11.46,z+3)+6.13,z,i)
  }
  for(const [x,z] of [[-3.45,18.8],[3.2,17],[-2.76,8.4],[4.92,10.5],[.48,-3.1],[-6.9,-7.55],
    [10.4,11.7],[-7.46,12.87],[12.2,-4],[-9.43,-10.2],[-5.68,1.25],[5.31,-2.6]]){
    beds.push(x,height(x,z)+.96,z,beds.length/4)
    // The fireflies visit the same patches as the daytime butterflies.
    for(let j=0;j<7;j++){
      const i=lights.length/4,a=i*2.4,r=.35+.13*j
      const u=x+r*Math.cos(a),v=z+r*Math.sin(a)
      lights.push(u,height(u,v)+1.08+.32*Math.sin(i*1.3),v,i)
    }
  }
  const fraction=x=>x-Math.floor(x)
  for(let i=0;i<225;i++){
    const x=22*fraction(i*.618034)-11,z=38*fraction(i*.414214)-15
    dust.push(x,height(x,z)+.59+3.87*fraction(i*.732051),z,i)
  }
  const petals=scatter('PETAL',petal,blooms)
  const butterflies=scatter('BUTTERFLY',butterfly,beds)
  const pollen=scatter('POLLEN',mote,dust)
  const fireflies=scatter('FIREFLY',mote,lights)
  scene.add(breeze)
  return (game,dt,night=0)=>{
    breeze.visible=!(game.room>=0)
    time.value=game.t
    dusk.value=night
    petals.visible=night<.92
    butterflies.visible=night<.7
    pollen.visible=night<.83
    fireflies.visible=night>.26
  }
}
