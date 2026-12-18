import type {BufferGeometry,Object3D,WebGLRenderer} from 'three'
import {Mesh,Line,Points,InstancedMesh} from 'three'

// Count each backing buffer once, even if multiple meshes or attributes
// refer to it. This measures model data, excluding textures and GPU copies.
export function geometryBytes(root:Object3D,extra:Iterable<Object3D>=[]){
 const buffers=new Set<ArrayBufferLike>()
 function collect(node:Object3D){
  if(!(node instanceof Mesh||node instanceof Line||node instanceof Points))return
  const g:BufferGeometry=node.geometry
  if(g.index)buffers.add(g.index.array.buffer)
  for(const attribute of Object.values(g.attributes))buffers.add(attribute.array.buffer)
  for(const group of Object.values(g.morphAttributes)){
   for(const attribute of group??[])buffers.add(attribute.array.buffer)
  }
  if(node instanceof InstancedMesh){
   buffers.add(node.instanceMatrix.array.buffer)
   if(node.instanceColor)buffers.add(node.instanceColor.array.buffer)
  }
 }
 root.traverse(collect)
 for(const part of extra)if(!part.parent)part.traverse(collect)
 let bytes=0
 for(const buffer of buffers)bytes+=buffer.byteLength
 return bytes
}

// Called only with ?perf. Keep counters across the shadow, scene and
// post-processing passes, then reset before drawing the next frame.
export function performancePanel(renderer:WebGLRenderer,scene:Object3D,cache:()=>Object3D[]){
 const panel=document.createElement('output')
 panel.id='performance'
 panel.setAttribute('aria-live','off')
 document.body.append(panel)
 const info=renderer.info
 info.autoReset=false
 let previous=0,elapsed=0,frames=0,worst=0
 return (now:number)=>{
  const dt=now-previous
  if(previous&&dt>0&&info.render.calls){
   elapsed+=dt
   frames++
   worst=Math.max(worst,dt)
   if(elapsed>=750){
    const extra=cache()
    const size=geometryBytes(scene,extra)/1048576
    panel.textContent=[
     Math.round(1000*frames/elapsed)+' FPS   '+(elapsed/frames).toFixed(1)+' ms   max '+Math.round(worst)+' ms',
     info.render.calls+' draws   '+(info.render.triangles/1e6).toFixed(2)+'M triangles',
     Math.round(size)+' MiB geometry   '+info.memory.textures+' textures',
     extra.map(land=>land.name).join('  ')||'Sunvale'
    ].join('\n')
    frames=elapsed=worst=0
   }
  }
  previous=now
  info.reset()
 }
}
