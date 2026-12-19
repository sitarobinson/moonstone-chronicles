import {
 AdditiveBlending,ExtrudeGeometry,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,
 ShaderMaterial,Shape
} from 'three'
import {mesh,group,orb} from '../../world.js'

// Keep the open edge facing the camera as the crescent floats.
export function moonstone(root){
 const gem=group(root),shape=new Shape()
 shape.moveTo(.4,.84)
 shape.bezierCurveTo(-1.14,1.05,-1.14,-1.05,.4,-.84)
 shape.bezierCurveTo(-.46,-.55,-.46,.55,.4,.84)
 const geo=new ExtrudeGeometry(shape,{depth:.14,curveSegments:36,bevelSegments:5,bevelSize:.048,bevelThickness:.064})
 const face=new MeshStandardMaterial({color:0xb9ffff,emissive:0x509add,roughness:.18})
 const edge=new MeshStandardMaterial({color:0xffedac,emissive:0xa86a2c,roughness:.22})
 const crescent=new Mesh(geo,[face,edge])
 crescent.position.z=-.07
 gem.add(crescent)
 const star=new MeshBasicMaterial({color:0xfff7be})
 for(const [x,y,s] of [[.32,.14,.133],[.12,-.22,.043],[.58,.36,.05]]){
  orb(gem,star,x,y,0,s,s*1.69,s,true)
  orb(gem,star,x,y,0,s*1.52,s*.43,s,true)
 }
 const halo=new ShaderMaterial({
  transparent:true,depthWrite:false,blending:AdditiveBlending,
  vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.26,.61,1.,.52*pow(max(0.,1.-2.*length(v)),2.));}'
 })
 mesh(gem,new PlaneGeometry(3.9,3.9),halo,0,0,-.22).castShadow=false
 return gem
}
