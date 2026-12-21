import {DoubleSide,Group,InstancedMesh,MeshBasicMaterial,Object3D,PointLight,Shape,ShapeGeometry} from 'three'
import {scene} from '../../world.js'

// Each shot owns one light and one batch of stars. Skipping and completing
// a shot both release the same resources.
export function sparkLight(color,tint,pose){
 const group=new Group()
 const glow=new PointLight(color,0,7)
 group.add(glow)
 const star=new Shape()
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,r=i%2?.245:1
  const x=r*Math.sin(a),y=r*Math.cos(a)
  if(i)star.lineTo(x,y)
  else star.moveTo(x,y)
 }
 const sparks=new InstancedMesh(new ShapeGeometry(star),new MeshBasicMaterial({
  color:tint,side:DoubleSide,depthWrite:false}),48)
 sparks.frustumCulled=false
 group.add(sparks)
 const spark=new Object3D()
 return {
  glow,position:group.position,
  draw(t,still){
   if(!group.parent)scene.add(group)
   sparks.visible=!still
   if(still)return
   for(let j=0;j<sparks.count;j++){
    pose(spark,j,t)
    spark.updateMatrix()
    sparks.setMatrixAt(j,spark.matrix)
   }
   sparks.instanceMatrix.needsUpdate=true
  },
  close(){
   group.removeFromParent()
   sparks.dispose()
   sparks.geometry.dispose()
   sparks.material.dispose()
  }
 }
}
