import {
 CircleGeometry,DynamicDrawUsage,InstancedMesh,Mesh,MeshStandardMaterial,Object3D,SphereGeometry,Vector3
} from 'three'

// Shade in local metres so crossing a streaming boundary doesn't move the
// ripples. Keep the normal lighting, shadow, fog and day/night passes.
export function waterMaterial(time,{color=0xffffff,radius=0,open=false,spring=false}={}){
 const material=new MeshStandardMaterial({
  color,vertexColors:!radius,roughness:open?.28:.22,metalness:.035
 })
 const impacts=Array.from({length:4},()=>new Vector3(0,0,-1))
 const wake={value:0}
 material.userData={impacts,wake}
 material.name='Water'
 material.defines=open?{LAGOON:1}:radius?{BASIN:1,...(spring?{SPRING:1}:{})}:{}
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{waterTime:time,waterRadius:{value:radius},wake,impacts:{value:impacts}})
  const header=`uniform float waterTime;
   varying vec2 surfacePoint;
   #ifdef LAGOON
    varying float shore;
   #endif
  `
  shader.vertexShader=header+`
   #ifdef LAGOON
    attribute float bend;
   #endif
  `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   surfacePoint=position.xz;
   #ifdef LAGOON
    shore=bend;
    float swell=sin(dot(position.xz,vec2(.8,2.7))+waterTime*1.28)
     +.53*sin(dot(position.xz,vec2(2.3,-1.7))-waterTime*1.04);
    transformed.y+=.028*swell;
   #endif`)
  shader.fragmentShader=header+`
   uniform float waterRadius,wake;
   uniform vec3 impacts[4];
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float clockT=waterTime;
   vec2 q=surfacePoint;
   float strength=.36;
   #ifdef LAGOON
    q*=.44;
    strength=.84;
   #elif defined(BASIN)
    strength=.74;
   #endif
   vec2 drift=vec2(sin(q.y*3.3+clockT),cos(q.x*4.2-.75*clockT));
   vec2 p=q+.075*drift;
   vec3 phase=vec3(dot(p,vec2(3.2,8.3))+clockT*1.38,
                   dot(p,vec2(-7.1,5.7))-clockT*1.02,
                   dot(p,vec2(9.7,11.2))+clockT*1.76);
   vec3 waves=sin(phase);
   float crest=dot(waves,vec3(.44,.34,.22));
   vec2 slope=vec2(.38,-.87)*cos(phase.x)+vec2(-.64,-.49)*cos(phase.y)+.42*cos(phase.z);
   float foam=0.;
   float lightTrace=1.-smoothstep(.02,.27,abs(waves.x+.72*waves.y+.5*waves.z));
   diffuseColor.rgb*=.93+.18*crest;
   diffuseColor.rgb+=strength*vec3(.026,.19,.2)*lightTrace*(.55+.45*waves.y);
   #ifdef LAGOON
    float bank=shore+.082*crest+.026*waves.z;
    foam+=smoothstep(.68,.96,bank)*(.32+.35*waves.y+.27*waves.z);
    foam+=.21*(1.-smoothstep(.0,.09,abs(bank-.65)));
   #elif defined(BASIN)
    float r=length(q);
    vec2 outward=q/max(.001,r);
    float edge=r/waterRadius;
    diffuseColor.rgb*=1.-.53*smoothstep(.66,1.,edge);
    foam+=.26*smoothstep(.87,1.,edge+.02*crest);
    #ifdef SPRING
     float pulse=sin(19.*r-5.*clockT+1.14*crest);
     slope+=outward*pulse*(1.-edge);
     foam+=.29*smoothstep(.67,1.,pulse)*(1.-edge);
    #else
     float pulse=sin(26.*r-10.*clockT+1.55*crest+.62*drift.x);
     slope+=outward*pulse*wake*1.6;
     foam+=.47*smoothstep(.55,1.,pulse)*wake*(.65+.35*waves.x);
     for(int i=0;i<4;i++){
      vec3 hit=impacts[i];
      if(hit.z<0.)continue;
      vec2 delta=q-hit.xy;
      float dist=length(delta);
      float ring=dist-.52*hit.z;
      float weight=(1.-smoothstep(.0,.61,hit.z))*(1.-smoothstep(.0,.04,abs(ring)));
      foam+=.84*weight;
      slope+=delta/max(dist,.001)*weight*2.;
     }
    #endif
   #endif
   float spark=smoothstep(.72,1.,crest)*strength;
   #ifdef LAGOON
    spark*=.54;
   #endif
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,1.,1.),clamp(foam+spark*.6,0.,.87));
  `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*.17*strength);
  `).replace('#include <opaque_fragment>',`
   float glancing=1.-max(0.,dot(normal,normalize(vViewPosition)));
   float shine=strength*(.045+.47*pow(glancing,3.)+.052*crest)+.48*spark;
   outgoingLight+=vec3(.46,.84,1.)*max(0.,shine)*(.17+min(1.,length(outgoingLight)));
   #include <opaque_fragment>`)
 }
 return material
}

export function pool(root,time,x,y,z,radius,color,spring=false){
 const geometry=new CircleGeometry(radius,64).rotateX(-Math.PI/2)
 const water=new Mesh(geometry,waterMaterial(time,{color,radius,spring}))
 water.name=spring?'Spring water':'Well water'
 water.position.set(x,y,z)
 water.receiveShadow=true
 water.userData.ownsMaterial=true
 root.add(water)
 return water
}

// A bright rim and a pinprick reflection keep small beads readable against
// wood and foliage. Shared by the watering can, well, fountain and jets.
export const dropMaterial=new MeshStandardMaterial({
 color:0x68cbea,roughness:.14,emissive:0x13455b,transparent:true,opacity:.81,depthWrite:false
})
dropMaterial.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
  float gleam=smoothstep(.82,.99,dot(normal,vec3(-.37,.52,.77)));
  outgoingLight+=vec3(.59,.88,1.)*(rim*rim*.93+gleam*1.5);
  #include <opaque_fragment>`)
}

export function droplets(parent,capacity){
 const mesh=new InstancedMesh(new SphereGeometry(1,9,7),dropMaterial,capacity)
 mesh.name='Water droplets'
 mesh.instanceMatrix.setUsage(DynamicDrawUsage)
 mesh.frustumCulled=false
 mesh.visible=false
 parent.add(mesh)
 const pose=new Object3D()
 let n=0
 function drop(x,y,z,r,h=r){
  pose.position.set(x,y,z)
  pose.scale.set(r,h,r)
  pose.updateMatrix()
  mesh.setMatrixAt(n++,pose.matrix)
 }
 return draw=>{
  n=0
  draw(drop)
  mesh.visible=n>0
  mesh.count=n
  if(n)mesh.instanceMatrix.needsUpdate=true
 }
}

