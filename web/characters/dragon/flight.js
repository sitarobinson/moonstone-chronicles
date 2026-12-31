import {
 AdditiveBlending,DoubleSide,Euler,Group,InstancedBufferAttribute,InstancedBufferGeometry,
 MathUtils,Mesh,MeshPhysicalMaterial,MeshStandardMaterial,NormalBlending,
 PlaneGeometry,PointLight,Quaternion,RingGeometry,ShaderMaterial,Vector3
} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dragon,wings,tail,breathOrigin} from '../../rigs/dragon.js'
import {dragonFace} from './dragonFace.js'
import {sculptDragon,bindTail} from './dragonModel.js'
import {height} from '../../gameplay/sites.js'
import {touchdown,liftoff,positionAt,courseTime,coursePoint,loopAngle,circuit,jawOpen,warningLead,breathLength} from '../../gameplay/patrol.js'

const {PI,sin,cos}=Math
const Vec=Vector3
const vertexColors=true,side=DoubleSide

function rig(scene){
  const {frills,feet,arms,tailParts}=sculptDragon()
  const hide=new MeshPhysicalMaterial({vertexColors,side,roughness:.74,clearcoat:.05,clearcoatRoughness:.55,emissive:0x502e35})
  const membrane=new MeshStandardMaterial({vertexColors,side,roughness:.61,emissive:0x822d53})
  // Keep each pivot intact, baking the scales, horns and claws into its
  // local space. Omit UVs so the spline lofts and ellipsoids can share buffers.
  for(const joint of [dragon,...frills,...feet,...arms,...wings,tailParts]){
    const pieces=[]
    for(const child of [...joint.children]){
      if(!child.isMesh)continue
      child.updateMatrix()
      const geo=child.geometry
      geo.deleteAttribute('uv')
      geo.applyMatrix4(child.matrix)
      pieces.push(geo)
      joint.remove(child)
    }
    const geo=mergeGeometries(pieces)
    const m=joint===tailParts?bindTail(geo,hide):new Mesh(geo,wings.includes(joint)?membrane:hide)
    m.castShadow=m.receiveShadow=true
    if(joint===tailParts)dragon.add(m)
    else joint.add(m)
    for(const part of pieces)part.dispose()
  }
  scene.add(dragon)
  return {express:dragonFace(dragon,frills),feet,arms}
}

// Offset each billboard in view space after locating it in world space. This
// keeps the spray round at every camera angle and scales with distance.
const jetVertex=`
  uniform vec3 mouth, impact;
  uniform float time, strength;
  attribute vec4 seed;
  varying vec2 v;
  varying float heat, opacity, phase;
  void main(){
    v=uv*2.-1.;
    phase=seed.x*31.+time*6.;
    vec3 delta=impact-mouth;
    vec3 axis=normalize(delta);
    vec3 right=normalize(cross(axis,abs(axis.z)>.99?vec3(0.,1.,0.):vec3(0.,0.,1.)));
    vec3 up=cross(right,axis);
    float u=fract(time*1.67+seed.x);
    float a=seed.y*6.28318+u*7.8+time*3.;
    float radius=(.082+u*.47)*(.958+.137*sin(20.*u-time*17.));
    vec3 p=mouth+delta*u;
    p.y+=.39*sin(u*3.14159);
    p+=radius*(.24+.83*seed.z)*(cos(a)*right+sin(a)*up);
    heat=1.-.85*seed.z-.26*u;
    opacity=strength;
    float size=radius*(1.47+.97*seed.w);
    #ifdef HALO
      size=radius*7.2+.87;
      opacity*=.047;
      if(seed.x==0.){
        p=mouth;
        size=2.7;
        opacity=strength*.8;
      }
    #endif
    #ifdef BURST
      u=fract(time*(1.03+seed.y*.41)+seed.x);
      float r=(.17+seed.z)*(.46+.84*u);
      p=impact+vec3(r*cos(phase-time*6.),u*(.97+seed.y*1.31),r*sin(phase-time*6.));
      size=(.94+seed.w*.73)*(1.-.84*u);
      opacity*=1.-smoothstep(.34,1.,u);
      heat=.92-.77*u;
    #endif
    #ifdef SPARK
      u=fract(time*(.62+seed.z*.49)+seed.x);
      float r=(.5+seed.w*1.92)*u;
      vec3 spread=vec3(cos(seed.y*6.28318),0.,sin(seed.y*6.28318));
      p=impact+spread*r+vec3(0.,(.48+seed.z)*4.*u*(1.68-u),0.);
      if(seed.y<.4){
        p=mouth+u*delta+right*1.6*u*cos(a)+up*1.6*u*sin(a);
      }
      opacity*=sin(3.14159*u);
      size=.024+.109*seed.w;
    #endif
    vec4 mv=viewMatrix*vec4(p,1.);
    mv.xy+=position.xy*size;
    gl_Position=projectionMatrix*mv;
  }
`
const jetFragment=`
  varying vec2 v;
  varying float heat, opacity, phase;
  void main(){
    float r=dot(v,v);
    if(r>1.) discard;
    #ifdef HALO
      vec3 color=vec3(1.35,.133,.004);
      float alpha=opacity*pow(1.-r,4.);
    #elif defined(SPARK)
      vec3 color=vec3(3.,1.45,.21);
      float alpha=opacity*(1.-r);
    #else
      float f=.073*sin(v.x*10.+v.y*4.+phase)+.081*sin(v.y*13.-phase);
      float b=clamp(heat+.32-r*.83+f,0.,1.);
      vec3 color=mix(vec3(1.17,.021,.001),vec3(1.65,.325,.01),smoothstep(.15,.64,b));
      color=mix(color,vec3(2.3,1.26,.12),smoothstep(.64,1.,b));
      float alpha=opacity*(1.-smoothstep(.12,.96,r+f));
    #endif
    gl_FragColor=vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function fire(scene){
  const uniforms={
    mouth:{value:new Vec()},impact:{value:new Vec()},strength:{value:0},time:{value:0}
  }
  const flames=new Group()
  const glow=new PointLight(0xff7a20,0,7,1.8)
  scene.add(flames,glow)
  const fract=x=>x-Math.floor(x)
  for(const [layer,count] of [['JET',198],['BURST',66],['HALO',38],['SPARK',134]]){
    const shape=new InstancedBufferGeometry().copy(new PlaneGeometry())
    shape.instanceCount=count
    const seeds=new Float32Array(count*4)
    for(let i=0;i<count;i++){
      seeds.set([i/count,fract(i*.618034),fract(i*.451231),fract(i*.267857)],i*4)
    }
    shape.setAttribute('seed',new InstancedBufferAttribute(seeds,4))
    const mat=new ShaderMaterial({
      uniforms,defines:{[layer]:1},vertexShader:jetVertex,fragmentShader:jetFragment,
      transparent:true,depthWrite:false,
      blending:layer==='JET'||layer==='BURST'?NormalBlending:AdditiveBlending
    })
    const mesh=new Mesh(shape,mat)
    mesh.frustumCulled=false
    mesh.renderOrder=2+flames.children.length
    flames.add(mesh)
  }
  let bright=0
  return (game,dt,target)=>{
    const on=game.fire&&!game.done
    bright=game.done?0:on?1:!dt?0:Math.max(0,bright-dt*5.5)
    flames.visible=bright>0
    uniforms.strength.value=bright
    uniforms.time.value=game.t
    uniforms.mouth.value.copy(breathOrigin).applyMatrix4(dragon.matrixWorld)
    // Let embers die where the jet landed even if the next aim already moved.
    if(on)uniforms.impact.value.copy(target)
    glow.position.copy(uniforms.impact.value)
    glow.position.y+=.81
    // The impact light has no shadow map. Keep it from lighting someone
    // through the wall when they dodge behind cover.
    glow.intensity=game.inCover?0:bright*(32+5*sin(game.t*27))
  }
}

function danger(scene){
  // Drape the attack radius over the grade of the road so it remains legible
  // uphill as well as downhill. Recalculate only when a target changes.
  const shape=new RingGeometry(.001,2.26,80,9).rotateX(-PI/2)
  const positions=shape.attributes.position
  const material=new ShaderMaterial({
    side,transparent:true,depthWrite:false,
    uniforms:{time:{value:0}},
    vertexShader:`
      varying vec2 offset;
      void main(){
        offset=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 offset;
      uniform float time;
      void main(){
        float r=length(offset);
        float pulse=.5+.5*sin(time*11.);
        float edge=1.-smoothstep(.042,.108,abs(2.15-r));
        float wave=1.-smoothstep(.013,.055,abs(2.1*fract(time*1.4)-r));
        float ticks=smoothstep(.38,.54,cos(atan(offset.y,offset.x)*20.));
        float inner=ticks*(1.-smoothstep(.052,.08,abs(1.93-r)));
        vec3 c=mix(vec3(1.5,.027,.002),vec3(2.,.66,.08),inner+wave*.72+edge*pulse*.55);
        float alpha=(.16+.16*pulse)*(1.-smoothstep(2.14,2.22,r))+edge+.57*wave+inner;
        gl_FragColor=vec4(c,min(alpha,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new Mesh(shape,material)
  mesh.visible=false
  mesh.frustumCulled=false
  scene.add(mesh)
  return ({warning,t,done},target)=>{
    if(warning&&!done){
      if(!mesh.visible||mesh.position.x!==target.x||mesh.position.z!==target.z){
        mesh.position.set(target.x,target.y-height(target.x,target.z)-.17,target.z)
        for(let i=0;i<positions.count;i++){
          positions.setY(i,.144+height(target.x+positions.getX(i),target.z+positions.getZ(i)))
        }
        positions.needsUpdate=true
      }
      material.uniforms.time.value=t
    }
    mesh.visible=warning&&!done
  }
}

export function createFlight(scene){
  const {express,feet,arms}=rig(scene)
  const sole=new Vec()
  const breathe=fire(scene),warn=danger(scene)
  const target=new Vec(),before=new Vec(),after=new Vec()
  const pose=new Euler(),rotation=new Quaternion()
  const {smoothstep,lerp,clamp}=MathUtils
  return (game,dt)=>{
    const {t}=game
    const aim=game.target??game.pos
    target.copy(aim)
    const p=dragon.position
    // A turn tilts the lift vector into the bend. Estimate curvature with
    // a short window ahead and behind to avoid snapping at spline knots.
    const clock=courseTime(t),phase=t%circuit,loop=loopAngle(t)
    positionAt(t,p)
    if(phase>11&&phase<17){
      // Use the upright course frame while the loop supplies its own pitch.
      coursePoint(clock,sole)
      coursePoint(clock-.56,before).sub(sole).negate()
      coursePoint(clock+.56,after).sub(sole)
    }else{
      positionAt(t-.56,before).sub(p).negate()
      positionAt(t+.56,after).sub(p)
    }
    const retreat=t-game.deflected
    const climb=smoothstep(retreat,0,1.28)*(1-smoothstep(retreat,1.28,4.9))
    const grounded=1-smoothstep(climb,0,.13)
    const settle=smoothstep(phase,touchdown-1.6,touchdown-.24)*(1-smoothstep(phase,liftoff,liftoff+1.25))
    const contact=grounded*smoothstep(phase,touchdown-.36,touchdown)*(1-smoothstep(phase,liftoff,liftoff+.32))
    const fold=grounded*smoothstep(phase,touchdown-.1,touchdown+.83)*(1-smoothstep(phase,liftoff-.8,liftoff))
    const turn=Math.atan2(before.z*after.x-before.x*after.z,before.x*after.x+before.z*after.z)
    const bank=clamp(Math.atan2(turn*after.length(),.56*.56*9.81),-.66,.66)
    const course=after.add(before)
    const age=t-game.attackAt
    const attack=game.done?0:smoothstep(age,-warningLead,-.13)*(1-smoothstep(age,1.24,breathLength))
    p.y+=7.2*climb
    const heading=lerp(Math.atan2(course.z,-course.x),1.16,settle)
    const delta=Math.atan2(target.z-p.z,p.x-target.x)-heading
    const yaw=heading+attack*Math.atan2(sin(delta),cos(delta))
    const pitch=clamp(-Math.atan2(course.y,Math.hypot(course.x,course.z)),-.5,.42)
    const dip=Math.atan2(p.y-target.y,Math.hypot(p.x-target.x,p.z-target.z))
    const beat=3.62*t+.43*sin(1.45*t)
    const effort=Math.max(attack,1-smoothstep(p.y,17,30),smoothstep(sin(t*1.16),.31,.91))
    const landingDip=.19*Math.exp(-(((phase-touchdown-.14)/.17)**2))
    const crouch=.23*Math.exp(-(((phase-liftoff+.19)/.21)**2))
    const squash=(landingDip+crouch)*.24
    dragon.scale.y=1-squash
    p.y+=.32*effort*sin(beat-.94)*(1-settle)+.023*fold*sin(4*t)-1.3*squash
    const pullUp=retreat>=0&&retreat<1.28?.69*sin(PI*retreat/1.28):0
    const roll=bank*(1-attack)+.049*sin(.94*t)+.5*climb
    const spin=2*PI*smoothstep(phase,5,7.6)
    const tuck=sin(spin*.5)**2
    const inverted=(1-cos(loop))*.5
    const tilt=lerp(pitch,Math.min(.69,dip*.78),attack)+.032*sin(beat)*effort
    pose.set(roll*(1-inverted)*(1-settle)+spin,yaw,tilt*(1-settle)-pullUp-loop,'YZX')
    dragon.quaternion.slerp(rotation.setFromEuler(pose),dt&&t>0?1-Math.exp(-9*dt):1)
    // Settle over the two hind feet on the slope. Tuck them back in
    // flight and bring the little forearms together during a roll.
    const airborne=1-settle
    if(contact){
      // Sample under the hips. The feet are further down the hill.
      sole.set(-1.15,0,0).applyQuaternion(dragon.quaternion).add(p)
      p.y+=contact*(height(sole.x,sole.z)+.074-height(p.x,p.z))
    }
    for(const foot of feet){
      sole.copy(foot.userData.sole).multiply(dragon.scale).applyQuaternion(dragon.quaternion).add(p)
      const offset=(height(sole.x,sole.z)-sole.y)/dragon.scale.y
      foot.position.set(.34*airborne,.16*airborne+contact*offset,0)
    }
    for(const arm of arms){
      const sign=Math.sign(arm.position.z)
      arm.rotation.z=.056*sin(t*3.3)+.112*fold-.308*attack-.137*airborne
      arm.rotation.y=sign*(.11*airborne-.22*tuck-.084*fold+.038*sin(beat))
    }
    const roar=jawOpen(game)
    express(t,roar,attack,climb)
    const brake=smoothstep(phase,touchdown-1.52,touchdown-.68)*(1-smoothstep(phase,liftoff+.48,liftoff+1.1))
    const stroke=smoothstep(phase,liftoff-.08,liftoff+.51)
    // Tuck the tips between the perimeter wall and the tree canopy.
    const narrow=smoothstep(phase,touchdown-2.1,touchdown-1.12)*(1-smoothstep(phase,liftoff+.44,liftoff+1.16))
    wings.forEach((w,i)=>{
      const sign=i?1:-1
      w.rotation.x=sign*(.118+(.07+.54*effort)*sin(beat)+.076*bank*sign)
      w.rotation.x=lerp(w.rotation.x,sign*.77,tuck)
      // Flare above the shoulder, then drive down only as the feet lift.
      w.rotation.x=lerp(w.rotation.x,sign*(-.45+.96*stroke),brake)
      w.rotation.x=lerp(w.rotation.x,sign*.063,fold)
      w.rotation.y=sign*(-.59*tuck+.119*(1-effort)+.092*cos(beat-.67)*effort)
      w.rotation.y=lerp(w.rotation.y,sign*.886,fold)
      w.scale.set(.84-.326*fold,.77-.352*fold,.79-.349*narrow)
    })
    tail.forEach((bone,i)=>{
      bone.rotation.y=.082*sin(2*t-.45*i)-.19*bank
      bone.rotation.z=-.11*inverted-.087+.019*i+.065*sin(2.2*t-.57*i)
      bone.rotation.y=lerp(bone.rotation.y,-.315+.023*sin(t*3-i*.55),settle)
      bone.rotation.z=lerp(bone.rotation.z,.015+.508*smoothstep(i,4,8)+.009*sin(2*t-i*.4),settle)
    })
    dragon.updateMatrixWorld()
    warn(game,target)
    breathe(game,dt,target)
    return yaw
  }
}
