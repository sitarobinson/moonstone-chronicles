import {BufferGeometry,Group,InstancedMesh,Material,Mesh} from 'three'

export type Place={area:number,kind:'region'|'trail'}|{area:number,kind:'temple',room:number}
export function sceneKey(place:Place){
 return place.kind+':'+place.area+(place.kind==='temple'?':'+place.room:'')
}

// Geometry created by a region is shared within it, never between regions.
// World primitives and common finishes belong to the application.
export function releaseScene(root:Group,shared:ReadonlySet<BufferGeometry>){
 const geometry=new Set<BufferGeometry>(),materials=new Set<Material>()
 root.removeFromParent()
 root.traverse(part=>{
  if(!(part instanceof Mesh))return
  if(part instanceof InstancedMesh)part.dispose()
  if(!shared.has(part.geometry))geometry.add(part.geometry)
  if(part.userData.ownsMaterial)materials.add(part.material)
 })
 geometry.forEach(item=>item.dispose())
 materials.forEach(item=>item.dispose())
}

// Keep one in-progress generator. A real visit can finish it immediately,
// even on a browser without idle callbacks or after a fast travel.
type Build=(place:Place,land:Group)=>Generator<void,void>
type Job={key:string,land:Group,steps:Generator<void,void>}
export function sceneCache(build:Build,release:(land:Group)=>void){
 const ready=new Map<string,Group>(),pinned=new Set<string>()
 let pending:Job|undefined
 let scheduled=false
 function start(place:Place){
  const key=sceneKey(place),land=new Group()
  land.name=key
  land.visible=false
  return {key,land,steps:build(place,land)}
 }
 function advance(job:Job){
  if(!job.steps.next().done)return false
  ready.set(job.key,job.land)
  if(job===pending)pending=undefined
  return true
 }
 function run(){
  scheduled=false
  const end=performance.now()+4
  while(pending&&performance.now()<end)advance(pending)
  if(pending)schedule()
 }
 function schedule(){
  if(scheduled||typeof window==='undefined')return
  scheduled=true
  if(window.requestIdleCallback)window.requestIdleCallback(run,{timeout:80})
  else window.setTimeout(run,16)
 }
 function cancel(){
  if(!pending)return
  pending.steps.return()
  release(pending.land)
  pending=undefined
 }
 function discard(key:string){
  const land=ready.get(key)!
  ready.delete(key)
  release(land)
 }
 function trim(limit:number,keep:string[]){
  for(const name of ready.keys()){
   if(ready.size+Number(!!pending)<=limit)break
   if(!pinned.has(name)&&!keep.includes(name))discard(name)
  }
 }
 return {
  begin(){
   pinned.clear()
   for(const land of ready.values())land.visible=false
  },
  has(place:Place){return ready.has(sceneKey(place))},
  visit(place:Place){
   const key=sceneKey(place)
   pinned.add(key)
   if(!ready.has(key)){
    const job=pending?.key===key?pending:start(place)
    while(!advance(job)){} // Only a physical visit can force completion.
   }
   const land=ready.get(key)!
   ready.delete(key)
   ready.set(key,land)
   return land
  },
  finish(next?:Place,limit=3){
   const key=next&&sceneKey(next)
   if(pending&&pending.key!==key)cancel()
   if(next&&key&&!ready.has(key)){
    pending??=start(next)
    schedule()
   }
   trim(limit,key?[key]:[])
  },
  // The world map stays interactive while an uncached destination builds.
  // No travel or quest state changes until the caller commits the jump.
  prepare(places:Place[]){
   const keys=places.map(sceneKey)
   const end=performance.now()+9
   for(const [i,place] of places.entries()){
    if(ready.has(keys[i]))continue
    if(performance.now()>=end)return false
    if(pending&&pending.key!==keys[i])cancel()
    pending??=start(place)
    trim(3,keys)
    do{
     if(advance(pending))break
    }while(performance.now()<end)
    if(pending)return false
   }
   return true
  },
  clear(){
   cancel()
   for(const key of ready.keys())discard(key)
  },
  values:()=>ready.values(),
  resources:()=>pending?[...ready.values(),pending.land]:[...ready.values()]
 }
}
