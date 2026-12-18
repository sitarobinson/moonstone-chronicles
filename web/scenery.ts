import {Group,InstancedMesh,LOD,Matrix4,Mesh,Object3D,Vector3} from 'three'

// Only static props belong here. The same pair of local-space models serves
// every tile in a landscape. A hidden shortcut has its own visibility group.
type Template=(distant:boolean)=>Group
type Tile={center:Vector3, props:Map<string,Matrix4[]>}
const width=18
export class Scenery {
 private models=new Map<string,Template>()
 private tiles=new Map<string,Tile>()
 private pivot=new Object3D()

 place(name:string,build:Template,x:number,y:number,z:number,size:number,angle:number,tilt=0){
  const u=Math.round(x/width),v=Math.round(z/width),key=u+','+v
  let tile=this.tiles.get(key)
  if(!tile){
   tile={center:new Vector3(u*width,y,v*width),props:new Map()}
   this.tiles.set(key,tile)
  }
  if(!tile.props.has(name))tile.props.set(name,[])
  if(!this.models.has(name))this.models.set(name,build)
  const node=this.pivot
  node.position.set(x,y,z).sub(tile.center)
  node.rotation.set(tilt,angle,0)
  node.scale.setScalar(size)
  node.updateMatrix()
  tile.props.get(name)!.push(node.matrix.clone())
 }

 *finish(parent:Group){
  const models=new Map<string,Group[]>()
  for(const [name,build] of this.models){
   models.set(name,[build(false),build(true)])
   yield
  }
  for(const {center,props} of this.tiles.values()){
   const tile=new LOD()
   tile.position.copy(center)
   for(const level of [0,1]){
    const layer=new Group()
    for(const [name,matrices] of props){
     for(const part of models.get(name)![level].children){
      if(!(part instanceof Mesh))continue
      const batch=new InstancedMesh(part.geometry,part.material,matrices.length)
      batch.name=name
      batch.castShadow=part.castShadow
      batch.receiveShadow=part.receiveShadow
      matrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix))
      layer.add(batch)
     }
    }
    layer.visible=level===0
    tile.addLevel(layer,level*27,.12)
   }
   parent.add(tile)
   yield
  }
 }
}
