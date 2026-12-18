// Standalone rehearsal view. Only the game inputs are scripted here. Facial
// animation, joints, materials and lighting come from the playable scene.
import {monsters,sampleMonster} from './monsterStudio.js'
import {Game,ground} from '../game.js'
import {MathUtils,Vector3} from 'three'
import {neighbors,delivery,tendGarden,harvest} from './neighbors.js'
import {soundscape} from '../sound.js'
import {touchdown,circuit,warningLead,breathLength,pulseTravel} from './patrol.js'

export const clips=[
 ['Idle',5.9],['Glance',4.6],['Sunstone',3.1],['Roar',3.7],
 ['Ward',4.95],['Run',4.4],['Leap',2.5],['Ouch!',2.7],['Pulse',3.45],['Sniff',4.85]
]
export function sample(g,index,time){
 g.reset()
 if(index===9){
  // Replay the actual route, flower selection and recall even after a seek.
  g.t=2.87
  let yaw=g.petYaw,facing=g.face
  for(let i=0;i<Math.round(time*60);i++){
   if(i===203)g.keys.add('w')
   if(i===246)g.keys.clear()
   g.tick(1/60)
   const delta=g.petYaw-yaw
   yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-14/60))
   facing=MathUtils.damp(facing,g.face,18,1/60)
  }
  g.petYaw=yaw
  g.face=facing
  return
 }
 g.t=time
 g.fire=false
 g.attackAt=100
 g.lastStep=index===0?-7.8:index===1?0:time
 if(index===2&&time>=.68)g.treat=2.08
 if(index===3){
  g.attackAt=2.35
  g.warning=time>=.6&&time<2.35
  if(time>=.6)g.alertedAt=.6
 }
 if(index===4&&time>=.53)g.shield=3.53
 if(index===5){
  g.stride=time*18
  g.moving=g.petRunning=true
  g.pace=8
 }
 if(index===6){
  const t=time-.57
  g.jump=Math.max(0,t*(7.1-9.5*t))
  g.pos.y+=g.jump
  if(t>7.1/9.5)g.landed=.57+7.1/9.5
 }
 if(index===7&&time>=.66)g.hit=.66
 if(index===8&&time>=.54){
  g.t=.54
  g.cast()
  g.t=time
  if(time>=g.pulse+pulseTravel)g.deflected=g.pulse+pulseTravel
 }
 if(index===-1){
  g.attackAt=circuit
  g.warning=time>=circuit-warningLead&&time<circuit
  g.fire=time>=circuit&&time<circuit+breathLength
 }
}

const portraits={
 Smile:[25,27.8],
 Angry:[.66,2.96],
 Sad:[8,10.6],
 Laugh:[3,4.96]
}

const style=`
#studio{position:absolute;inset:0;pointer-events:none;color:#fff5da;font:14px system-ui;text-shadow:none;--edge:1px solid #e6c59273;--sun:#ffd689;--night:#21162eef}
#studio button,#studio a{font:inherit;color:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
#studio .barrel{background:var(--night);box-shadow:0 6px 28px #21102b50;border:var(--edge);border-radius:19px;pointer-events:auto}
#studio header{position:absolute;top:18px;left:20px;right:20px;display:grid;grid-template-columns:1fr auto auto;align-items:start;gap:10px;z-index:1}
#studio .caption{justify-self:start;padding:11px 17px;min-width:155px}
#studio .caption small{display:block;font:600 10px system-ui;letter-spacing:.15em;color:var(--sun);text-transform:uppercase;white-space:nowrap}
#studio h1{font:26px Georgia;letter-spacing:.01em;margin:4px 0 0;color:#fff4df}
#studio #picker{display:flex;align-items:center;gap:6px;margin:4px -6px -2px}
#studio #picker button{color:var(--sun);font:26px/1 Georgia;padding:2px 7px}
#studio select{cursor:pointer;min-width:152px;background:transparent;border:0;color:#fff4df;font:21px Georgia}
#studio option,#studio optgroup{color:#fff4df;background:#251e39;font:15px system-ui}
#studio optgroup{color:var(--sun)}
#studio .views{display:flex;gap:4px;padding:5px;border-radius:28px}
#studio .cameraTools{position:relative;justify-self:end}
#studio .cameraTools summary{padding:13px 16px;border-radius:24px;list-style:none;cursor:pointer}
#studio .cameraTools summary::-webkit-details-marker{display:none}
#studio .cameraTools summary::after{content:' ▾';color:var(--sun)}
#studio .cameraTools summary:hover,#studio .cameraTools[open] summary{color:var(--sun)}
#studio .cameraTools .angles{position:absolute;top:calc(100% + 7px);right:0;display:grid;gap:4px;padding:6px;min-width:134px}
#studio #recenter{position:absolute;right:0;top:calc(100% + 6px);padding:8px 13px;color:var(--sun)}
#studio #recenter:hover{background:#382945}
#studio details[open]+#recenter{display:none}
#studio button,#studio a{padding:8px 13px;border-radius:24px;white-space:nowrap}
#studio button:hover,#studio a:hover{background:#fff1d51c}
#studio [aria-pressed=true],#studio [aria-pressed=true]:hover{background:var(--sun);color:#29152d;font-weight:600}
#studio .dock{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);width:max-content;max-width:96vw;padding:11px 15px 9px}
#studio nav{display:flex;flex-wrap:wrap;justify-content:center;gap:3px}
#studio nav[hidden]{display:none}
#studio kbd{margin:0 7px 0 0;opacity:.68;font:11px system-ui;color:inherit}
#studio .dock{min-width:min(595px,96vw)}
#studio .playback{border-top:1px solid #e3b46740;margin-top:9px;padding-top:7px;display:flex;align-items:center;gap:9px}
#studio #toggle{background:var(--sun);color:#20142e;width:32px;height:32px;padding:0}
#studio svg{width:14px;height:14px;fill:currentColor}
#studio #playhead{flex:1;min-width:32px;accent-color:var(--sun);cursor:pointer;height:19px;touch-action:none}
#studio output{font:12px ui-monospace,monospace;color:var(--sun);min-width:44px}
#studio #cycle,#studio #speed{padding:5px 10px;font-size:13px}
#studio #listen{padding:5px;color:var(--sun)}
#studio #listen svg{width:18px;height:18px}
#studio .note{font-size:11px;opacity:.78}
@media(max-width:1020px){
 #studio{font-size:12px}#studio button,#studio a{padding:6px 9px}
 #studio .note{display:none}#studio nav button{flex:1;padding:5px 6px}
 #studio header{left:10px;right:10px;top:10px}#studio .dock{bottom:9px;padding:7px 10px}
 #studio .views{flex-wrap:wrap;justify-content:center}
 #studio .cameraTools summary{padding:11px 12px}
 #studio select{font-size:17px;min-width:124px}
}
@media(max-width:800px){
 #studio nav{display:flex}
 #studio nav button{min-width:17%}
 #studio header{grid-template-columns:auto auto;justify-content:center;align-items:center;gap:7px}
 #studio .views{grid-column:1/-1;grid-row:1;justify-self:center}
 #studio .caption{grid-row:2;justify-self:center}
 #studio .caption:has(~.cameraTools[hidden]){grid-column:1/-1}
 #studio .caption{display:flex;align-items:center;gap:12px;border-radius:14px}
 #studio #picker{margin:0}
 #studio h1{margin:0}
 #studio kbd{display:none}#studio nav button{padding:7px 1px;font-size:11px}
 #studio .dock{width:96vw}#studio .views{gap:0}
 #studio .caption{padding:7px 11px;min-width:92px}
 #studio .caption small{font-size:8px}
 #studio h1{font-size:18px}#studio .playback{gap:4px}
 #studio .views button,#studio .views a{padding:6px 8px}
}
@media(max-width:485px){
 #studio .views a{display:none}
 #studio .caption{min-width:80px}
 #studio .views button{padding:6px}
 #studio .caption:has(#take[hidden]){display:block}
 #studio .caption:has(#take[hidden]) small{text-align:center}
 #studio .cameraTools summary{padding:9px}
 #studio #cycle,#studio #speed{padding:5px}
}
@media(max-width:350px){
 #studio .views button{font-size:11px;padding:6px 3px}
}
@media(max-height:490px){
 #studio .dock{padding:5px 8px;bottom:4px}
 #studio nav{display:flex}#studio .playback{margin-top:3px;padding-top:3px}
 #studio kbd{display:none}#studio h1{font-size:18px}
 #studio .caption{padding:5px 10px}
 #studio .views{gap:0}#studio .views button,#studio .views a{padding:5px}
 #studio .note{display:none}
}`

const $=id=>document.getElementById(id)
const actors={heroine:'Heroine',toto:'Toto',dragon:'Dragon',monsters:'Monsters',shopkeepers:'Shopkeepers'}
// Numeric offsets use the same work cycles as the village. Always rebuild
// the worker's route at that time, including a seek from another clip.
const jobs={
 Baker:[['Mix',4.65,0],['Knead',3.8,6.2],['Roll dough',4,13.6],['Score loaf',4,19]],
 Mapmaker:[['Draw map',5,0]],
 Herbalist:[['Water',3.54,0],['Gather',3.9,23.9],['Grind',5.34,41.4],['Fill bottle',3.2,46.88]],
 Weaver:[['Stitch',4.71,0]],
 Innkeeper:[['Check in',4.19,0]],
 Grocer:[['Pick apples',11.2,0],['Carry crate',3.3,13]]
}
export const shopkeepers=neighbors.map(({name,role})=>({
 id:name.toLowerCase(),name,group:role,clips:[['Idle',4.1],['Greeting',3,'greet'],...jobs[role]]
}))
const collections={monsters,shopkeepers}
function sampleShopkeeper(g,shop,action,time,close){
 g.reset()
 const person=g.neighbors[shop]
 const working=typeof action==='number'
 g.t=time+(working?action:0)
 if(working){
  const path={Baker:delivery,Herbalist:tendGarden,Grocer:harvest}[person.role]
  if(path)Object.assign(person,path(g.t))
 }
 if(action==='greet'){
  const phrase=MathUtils.smoothstep(time,.2,.45)*(1-MathUtils.smoothstep(time,2.1,2.6))
  person.mouth=phrase*(.23+.15*Math.sin(time*16)+.08*Math.sin(time*9))
 }
 const {x,z}=person,y=ground(x,z)
 g.pos.set(x,y,z+6)
 const target=new Vector3(x,y+(close?1.93:working?1.34:1.43),z)
 const picking=person.role==='Grocer'&&working&&action===0
 if(!close&&picking)target.x-=.33
 return {target,shop,action,height:close?1.02:working?1.86:1.72,width:close?.99:picking?1.62:1.31}
}
const takes={
 heroine:clips.slice(0,9),
 toto:[['Greeting',4.6,1],['Stand',4,0],['Sit',4,0],['Woof',1.55,1,1.85],
  ['Treat',3.1,2],['Run',4.4,5],['Sniff',4.85,9]],
 dragon:[['Flight',circuit+2.4,0],...Object.entries(portraits).map(([name,[a,b]])=>[name,b-a,a]),
  ['Roll',3.7,4.6],['Loop',5.2,11.6],['Land',7.6,touchdown-2.1]]
}

export function studioClips(actor,member=0){
 return collections[actor]?.[member]?.clips??takes[actor]
}
export function studioSample(g,view){
 const {actor,monster,shop,index,time}=view
 if(actor==='monsters')return sampleMonster(g,monsters[monster],index,time)
 if(actor==='shopkeepers')return sampleShopkeeper(g,shop,shopkeepers[shop].clips[index][2],time,view.close)
 const [name,,source,start=0]=studioClips(actor)[index]
 if(actor==='dragon')sample(g,-1,time+source)
 else if(actor==='toto'){
  sample(g,source,time+start)
  if(name==='Stand')g.lastStep=time
  if(name==='Sit')g.lastStep=time-6
 }else sample(g,index,time)
}

export function studio(stage,canvas,character){
 const labels={...actors,heroine:character.gender?'Hero':'Heroine'}
 const call=label=>character.pet&&label==='Woof'?'Meow':label
 document.title='Moonstone Chronicles · Character studio'
 $('hud').remove()
 const root=document.createElement('section')
 root.id='studio'
 root.innerHTML=`<style>${style}</style>
 <header>
  <div class="caption barrel">
   <small id="subject"></small><h1 id="take"></h1>
   <div id="picker" hidden>
    <button id="previous" aria-label="Previous character">‹</button>
    <select id="species" aria-label="Character"></select>
    <button id="next" aria-label="Next character">›</button>
   </div>
  </div>
  <div class="views barrel">${Object.entries(labels).map(([id,label])=>'<button data-actor="'+id+'">'+label+'</button>').join('')}
   <a href="./index.html">Play ↗</a>
  </div>
  <details class="cameraTools" id="framing">
   <summary class="barrel">Camera</summary>
   <div class="angles barrel">
    <button id="bodyView">Full body</button><button id="faceView">Face</button>
   </div>
  </details>
  <button class="barrel" id="recenter" title="Reset angle and zoom (R)">↺ Reset view</button>
 </header>
 <div class="dock barrel">
  <nav id="takes" aria-label="Animations"></nav>
  <div class="playback"><button id="toggle"></button>
   <input type="range" min="0" step=".01" id="playhead" aria-label="Scene time">
   <output id="seconds"></output><button id="speed">1×</button>
   <button id="cycle">Auto tour</button><button id="listen"></button><span class="note">Drag to rotate · Scroll to zoom</span>
  </div>
 </div>`
 document.body.append(root)
 const mode=new URLSearchParams(location.search).get('studio')
 const selected=monsters.findIndex(m=>m.id===mode)
 const keeper=shopkeepers.findIndex(m=>m.id===mode)
 const actor=selected>=0||mode==='monsters'?'monsters':keeper>=0||mode==='shopkeepers'?'shopkeepers':
  mode==='sniff'||mode==='toto'?'toto':mode==='dragon'?'dragon':'heroine'
 const key='moonstone.studio.'+mode
 const sounds=soundscape(character),slider=$('playhead')
 const v={actor,monster:Math.max(selected,0),shop:Math.max(keeper,0),index:mode==='sniff'?6:mode==='draw'?4:mode==='ouch'?7:0,
  time:0,playing:true,auto:!mode,speed:mode==='draw'?.5:1}
 const memberKey=(view=v)=>view.actor==='shopkeepers'?'shop':'monster'
 const list=(view=v)=>studioClips(view.actor,view[memberKey(view)])
 const hasFraming=()=>v.actor==='heroine'||v.actor==='shopkeepers'
 function camera(){
  const [name,,action]=list()[v.index]
  const dragon=v.actor==='dragon',dog=v.actor==='toto',monster=v.actor==='monsters'
  const mood=dragon&&portraits[name]?name:null
  Object.assign(v,{dog,dragon,mood,yaw:0,pitch:.062,zoom:1,adjusted:false,close:!['Ward','Pulse','Run','Leap'].includes(name)||dog})
  if(v.actor==='shopkeepers'){
   const work=typeof action==='number'
   v.close=false
   if(work){
    v.yaw=name==='Pick apples'?.56:name==='Fill bottle'?.36:-.32
    v.pitch=name==='Fill bottle'?.15:.265
   }
  }
  if(mood)v.yaw=-.81
  if(name==='Ward')v.yaw=-.52
  if(name==='Sniff')Object.assign(v,{yaw:-.31,pitch:.065,zoom:.86})
  if(name==='Roll')v.yaw=-.66
  if(name==='Loop')v.yaw=.59
  if(name==='Land')Object.assign(v,{yaw:-.21,pitch:.17,zoom:1.28})
  if(monster){
   const attack=typeof action==='number'
   v.yaw=attack?-.92:-.2
   v.pitch=attack?.32:.105
  }
 }
 camera()
 if(mode==='back')Object.assign(v,{yaw:Math.PI,zoom:.82,adjusted:true})
 try{
  const saved=JSON.parse(sessionStorage.getItem(key))
  if(saved?.actor&&list(saved)?.[saved.index])Object.assign(v,saved)
 }catch{}
 function save(){
  try{sessionStorage.setItem(key,JSON.stringify(v))}catch{}
 }
 window.addEventListener('pagehide',save)
 let dirty=true,last=performance.now(),previousTime=0
 // The simulation replays from the start when seeking. Only play cues
 // crossed by this frame, never the entire replay or a paused seek.
 const g=new Game((kind,name,point)=>{
  if(kind==='monster'&&g.t>previousTime&&v.playing&&!sounds.muted)sounds.monster(g,name,point)
 },stage.flowers)
 const pressed=(btn,value)=>btn.setAttribute('aria-pressed',value)
 const framing=$('framing')
 function cameraControls(){
  framing.hidden=!hasFraming()
  $('recenter').hidden=!v.adjusted
  pressed($('faceView'),v.close)
  pressed($('bodyView'),!v.close)
 }
 let shown,previousCollection
 function update(){
  dirty=true
  const clips=list(),collection=collections[v.actor],member=v[memberKey()]
  const entry=collection?.[member]
  const [name,length]=clips[v.index]
  if(shown!==clips){
   shown=clips
   $('takes').innerHTML=clips.map(([label],i)=>'<button><kbd>'+(i+1)+'</kbd>'+call(label)+'</button>').join('')
   Array.from($('takes').children).forEach((btn,i)=>btn.onclick=()=>choose(i))
  }
  Array.from($('takes').children).forEach((btn,i)=>pressed(btn,i===v.index))
  for(const button of root.querySelectorAll('[data-actor]'))pressed(button,button.dataset.actor===v.actor)
  $('subject').textContent='✦ '+(entry?entry.group+' · '+(member+1)+' / '+collection.length:labels[v.actor])
  $('take').hidden=!!entry
  $('take').textContent=call(name)
  $('picker').hidden=!entry
  if(collection&&previousCollection!==collection){
   previousCollection=collection
   const groups=[...new Set(collection.map(m=>m.group))]
   $('species').innerHTML=groups.map(group=>'<optgroup label="'+group+'">'+collection.map((m,i)=>
    m.group===group?'<option value="'+i+'">'+m.name+'</option>':'').join('')+'</optgroup>').join('')
  }
  if(entry)$('species').value=member
  cameraControls()
  slider.max=length
  pressed($('cycle'),v.auto&&!v.dragon)
  $('cycle').textContent=v.dragon?'Fly back':'Auto tour'
  const toggle=$('toggle')
  toggle.title=(v.playing?'Pause':'Play')+' (Space)'
  toggle.setAttribute('aria-label',toggle.title)
  toggle.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(v.playing?'M5 3h5v18H5zM14 3h5v18h-5z':'M4 2l18 10-18 10z')+'"/></svg>'
  $('speed').textContent=v.speed+'×'
  save()
 }
 function choose(i,auto=false){
  framing.open=false
  const count=list().length
  v.index=(i+count)%count
  v.time=0
  v.playing=true
  v.auto=auto
  sounds.reset()
  camera()
  update()
 }
 function switchActor(id){
  v.actor=id
  choose(0)
 }
 function stepMember(step,auto=false){
  const key=memberKey(),count=collections[v.actor].length
  v[key]=(v[key]+step+count)%count
  choose(0,auto)
 }
 for(const button of root.querySelectorAll('[data-actor]'))button.onclick=()=>switchActor(button.dataset.actor)
 $('species').onchange=e=>{v[memberKey()]=Number(e.target.value);choose(0);e.target.blur()}
 $('previous').onclick=()=>stepMember(-1)
 $('next').onclick=()=>stepMember(1)
 function changeFraming(close){
  v.close=close
  v.zoom=1
  framing.open=false
  update()
 }
 $('bodyView').onclick=()=>changeFraming(false)
 $('faceView').onclick=()=>changeFraming(true)
 document.addEventListener('pointerdown',e=>{if(!framing.contains(e.target))framing.open=false})
 const listen=$('listen')
 function speaker(){
  listen.title=sounds.muted?'Enable sounds (M)':'Mute sounds (M)'
  listen.setAttribute('aria-label',listen.title)
  listen.innerHTML='<svg viewBox="0 0 24 24"><path d="M2 8H6L12 3V21L6 16H2Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="'+(sounds.muted?'M16 8L23 16M23 8L16 16':'M15 8Q19 12 15 16 M18 5Q25 12 18 19')+'"/></svg>'
 }
 sounds.toggle()
 speaker()
 listen.onclick=()=>{sounds.ready();sounds.toggle();speaker()}
 $('recenter').onclick=()=>{
  const close=v.close
  camera()
  v.close=close
  framing.open=false
  update()
 }
 $('speed').onclick=()=>{v.speed=v.speed===1?.5:v.speed===.5?.25:1;update()}
 $('cycle').onclick=()=>{
  if(v.dragon){choose(0);v.time=circuit-3.5}
  else v.auto=!v.auto
  v.playing=true;update()
 }
 $('toggle').onclick=()=>{v.playing=!v.playing;if(!v.playing)sounds.reset();update()}
 slider.oninput=()=>{v.time=Number(slider.value);v.playing=false;sounds.reset();update()}
 let drag
 function adjustCamera(){
  if(!v.adjusted){
   v.adjusted=true
   cameraControls()
  }
  dirty=true
 }
 canvas.onpointerdown=e=>{
  drag=e
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(!drag||drag.pointerId!==e.pointerId)return
  v.yaw-=(e.clientX-drag.clientX)*.009
  v.pitch=MathUtils.clamp(v.pitch+(e.clientY-drag.clientY)*.006,-.18,.68)
  drag=e
  adjustCamera()
 }
 canvas.onlostpointercapture=()=>{drag=null;save()}
 canvas.onwheel=e=>{
  e.preventDefault()
  v.zoom=MathUtils.clamp(v.zoom*Math.exp(-.001*e.deltaY),.68,2.2)
  adjustCamera()
 }
 window.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target===$('species'))return
  const k=e.key.toLowerCase()
  if(k==='escape')framing.open=false
  if(k===' '){e.preventDefault();if(!e.repeat)$('toggle').click()}
  if(k==='c'){
   if(!hasFraming())switchActor('heroine')
   else changeFraming(!v.close)
  }
  if(k==='m'&&!e.repeat)listen.click()
  if(k==='t')switchActor('toto')
  if(k==='d')switchActor('dragon')
  if(k==='b')switchActor('monsters')
  if(k==='s')switchActor('shopkeepers')
  if(k==='r')$('recenter').click()
  if(k==='h'){root.hidden=!root.hidden;dirty=true}
  if(k==='arrowright'||k==='arrowleft'){
   if(e.target===slider)return
   const step=k==='arrowright'?1:-1
   if(collections[v.actor])stepMember(step)
   else choose(v.index+step)
  }
  if(/^[1-9]$/.test(k)&&Number(k)<=list().length)choose(Number(k)-1)
  if(k==='0'&&v.dog)choose(6)
  if(k==='q'&&!e.repeat){v.actor='heroine';choose(8)}
 }
 window.addEventListener('resize',()=>{dirty=true})
 function frame(now){
  const dt=MathUtils.clamp((now-last)/1000,0,.1)
  last=now
  if(v.playing||dirty){
   previousTime=v.time
   if(v.playing)v.time+=dt*v.speed
   const length=Number(slider.max)
   if(v.time>length){
    previousTime=0
    if(v.auto&&!v.dragon){
     const next=v.index+1
     if(collections[v.actor]&&next===list().length)stepMember(1,true)
     else choose(next,true)
    }else{
     v.time-=length
     sounds.reset()
     update()
    }
   }
   const subject=studioSample(g,v)
   if(v.playing&&!sounds.muted){
    if(v.dog)sounds.puppy(g)
    if(v.actor==='heroine')sounds.costume(g)
    if(v.dragon||v.actor==='heroine'&&v.index===3)sounds.dragon(g)
   }
   const bottom=root.hidden?0:root.querySelector('.dock').getBoundingClientRect().height+24
   const top=root.hidden?0:root.querySelector('header').getBoundingClientRect().bottom+8
   stage.preview(g,v,bottom,subject,top)
   slider.value=v.time
   $('seconds').textContent=v.time.toFixed(2)+'s'
   dirty=false
  }
  requestAnimationFrame(frame)
 }
 update()
 frame(last)
 $('loading').remove()
}
