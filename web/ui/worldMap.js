import {MathUtils} from 'three'
import {origin,regions,trailheads,landing,farBank,joinDistance,exit,entrance,gate,temples,blooms,beacons} from '../gameplay/reaches.js'
import {crossings,seedBeds} from '../gameplay/crossings.js'
import {clockSite,sites,lane} from '../gameplay/sites.js'
import {chests} from '../gameplay/sunstones.js'

// Align each trail gate and far bank using the same offsets as walking.
export const sheets=[{x:0,z:0,title:regions[0],area:0,road:false}]
for(const [i,head] of trailheads.entries()){
 const town=sheets.at(-1)
 const x=town.x+head.x-(i?origin:0),z=town.z+head.z-landing.z
 sheets.push({x,z,title:crossings[i].name,area:i,road:true,trail:i},
  {x,z:z-joinDistance,title:regions[i+1],area:i+1,road:false,trail:i+3})
}

const center=(sheets.at(-1).z+4)/2
const length=80-sheets.at(-1).z

export function worldPosition(game){
 const r=game.reaches,sheet=sheets[2*r.area+Number(!!r.road)]
 if(r.temple)return [sheet.x,sheet.z+entrance.z]
 return [sheet.x+game.pos.x-(r.active?origin:0),sheet.z+game.pos.z]
}

export function placeAt(x,z){
 return sheets.find(s=>{
  const dx=Math.abs(x-s.x),dz=z-s.z
  if(s.road)return dx<=18&&dz>=farBank.z&&dz<=landing.z
  return s.area?dx<=27&&dz>=-33&&dz<=exit.z:dx<=48&&dz>=-32&&dz<=37
 })
}

// Keep the focus in world coordinates, even when rotating the whole
// route to fill a landscape screen. Labels stay upright.
export function worldView(width,height,x,z,zoom){
 const wide=width>height
 const along=wide?width-60:height-168
 const across=wide?height-208:(width-226)*1.12
 const base=Math.max(.5,Math.min(along/length,across/112))
 const scale=base*zoom
 x=zoom===1?0:MathUtils.clamp(x,-50,50)
 z=zoom===1?center:MathUtils.clamp(z,center-length/2,center+length/2)
 function screen(a,b){
  const u=(a-x)*scale,v=(b-z)*scale
  return [width/2+(wide?-v:u),height/2+(wide?u:v)]
 }
 return {x,z,scale,base,screen,wide}
}

const lock=`<svg viewBox="0 0 48 48" class="fogMark" fill="none" stroke="currentColor" stroke-width="2">
 <circle cx="24" cy="24" r="22" stroke-dasharray="2 4" stroke-width="1.5"/>
 <path d="M17 21V17a7 7 0 1 1 14 0v4"/><rect x="13" y="21" width="22" height="16" rx="4"/>
 <path d="M24 27v4" stroke-width="3" stroke-linecap="round"/></svg>`
const waves=`<svg viewBox="0 0 48 48" class="fogMark" fill="none" stroke="currentColor" stroke-width="2">
 <path d="M3 18q5 4 10 0t10 0 10 0 10 0M3 25q5 4 10 0t10 0 10 0 10 0M3 32q5 4 10 0t10 0 10 0 10 0"/></svg>`

// World.webp contains daylight captures from the local overhead camera at
// ten pixels per metre. Row zero holds Sunvale before and after moving in.
// The other rows pair each region with the crossing that leads into it.
export function worldChart(game,arrow=''){
 const r=game.reaches
 const html=sheets.map(({title,area,road,trail},i)=>{
  const here=r.area===area&&!!r.road===!!road
  const seen=road?r.crossed[area]:r.visited[area]
  const travel=!road&&seen&&!here
  const action=travel?`data-area="${area}" aria-label="Travel to ${title} entrance"`:''
  const info=road||here?'':!seen?'Unexplored':r.bosses[area].hp?'Travel here':'✓ Travel here'
  const tag=travel?'button':'div'
  const right=road||!area&&game.home.moved
  const row=road?area+1:area
  const symbol=seen?'':road?waves:lock
  const covered=i&&(!seen||!r.trails[trail].every(Boolean))
  return `<div data-sheet="${i}" class="chartPlace ${road?'seaRoad':'landmass'} ${seen?'':'unknown'} ${here?'here':''}" style="--col:${right?100:0}%;--row:${row*100/3}%">
   <div class="chartArt" aria-hidden="true">
    ${covered?'<div class="charted mist">'+symbol+'</div>':''}
    ${seen?'<div class="charted terrain"'+(covered?' data-trail="'+trail+'"':'')+'></div>':''}
   </div>
   <${tag} class="chartLabel" ${action}>${here?'<b>◆ You are here</b>':''}${title}${info?'<small>'+info+'</small>':''}</${tag}>
  </div>`
 })
 return html.join('')+`<span class="worldPlayer" role="img" aria-label="Your position">${arrow}</span>`
}

// The map uses the one-metre survey cells recorded during play. Generate
// the masks only on opening, so panning and zooming never rebuild terrain.
export function surveyChart(chart,game){
 const tile=document.createElement('canvas')
 tile.width=104
 tile.height=76
 const ink=tile.getContext('2d')
 for(const part of chart.querySelectorAll('[data-trail]')){
  ink.clearRect(0,0,104,76)
  const trail=game.reaches.trails[part.dataset.trail]
  trail.forEach((seen,j)=>{if(seen)ink.fillRect(20+j%64,6+(j>>6),1,1)})
  const mask='url('+tile.toDataURL()+')'
  part.style.maskImage=mask
  part.previousElementSibling.style.maskImage='linear-gradient(black,black),'+mask
 }
}

export function drawChart(chart,game,view){
 const {screen,scale,wide}=view
 chart.classList.toggle('wide',wide)
 chart.style.setProperty('--metre',scale+'px')
 const point=(node,[x,y])=>{
  node.style.left=x+'px'
  node.style.top=y+'px'
 }
 sheets.forEach(({x,z},i)=>point(chart.children[i],screen(x,z)))

 const marker=chart.querySelector('.worldPlayer')
 point(marker,screen(...worldPosition(game)))
 marker.style.transform='translate(-50%,-50%) rotate('+(game.yaw+(wide?Math.PI/2:0))+'rad)'
}

// Use surveyed cells even when viewing a region from elsewhere. A visit
// unlocks travel, but shouldn't give away every path or puzzle location.
export function worldLandmarks(game){
 const r=game.reaches,items=[]
 const goal=r.temple?null:game.objective
 for(const sheet of sheets){
  const {area,road,trail}=sheet
  if(!(road?r.crossed[area]:r.visited[area]))continue
  const here=!r.temple&&r.area===area&&!!r.road===road
  function add(x,z,name,short=name,icon='place',active=false){
   if((area||road)&&!r.trails[trail][(Math.floor(z)+32)*64+Math.floor(x)+32])return
   items.push({x:sheet.x+x,z:sheet.z+z,name,short,icon,active:here&&active})
  }
  if(road){
   if(here&&goal===farBank)add(0,farBank.z,regions[area+1],regions[area+1],'gate',true)
   const [x,z]=crossings[area].rest
   const spring=r.springAvailable(area)
   if(spring)add(x,z,area===1&&!r.sprouted[0]?'Spring · Lotus seed bed':'Resting spring','Spring','spring')
   if(area===1)seedBeds.forEach(([u,v],j)=>{
    // The spring can heal a jumper before they land on the first seed bed.
    if(!r.sprouted[j]&&(!spring||u!==x||v!==z))add(u,v,'Lotus seed bed','Lotus')
   })
   continue
  }
  const temple=area?entrance:gate
  const complete=!r.bosses[area].hp
  const locked=!complete&&!(area?r.readyFor(area):game.count===3)
  add(0,temple.z,temples[area]+(locked?' · Locked':''),temples[area],complete?'check':locked?'lock':'temple',goal===temple)
  const head=trailheads[area]
  if(head)add(head.x-(area?origin:0),head.z,crossings[area].name+(complete?'':' · Locked'),crossings[area].name,complete?'gate':'lock',goal===head)
  if(!area){
   const shops=['Bakery','Apothecary','Mapmaker','Weaver','Lodge','Grocery']
   sites.forEach(([x,z,,name],i)=>add(x,z,name,shops[i],'house',game.room===i))
   lane.forEach(([x,z,,name],i)=>{
    if(i===1&&!game.home.moved&&!game.home.readyAt)return
    add(x,z,i===1&&game.home.readyAt?'Building your cottage':name,i===1?'Cottage':name,'house',game.laneRoom===i)
   })
   chests.forEach(({x,z},i)=>{
    if(game.collected[i])add(x,z,'Sunstone taken','','taken')
   })
   add(clockSite.x,clockSite.z,'Sunvale Bell','Bell',game.done?'check':'bell')
  }else{
   if(area===1)blooms.forEach((p,j)=>add(p.x-origin,p.z,'Spark flower','Flower',j<r.lit?'check':'place'))
   if(area===3)beacons.forEach((p,j)=>add(p.x-origin,p.z,'Ridge beacon','Beacon',r.fires[j]?'check':'place'))
  }
 }
 return items.sort((a,b)=>Number(b.icon==='taken')-Number(a.icon==='taken')||Number(b.active)-Number(a.active))
}
