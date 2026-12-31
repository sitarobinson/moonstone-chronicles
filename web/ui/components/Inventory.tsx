import {useLayoutEffect,useRef,useState} from 'react'
import type {PointerEvent} from 'react'
import {cottagePoint,footprint,furniture,placementIssue,suggestedSpot} from '../../gameplay/furniture.js'
import {pieceName} from '../../gameplay/stock.js'
import {roomName} from '../../gameplay/lane.js'
import {ranchDepth,ranchWidth} from '../../gameplay/sites.js'

type Pose={u:number,v:number,turn:number}
export type InventoryProps={
 home:{owned:boolean[],placed:(Pose|null)[]},inside:boolean,building:boolean,
 player:ReturnType<typeof cottagePoint>,pet:ReturnType<typeof cottagePoint>,
 draw:(rect:DOMRect,id:number,pose:Pose)=>void,restore:()=>void,
 commit:(id:number,pose:Pose|null)=>boolean,close:()=>void
}
const w=ranchWidth+.4,d=ranchDepth+.4
const arrows:Record<string,number[]>={
 arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0],
 w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]
}
const snap=(v:number,limit:number)=>Math.min(limit,Math.max(-limit,Math.round(v*20)/20))

function Arrangement({placed,id,player,pet,draw,back,save}:Pick<InventoryProps,'player'|'pet'|'draw'>&{
 placed:(Pose|null)[],
 id:number,back:()=>void,save:(pose:Pose|null)=>void
}){
 const [pose,setPose]=useState<Pose>(()=>placed[id]??suggestedSpot(id))
 const area=useRef<SVGSVGElement>(null)
 const issue=placementIssue(placed,id,pose,player,pet)
 const color=issue?'#ff5a64':'#7affd4'
 const rotate=()=>setPose(p=>({...p,turn:(p.turn+1)%4}))
 const confirm=()=>{if(!issue)save(pose)}
 function nudge(direction:string,step=.05){
  const [a,b]=arrows[direction]
  setPose(p=>({...p,u:snap(p.u+step*a,ranchWidth),v:snap(p.v+step*b,ranchDepth)}))
 }
 function move(e:PointerEvent<SVGSVGElement>){
  const rect=e.currentTarget.getBoundingClientRect()
  const u=snap((e.clientX-rect.left)*2*w/rect.width-w,ranchWidth)
  const v=snap((e.clientY-rect.top)*2*d/rect.height-d,ranchDepth)
  setPose(p=>p.u===u&&p.v===v?p:{...p,u,v})
 }
 useLayoutEffect(()=>{
  const plan=area.current!
  const redraw=()=>draw(plan.getBoundingClientRect(),id,pose)
  redraw()
  window.addEventListener('resize',redraw)
  return ()=>window.removeEventListener('resize',redraw)
 },[id,pose,draw])
 useLayoutEffect(()=>{
  function key(e:KeyboardEvent){
   if(e.ctrlKey||e.metaKey||e.altKey)return
   const k=e.key.toLowerCase()
   if(Object.hasOwn(arrows,k)){
    e.preventDefault()
    nudge(k,e.shiftKey?.05:.2)
   }else if(!e.repeat){
    if(k==='escape')back()
    if(k==='q')rotate()
    if(k==='e'||k==='enter'&&!(e.target instanceof HTMLButtonElement)){
     e.preventDefault()
     confirm()
    }
   }
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 })
 return <div id="arrange">
  <header>
   <b>{pieceName(id)}</b>
   <span role="status" className={issue?'blocked':''}>{issue||roomName(1,pose.u,pose.v)+' · Fits here'}</span>
  </header>
  <div className="planArea">
   <svg ref={area} id="floorPlan" viewBox={[-w,-d,2*w,2*d].join(' ')} aria-label="Cottage floor plan. Tap or drag to move the furniture."
    onPointerDown={e=>{if(e.button===0){e.currentTarget.setPointerCapture(e.pointerId);move(e)}}}
    onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))move(e)}}>
    <defs>
     <pattern id="grid" width=".5" height=".5" patternUnits="userSpaceOnUse">
      <path d="M0 .5V0H.5" fill="none" stroke="#fff3ba" strokeOpacity=".28" strokeWidth=".02"/>
     </pattern>
    </defs>
    <rect x={-ranchWidth} y={-ranchDepth} width={2*ranchWidth} height={2*ranchDepth} fill="url(#grid)"/>
    {footprint(id,pose).map(([x,z,width,depth],i)=>
     <rect key={i} x={x-width/2} y={z-depth/2} width={width} height={depth} rx=".09"
      fill={color} fillOpacity={issue?.35:.12} stroke={color} strokeWidth=".078"/>)}
    {[player,pet].map(([x,z],i)=>Math.abs(x)<ranchWidth&&Math.abs(z)<ranchDepth&&
     <g key={i} transform={'translate('+x+' '+z+')'}>
      <circle r=".32" fill={i?'#763720':'#5a387f'} stroke="#ffe099" strokeWidth=".04"/>
      <text y=".08" fontSize=".24" fill="white" textAnchor="middle">{i?'Toto':'You'}</text>
     </g>)}
    <path fill="#ffdc87" d="M-.24 5.09H.24L0 5.33Z"/>
   </svg>
  </div>
  <footer>
   <div className="adjustPiece">
    <span>Tap or drag to move</span>
    <div>{['left','up','down','right'].map((direction,i)=>
     <button key={direction} aria-label={'Nudge '+direction} onClick={()=>nudge('arrow'+direction)}>
      {['←','↑','↓','→'][i]}
     </button>)}</div>
   </div>
   <div className="planHint">Tap or drag to move · Arrow keys to nudge · Shift for fine adjustments</div>
   <div className="planButtons">
    <button onClick={back}>Cancel</button>
    {placed[id]&&<button id="pack" onClick={()=>save(null)}>Pack away</button>}
    <button id="rotate" onClick={rotate}><kbd>Q</kbd> Rotate ↻</button>
    <button id="place" disabled={!!issue} onClick={confirm}><kbd>E</kbd> Place</button>
   </div>
  </footer>
 </div>
}

export function Inventory(props:InventoryProps){
 const {home:{owned,placed},inside,building,commit,restore,close}=props
 const [id,select]=useState(-1)
 const [notice,message]=useState('')
 const pieces=furniture.map((_,i)=>i).filter(i=>owned[i])
 const packed=pieces.filter(i=>!placed[i])
 function back(){
  select(-1)
  restore()
 }
 function save(pose:Pose|null){
  if(!commit(id,pose))return
  message(pieceName(id)+(pose?' placed':' packed away'))
  back()
 }
 useLayoutEffect(()=>{
  function key(e:KeyboardEvent){
   if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
   if(e.key.toLowerCase()==='i'||e.key==='Escape'&&id===-1)close()
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 },[close,id])
 function list(ids:number[],label:string){
  if(!ids.length)return null
  return <section>
   <h3>{label} · {ids.length}</h3>
   <div className={ids.length>=5?'pairList':undefined}>{ids.map(i=>{
    const pose=placed[i]
    return <button key={i} data-piece={i} disabled={!inside} onClick={()=>{message('');select(i)}}>
     <span>{pieceName(i)}{pose&&<small>{roomName(1,pose.u,pose.v)}</small>}</span>
     {inside&&<strong>{pose?'Move':'Place'} ›</strong>}
    </button>
   })}</div>
  </section>
 }
 return <div id="inventory">
  {id<0?<><h2>Furniture inventory</h2>
   <div role="status">{notice||(building?'You can start decorating when your cottage is ready.':
    !inside?'Go inside your cottage on the west lane to decorate.':
    pieces.length?'Choose a piece to place, move or pack away.':'Your cottage is ready to decorate.')}</div>
   {list(packed,'In storage')}
   {list(pieces.filter(i=>placed[i]),'In your cottage')}
   {!pieces.length&&<p>Visit Rowan at the furniture shop, opposite the bakery, to buy your first piece.</p>}
   <button className="key" id="finishDecorating" onClick={close}>Done</button>
  </>:<Arrangement {...props} placed={placed} id={id} back={back} save={save}/>}
 </div>
}
