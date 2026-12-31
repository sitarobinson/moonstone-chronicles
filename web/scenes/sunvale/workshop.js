import {
 Box3,DirectionalLight,Group,HemisphereLight,OrthographicCamera,
 Scene,SRGBColorSpace,Vector3,WebGLRenderTarget
} from 'three'
import {furniture} from '../../gameplay/stock.js'
import {batch} from '../../rendering/batch.js'
import {bevel} from './homes.js'
import {placeFurniture,positionItem} from './household.js'

// These display stands occupy the four original showroom footprints.
const stands=[[-2.64,.52,1.39,1.36,.77],[2.34,-2.5,1.99,.726,-.28],
 [-2.47,-1.71,1.87,2.08,.42],[2.28,.72,1.29,1.29,-.8]]
export function displayStands(root){
 for(const [x,z,w,d] of stands){
  bevel(root,0x573236,x,.164,z,w-.12,.328,d-.12,.07)
  bevel(root,0xf8b752,x,.312,z,w-.055,.038,d-.055)
  bevel(root,0x9f5736,x,.392,z,w,.13,d,.055)
  bevel(root,0x366369,x,.462,z,w-.083,.029,d-.083)
 }
}

// The cottage models face their own suggested spots. Face the aisle for sale.
function sample(model,id){
 const item=model(id).clone()
 const type=furniture[id].type
 item.rotation.y=type===4?-Math.PI/2:type===0||type===5?Math.PI/2:0
 return item
}

export function workshop(store,home,finish){
 const models=new Map(),display=new Group(),placed=new Group()
 store.add(display)
 home.add(placed)
 let stock,layout,images
 function model(id){
  if(!models.has(id)){
   const root=new Group()
   placeFurniture(root,id,1,[0,0])
   models.set(id,batch(root,finish,true))
  }
  return models.get(id)
 }
 function update(g){
  const poses=g.home.placed
  if(poses===layout&&stock===g.stock)return
  if(stock!==g.stock){
   stock=g.stock
   images=null
   display.clear()
   stock.forEach((id,i)=>{
    const [x,z,w,d,angle]=stands[i],item=sample(model,id)
    item.rotation.y+=angle
    const bounds=new Box3().setFromObject(item,true),size=bounds.getSize(new Vector3())
    const scale=Math.min(w/size.x,d/size.z,2.25/size.y,1)
    item.scale.setScalar(scale)
    item.position.set(x-(bounds.max.x+bounds.min.x)*scale/2,.477,z-(bounds.max.z+bounds.min.z)*scale/2)
    display.add(item)
   })
  }
  if(layout!==poses){
   layout=poses
   placed.clear()
   poses.forEach((pose,id)=>{
    if(!pose)return
    const item=model(id).clone()
    positionItem(item,pose)
    placed.add(item)
   })
  }
  for(const [id,item] of models){
   if(poses[id]||stock.includes(id))continue
   item.traverse(o=>o.geometry?.dispose())
   models.delete(id)
  }
 }
 return {model,update,photos(renderer,g){
  update(g)
  return images??=photograph(renderer,stock,model)
 }}
}

// One small offscreen render on opening the catalogue. Reuse the game's
// renderer and the same models for the cards, shelves and placement editor.
function photograph(renderer,stock,model){
 const side=208,n=stock.length
 const scene=new Scene(),camera=new OrthographicCamera(0,n,1,0,.1,15)
 const sun=new DirectionalLight(0xffebcc,2.3)
 sun.position.set(-3,6,4)
 scene.add(sun,new HemisphereLight(0xfff8fb,0xffd7c7,1.93))
 camera.position.z=7
 stock.forEach((id,i)=>{
  const item=sample(model,id)
  item.rotation.y-=.48
  item.rotation.x=.37
  const bounds=new Box3().setFromObject(item,true),size=bounds.getSize(new Vector3())
  const scale=.93/Math.max(size.x,size.y)
  item.scale.setScalar(scale)
  bounds.getCenter(item.position).multiplyScalar(-scale)
  item.position.x+=i+.5
  item.position.y+=.5
  scene.add(item)
 })
 const target=new WebGLRenderTarget(side*n,side,{colorSpace:SRGBColorSpace,samples:4})
 const pixels=new Uint8Array(side*side*n*4)
 const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
 try{
  renderer.setRenderTarget(target)
  renderer.setClearAlpha(0)
  renderer.render(scene,camera)
  renderer.readRenderTargetPixels(target,0,0,target.width,target.height,pixels)
 }finally{
  renderer.setRenderTarget(previous)
  renderer.setClearAlpha(alpha)
  target.dispose()
 }
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=side
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(side,side)
 return stock.map((_,i)=>{
  for(let y=0;y<side;y++){
   const start=((side-1-y)*n+i)*side*4
   img.data.set(pixels.subarray(start,start+side*4),y*side*4)
  }
  ctx.putImageData(img,0,0)
  return canvas.toDataURL()
 })
}
