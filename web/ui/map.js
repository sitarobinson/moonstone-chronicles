import {exits,roomName} from '../gameplay/temples.js'
import {worldChart,worldView,worldPosition,surveyChart,drawChart,sheets,placeAt,worldLandmarks} from './worldMap.js'
import {regions,shrine,altar} from '../gameplay/reaches.js'
import {MathUtils} from 'three'

const {clamp}=MathUtils
const compass=`<svg viewBox="-40 -53 80 94" width="82" height="96" aria-hidden="true">
 <text x="0" y="-36" text-anchor="middle" fill="#ffe3a1" font-size="18">N</text>
 <g stroke="#ffdfa3" stroke-width="1">
  <circle r="27" fill="#20132cc9"/><circle r="23" fill="none" stroke-dasharray="1 3"/>
  <path fill="#fff0c4" d="M0 -31L6 -6 31 0 6 6 0 31 -6 6 -31 0 -6 -6Z"/>
  <path fill="#8f563b" d="M0 -31V0L6 -6ZM0 31V0L-6 6ZM31 0H0L6 6ZM-31 0H0L-6 -6Z"/>
  <circle r="4" fill="#552254"/>
 </g></svg>`
const arrow='<svg viewBox="0 0 40 40"><path fill="#8af8ff" stroke="#182b47" stroke-width="2.5" stroke-linejoin="round" d="M20 2 35 35 20 28 5 35Z"/><path fill="#32a0c8" d="M20 7 32 32 20 26Z"/></svg>'
const house='<svg viewBox="0 0 20 20"><path fill="currentColor" d="M1 9 10 1 19 9 17 9 17 18 12 18 12 12 8 12 8 18 3 18 3 9Z"/></svg>'
const bell='<svg viewBox="0 0 20 20"><path fill="currentColor" d="M8 3a2 2 0 1 1 4 0C18 6 14 10 19 15H1C6 10 2 6 8 3M7 16a3 3 0 0 0 6 0"/></svg>'
const check='<svg viewBox="0 0 20 20"><path fill="none" stroke="#98ffe1" stroke-width="3" d="M2 10 8 16 18 4"/></svg>'
const gem='<i class="map-gem"></i>'

// Orthographic projection in CSS pixels. The same scale drives camera
// bounds, marker placement and the inverse transform for pointer zoom.
export function mapView(width,height,x,z,zoom){
 const scale=Math.min(width,height)/56*zoom
 const dx=Math.max(0,30-width/(2*scale)),dz=Math.max(0,31-height/(2*scale))
 x=clamp(x,-dx,dx)
 z=2.5+clamp(z-2.5,-dz,dz)
 return {x,z,scale,screen:(a,b)=>[width/2+(a-x)*scale,height/2+(b-z)*scale]}
}

const icons={
 house,bell,check,taken:check,gate:'<i class="direction">↑</i>',temple:'✦',spring:'♨',place:'✧',
 lock:'<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="9" width="12" height="9" rx="2"/><path d="M6 9V6a4 4 0 0 1 8 0v3M10 12v3"/></svg>'
}

export function createMap(game,stage,close){
 const root=document.createElement('section')
 root.id='atlas'
 root.setAttribute('role','dialog')
 root.setAttribute('aria-modal','true')
 root.setAttribute('aria-label','Adventure map')
 root.hidden=true
 root.innerHTML=`<div id="chart"></div><div id="atlasPins"></div>
  <div id="atlasTitle"><small></small><h2></h2><span></span></div>
  <button id="atlasClose" class="key"><kbd>V</kbd> Back to game &nbsp; ×</button>
  <div id="windrose">${compass}</div>
  <button class="key" id="atlasSwitch"></button>
  <button class="key" id="locate" title="Zoom to your position">⌖ &nbsp; Find me</button>
  <div id="atlasTools">
   <button title="Zoom out" aria-label="Zoom out">−</button>
   <button>Fit</button>
   <button title="Zoom in" aria-label="Zoom in">+</button>
  </div>`
 document.body.append(root)
 const back=root.querySelector('#atlasClose')
 const markers=root.querySelector('#atlasPins')
 const chart=root.querySelector('#chart')
 const toggle=root.querySelector('#atlasSwitch')
 const locate=root.querySelector('#locate')
 const status=root.querySelector('#atlasTitle span')
 const title=root.querySelector('#atlasTitle h2')
 const [out,reset,plus]=root.querySelectorAll('#atlasTools button')
 const pins=[]
 let zoom=1,x=0,z=0,drag,dirty=false,destination=null
 back.onclick=close

 function layout(){
  if(chart.hidden)return mapView(innerWidth,innerHeight,x,z,zoom)
  return worldView(chart.clientWidth,chart.clientHeight,x,z,zoom)
 }
 function fit(){x=0;z=chart.hidden?2.5:0;zoom=1;dirty=true}
 function focus(a,b){
  x=a;z=b
  zoom=chart.hidden?Math.max(zoom,2):Math.max(zoom,16/layout().base)
  dirty=true
 }
 function inspect(sheet,position){
  const v=layout()
  const w=root.clientWidth-36,h=root.clientHeight-180
  const size=sheet===sheets[0]?98:60
  const width=v.wide?70:size,height=v.wide?size:70
  const scale=clamp(Math.min(w/width,h/height),5.9,13)
  zoom=Math.max(1.1,scale/v.base)
  x=sheet.x
  z=sheet.z+(sheet===sheets[0]?2:-3)
  if(position){
   if(size*scale>(v.wide?h:w))x=position[0]
   if(70*scale>(v.wide?w:h))z=position[1]
  }
  dirty=true
 }
 locate.onclick=()=>{
  const r=game.reaches
  inspect(sheets[2*r.area+Number(!!r.road)],worldPosition(game))
 }
 function place(a,b,kind,label,icon,active=false){
  const pin=document.createElement('button')
  pin.className='pin '+kind
  pin.classList.toggle('active',active)
  pin.title=label
  pin.setAttribute('aria-label',label)
  pin.innerHTML=icon
  pin.onclick=()=>focus(a,b)
  pins.push({a,b,pin,kind})
  markers.append(pin)
  return pin
 }

 // Indoor rooms don't share the outdoor coordinate system. Keep their
 // doors and puzzle clues, but never draw a marker tracking an opponent.
 function roomMap(){
  const r=game.reaches,objective=game.objective
  const label=id=>id===1?'Trial hall':id===2?'Guardian chamber':roomName(r.area,id)
  const marker=(v,name,icon)=>place(v.x-shrine,v.z,'stone',name,icon,objective===v)
  r.links.forEach((id,j)=>{
   if(id===null)return
   const name=id===-1?'Leave temple':label(id)
   marker(exits[j],name,r.openSide(j)?['↑','←','↓','→'][j]:'✕')
  })
  if(r.returnSpot)marker(r.returnSpot,'Return to the entrance','✧')
  if(r.chamber===0)r.plates.forEach((p,j)=>marker(p,'Trial',r.trial.lights[j]?check:'✧'))
  if(r.chamber===2&&r.area===3&&!r.boss.hp)marker(altar,'Moonstone',r.won?check:'☽')
  if(objective&&objective!==altar&&!exits.includes(objective)&&!r.plates.includes(objective)&&
    !r.creatures.some(f=>f.pos===objective))marker(objective,'Next objective',gem)
  const you=place(game.pos.x-shrine,game.pos.z,'player','Your position',arrow)
  you.style.transform='translate(-50%,-50%) rotate('+game.yaw+'rad)'
  title.textContent=r.title
  root.querySelector('#atlasTitle small').textContent=label(r.chamber)
  status.textContent=r.task
 }

 function cancelTravel(){
  destination?.removeAttribute('aria-busy')
  destination=null
 }
 chart.onclick=e=>{
  const button=e.target.closest('button[data-area]')
  if(button){
   cancelTravel()
   destination=button
   button.setAttribute('aria-busy','true')
   status.textContent='Traveling to '+regions[Number(button.dataset.area)]+'…'
   return
  }
  const area=e.target.closest('.chartPlace')
  if(!area||area.classList.contains('unknown')||root.classList.contains('detail'))return
  inspect(sheets[area.dataset.sheet])
 }

 function switchView(world){
  cancelTravel()
  drag=null
  root.classList.toggle('world',world)
  chart.hidden=!world
  locate.hidden=!world
  toggle.hidden=!game.reaches.temple
  toggle.textContent=world?'Temple room':'World map'
  reset.title=world?'Fit the whole world':'Fit the temple room'
  markers.replaceChildren()
  pins.length=0
  measured=''
  fit()
  if(!world)return roomMap()
  chart.innerHTML=worldChart(game,arrow)
  surveyChart(chart,game)
  title.textContent='World map'
  root.querySelector('#atlasTitle small').textContent='✦  '+game.reaches.visited.filter(Boolean).length+' / 4 REGIONS'
  status.textContent='Zoom in for landmarks'
  for(const {x,z,name,short,icon,active} of worldLandmarks(game)){
   const label=short?'<span>'+name+'</span><em>'+short+'</em>':''
   place(x,z,'home '+icon,name,icons[icon]+label,active)
  }
 }
 toggle.onclick=()=>switchView(chart.hidden)

 function pan(view,dx,dy){
  x=view.x+(view.wide?dy:dx)
  z=view.z+(view.wide?-dx:dy)
  dirty=true
 }
 function magnify(factor,cx,cy){
  const before=layout()
  zoom=clamp(zoom*factor,1,chart.hidden?4.5:22/before.base)
  const after=layout()
  if(!chart.hidden&&cx===undefined&&before.scale<after.scale){
   const anchor=before.screen(...worldPosition(game))
   if(anchor[0]>0&&anchor[0]<root.clientWidth&&anchor[1]>75&&anchor[1]<root.clientHeight-75){
    cx=anchor[0];cy=anchor[1]
   }
  }
  const diff=1/before.scale-1/after.scale
  pan(before,(cx===undefined?0:cx-root.clientWidth/2)*diff,(cy===undefined?0:cy-root.clientHeight/2)*diff)
 }
 out.onclick=()=>magnify(.75)
 reset.onclick=fit
 plus.onclick=()=>zoom===1&&!chart.hidden?locate.click():magnify(4/3)
 root.onkeydown=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!direction||zoom===1)return
  e.preventDefault()
  const view=layout(),step=64/view.scale
  pan(view,direction[0]*step,direction[1]*step)
 }
 root.onwheel=e=>{
  e.preventDefault()
  magnify(Math.exp(-e.deltaY*.0018),e.clientX-root.offsetLeft,e.clientY-root.offsetTop)
 }
 root.onpointerdown=e=>{
  if(e.target.closest('button'))return
  drag=e
 }
 root.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId)return
  if(!root.hasPointerCapture(e.pointerId)){
   if(Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)<5)return
   root.setPointerCapture(e.pointerId)
  }
  const v=layout()
  pan(v,(drag.clientX-e.clientX)/v.scale,(drag.clientY-e.clientY)/v.scale)
  drag=e
 }
 root.onpointerup=root.onpointercancel=root.onlostpointercapture=()=>{drag=null}
 chart.onfocusin=e=>{
  if(zoom===1||!e.target.matches(':focus-visible'))return
  const rect=e.target.getBoundingClientRect()
  if(rect.top<90||rect.bottom>innerHeight-70||rect.left<0||rect.right>innerWidth)fit()
 }
 window.addEventListener('resize',()=>{dirty=true;measured=''})
 // Measure only when the label style changes. Keep names clear of the
 // traveler, collected stones and one another as the map scales.
 let measured=''
 function drawLandmarks(view){
  const mode=view.scale<5.3?'symbols':view.scale<13?'compact':'full'
  root.classList.toggle('symbols',mode==='symbols')
  if(mode!==measured){
   measured=mode
   for(const {pin} of pins)pin.hidden=false
   for(const item of pins){
    item.w=item.pin.offsetWidth
    item.h=item.pin.offsetHeight
   }
  }
  const width=root.clientWidth,height=root.clientHeight
  const [px,py]=view.screen(...worldPosition(game))
  const used=[{x:px,y:py,w:35,h:35}]
  for(const {a,b,pin,w,h,kind} of pins){
   const [left,top]=view.screen(a,b)
   pin.hidden=true
   if(left<13||top<72||left>width-13||top>height-70)continue
   const badge=kind==='home taken'
   const margin=w/2+17
   const spread=Math.max(0,w/2-8)
   const offsets=badge?[0]:[0,-spread,spread]
   const lift=h/2+5
   for(const dy of badge?[0]:[-lift,lift,-lift-10,lift+10]){
    const y=top+dy
    if(y-h/2<73||y+h/2>height-71)continue
    for(const dx of offsets){
     const x=clamp(left+dx,margin,width-margin)
     if(Math.abs(x-left)>spread+1||used.some(p=>
      Math.abs(x-p.x)<(w+p.w)/2+3&&Math.abs(y-p.y)<(h+p.h)/2+3))continue
     used.push({x,y,w,h})
     pin.hidden=false
     pin.style.left=x+'px'
     pin.style.top=y+'px'
     pin.style.setProperty('--pointer',(left-x)+'px')
     pin.classList.toggle('below',dy>0)
     break
    }
    if(!pin.hidden)break
   }
  }
 }

 return {
  get open(){return !root.hidden},
  show(visible){
   cancelTravel()
   document.getElementById('hud').hidden=visible
   root.hidden=!visible
   drag=null
   if(visible){switchView(true);back.focus({preventScroll:true})}
  },
  draw(){
   if(destination){
    const area=Number(destination.dataset.area)
    if(!stage.prepareTravel(area))return
    cancelTravel()
    if(game.fastTravel(area))close()
    return
   }
   if(!dirty)return
   dirty=false
   const v=layout()
   x=v.x;z=v.z
   out.disabled=zoom<=1
   plus.disabled=chart.hidden?zoom>=4.5:v.scale>=21.99
   root.classList.toggle('zoomed',zoom>1)
   root.classList.toggle('compact',v.scale<13)
   if(!chart.hidden){
    drawChart(chart,game,v)
    const detail=zoom>1&&v.scale>=2.7
    root.classList.toggle('detail',detail)
    const heading=detail?placeAt(x,z)?.title:''
    const name=heading||'World map'
    if(title.textContent!==name)title.textContent=name
    if(detail)drawLandmarks(v)
    return
   }
   for(const {a,b,pin} of pins){
    const [left,top]=v.screen(a,b)
    pin.style.left=left+'px'
    pin.style.top=top+'px'
   }
   stage.overhead(game,x,z,v.scale)
  }
 }
}
