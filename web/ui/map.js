import {exits,roomName} from '../gameplay/temples.js'
import {worldChart} from './worldMap.js'
import {destination,chests} from '../../game.js'
import {crossings} from '../gameplay/crossings.js'
import {landing,farBank,regions,gate,boundary,origin,shrine,temples,rivals,exit,altar,entrance,guardians} from '../gameplay/reaches.js'
import {clockSite,sites,lane,world} from '../gameplay/sites.js'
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
export function mapView(width,height,x,z,zoom,village=false){
 const halfWidth=boundary.side+4
 const base=village?Math.min(width/(2*halfWidth),height/66):Math.min(width/56,height/56)
 const scale=base*zoom
 const dx=Math.max(0,(village?halfWidth:30)-width/(2*scale)),dz=Math.max(0,(village?33:31)-height/(2*scale))
 x=clamp(x,-dx,dx)
 const center=village?6.5:2.5
 z=center+clamp(z-center,-dz,dz)
 return {x,z,scale,screen:(a,b)=>[width/2+(a-x)*scale,height/2+(b-z)*scale]}
}

export function createMap(game,stage,close){
 const root=document.createElement('section')
 root.id='atlas'
 root.setAttribute('role','dialog')
 root.setAttribute('aria-modal','true')
 root.setAttribute('aria-label','Adventure maps')
 root.hidden=true
 root.innerHTML=`<div id="chart"></div><button class="key" id="atlasSwitch"></button><div id="atlasPins"></div>
  <div id="atlasTitle"><small>✦ &nbsp; SUNVALE</small><h2>Village map</h2><span></span></div>
  <button id="atlasClose" class="key"><kbd>V</kbd> Back to game &nbsp; ×</button>
  <div id="windrose">${compass}</div>
  <div id="atlasLegend">${arrow} You ${house} Cottage ${check} Sunstone taken</div>
  <div id="atlasTools">
   <button title="Zoom out" aria-label="Zoom out">−</button>
   <button title="Show the whole village">Fit</button>
   <button title="Zoom in" aria-label="Zoom in">+</button>
  </div>`
 document.body.append(root)
 const veil=document.createElement('canvas')
 veil.width=veil.height=64
 veil.className='veil'
 const ink=veil.getContext('2d')
 const markers=root.querySelector('#atlasPins')
 root.insertBefore(veil,markers)
 const back=root.querySelector('#atlasClose')
 back.onclick=close
 let zoom=1,x=0,z=2.5,drag,dirty=false
 const pins=[]
 function place(a,b,kind,label,icon){
  const pin=document.createElement('button')
  pin.className='pin '+kind
  pin.title=label
  pin.setAttribute('aria-label',label)
  pin.innerHTML=icon
  pin.onclick=()=>{
   zoom=Math.max(zoom,2)
   x=a;z=b;dirty=true
  }
  pins.push({a,b,pin,kind})
  markers.append(pin)
  return pin
 }
 function populate(){
  markers.replaceChildren()
  pins.length=0
  const objective=game.reaches.discovered(game.objective)?game.objective:null
  const target=(a,b)=>objective&&Math.hypot(objective.x-a,objective.z-b)<.1
  const r=game.reaches
  const offset=r.temple?shrine:r.active?origin:0
  root.querySelector('#atlasTitle h2').textContent=r.title
  root.querySelector('#atlasTitle small').textContent=r.road?regions[r.area]+' ↔ '+regions[r.area+1]:'✦  AREA '+(r.area+1)+' / 4'
  root.querySelector('#atlasLegend').innerHTML=r.active?arrow+' You '+gem+' Objective '+check+' Cleared':arrow+' You '+house+' Cottage '+check+' Sunstone taken'
  if(!r.temple&&!r.road&&r.trailhead&&(r.trailOpen||r.discovered(r.trailhead))){
   const v=r.trailhead,title=crossings[r.area].name+(r.trailOpen?'':' · Locked')
   place(v.x-offset,v.z,'home gate',title,'↑ <span>'+title+'</span><em>'+title+'</em>').classList.toggle('active',objective===v)
  }
  if(r.active){
   const marker=(v,name,icon)=>place(v.x-offset,v.z,'stone',name,icon)
   if(r.road){
    for(const [v,title] of [[landing,regions[r.area]],[farBank,regions[r.area+1]]]){
     if(r.discovered(v))place(0,v.z,'home gate',title,title).classList.toggle('active',objective===v)
    }
   }else if(r.temple){
    r.links.forEach((id,j)=>{
     if(id===null)return
     const name=id===-1?'Leave temple':roomName(r.area,id)
     marker(exits[j],name,r.openSide(j)?['↑','←','↓','→'][j]:'✕').classList.toggle('active',objective===exits[j])
    })
    if(r.returnSpot)marker(r.returnSpot,'Return to the entrance','✧')
    if(r.chamber===0)r.plates.forEach((p,j)=>marker(p,'Trial',r.trial.lights[j]?check:'✧'))
    if(r.chamber===2&&r.area===3&&!r.boss.hp)marker(altar,'Moonstone',r.won?check:'☽').classList.toggle('active',objective===altar)
   }else{
    const title=temples[r.area]+(r.ready?'':' · Locked')
    if(r.discovered(entrance))place(0,entrance.z,'home gate',title,(r.boss.hp?'✦':check)+'<span>'+title+'</span><em>'+title+'</em>')
    if(r.discovered(exit))marker(exit,'Return','↩')
   }
   if(r.temple)for(const f of r.foes)if(f.hp)marker(f.pos,f.boss?guardians[r.area]:f.name??rivals[r.area],'✦')
   if(!r.road&&objective&&objective!==r.trailhead&&objective!==altar&&!exits.includes(objective))marker(objective,'Next objective',gem).classList.add('active')
   root.querySelector('#atlasTitle span').textContent=r.task
  }else{
   const title=temples[0]+(game.count<3?' · Locked':'')
   const arch=place(gate.x,gate.z,'home gate',title,(game.done?check:'✦')+'<span>'+title+'</span><em>'+title+'</em>')
   arch.classList.toggle('active',objective===gate)
   sites.forEach(([a,b,,name],i)=>{
    const selected=i===game.room||target(...world(i,0,3.4))
    const short=['Bakery','Apothecary','Mapmaker','Weaver','Lodge','Grocery'][i]
    const label=house+'<span>'+name+'</span><em>'+short+'</em>'
    const mark=place(a,b,'home',name,label)
    mark.classList.toggle('active',selected)
   })
   lane.forEach(([a,b,,name],i)=>{
    if(i===1&&!game.home.moved&&!game.home.readyAt)return
    const title=i===1&&game.home.readyAt?'Building your cottage':name
    place(a,b,'home',title,house+'<span>'+title+'</span><em>'+title+'</em>')
   })
   chests.forEach(({x,z},i)=>{
    if(game.collected[i])place(x,z,'objective','Sunstone taken',check)
   })
   const tower=place(clockSite.x,clockSite.z,'home tower','Sunvale Bell',(game.done?check:bell)+'<span>Sunvale Bell</span><em>Bell</em>')
   tower.classList.toggle('active',objective===destination)
   root.querySelector('#atlasTitle span').textContent=game.home.readyAt?'Cottage under construction':game.home.moved?'Home · '+game.home.completed+' favors':game.count+'/3 sunstones'
  }
  const you=place(game.pos.x-offset,game.pos.z,'player','Your position',arrow)
  you.style.transform='translate(-50%, -50%) rotate('+game.yaw+'rad)'
 }
 const chart=root.querySelector('#chart')
 let destination=null
 function cancelTravel(){
  destination?.removeAttribute('aria-busy')
  destination=null
 }
 chart.onclick=e=>{
  const button=e.target.closest('button[data-area]')
  if(!button)return
  cancelTravel()
  destination=button
  button.setAttribute('aria-busy','true')
  root.querySelector('#atlasTitle span').textContent='Traveling to '+regions[Number(button.dataset.area)]+'…'
 }
 const toggle=root.querySelector('#atlasSwitch')
 function switchView(world){
  cancelTravel()
  drag=null
  root.classList.toggle('world',world)
  chart.hidden=!world
  veil.hidden=world||!game.reaches.trail
  toggle.textContent=world?'Local map · '+game.reaches.title:'World map'
  if(!world){
   fit()
   populate()
   return
  }
  chart.innerHTML=worldChart(game)
  root.querySelector('#atlasTitle h2').textContent='World map'
  root.querySelector('#atlasTitle small').textContent='✦  '+game.reaches.visited.filter(Boolean).length+' / 4 REGIONS'
  root.querySelector('#atlasTitle span').textContent='Select a discovered region to travel'
 }
 toggle.onclick=()=>switchView(chart.hidden)
 function layout(){return mapView(innerWidth,innerHeight,x,z,zoom,!game.reaches.active)}
 function fit(){x=0;z=2.5;zoom=1;dirty=true}
 function magnify(factor,cx=innerWidth/2,cy=innerHeight/2){
  const before=layout()
  zoom=clamp(zoom*factor,1,4.5)
  const diff=1/before.scale-1/layout().scale
  x=before.x+(cx-innerWidth/2)*diff
  z=before.z+(cy-innerHeight/2)*diff
  dirty=true
 }
 const [out,reset,plus]=root.querySelectorAll('#atlasTools button')
 out.onclick=()=>magnify(.75)
 reset.onclick=fit
 plus.onclick=()=>magnify(4/3)
 root.onwheel=e=>{
  e.preventDefault()
  if(chart.hidden)magnify(Math.exp(-e.deltaY*.0018),e.clientX,e.clientY)
 }
 root.onpointerdown=e=>{
  if(!chart.hidden||e.target.closest('button'))return
  drag=e
  root.setPointerCapture(e.pointerId)
 }
 root.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId)return
  const v=layout()
  x=v.x-(e.clientX-drag.clientX)/v.scale
  z=v.z-(e.clientY-drag.clientY)/v.scale
  drag=e
  dirty=true
 }
 root.onlostpointercapture=()=>{drag=null}
 window.addEventListener('resize',()=>{dirty=true})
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
   if(!dirty||!chart.hidden)return
   dirty=false
   const v=layout()
   x=v.x;z=v.z
   root.classList.toggle('compact',v.scale<12)
   for(const {a,b,pin,kind} of pins){
    const [left,top]=v.screen(a,b)
    pin.style.left=left+'px'
    pin.style.top=(top-(kind==='home'||kind==='home tower'?Math.min(64,v.scale*1.7):0))+'px'
   }
   if(!veil.hidden){
    const trail=game.reaches.trail
    const [left,top]=v.screen(-32,-32)
    Object.assign(veil.style,{left:left+'px',top:top+'px',width:64*v.scale+'px',height:64*v.scale+'px'})
    ink.fillStyle='#17172e'
    ink.fillRect(0,0,64,64)
    trail.forEach((seen,j)=>{if(seen)ink.clearRect(j%64,j>>6,1,1)})
   }
   out.disabled=zoom<=1
   plus.disabled=zoom>=4.5
   stage.overhead(game,x,z,v.scale)
  }
 }
}
