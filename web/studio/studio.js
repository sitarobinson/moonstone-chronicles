// Standalone rehearsal view. Only the game inputs are scripted here. Facial
// animation, joints, materials and lighting come from the playable scene.
import {genders,original,saveCharacter} from '../characters/character.js'
import {monsters,sampleMonster} from './monsterStudio.js'
import {Game,ground} from '../../game.js'
import {MathUtils,Vector3} from 'three'
import {villageCast} from '../characters/villagers/villagers.js'
import {residents} from '../characters/villagers/residents.js'
import {delivery,tendGarden,harvest,neighbors} from '../gameplay/neighbors.js'
import {soundscape} from '../../sound.js'
import {touchdown,circuit,warningLead,breathLength,pulseTravel} from '../gameplay/patrol.js'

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

const $=id=>document.getElementById(id)
const travelers=['heroine','hero']
const labels={traveler:'Traveler & Companion',dragon:'Dragon',monsters:'Monsters',shopkeepers:'Villagers'}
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
export const shopkeepers=villageCast.map(({person:{name,role},shop})=>{
 // Both shifts at the same counter share a menu group and work clips.
 const group=neighbors[shop]?.role??role
 return {id:name.toLowerCase(),name,group,clips:[['Idle',4.1],['Greeting',3,'greet'],...(jobs[group]??[])]}
})
const collections={monsters,shopkeepers}
function sampleShopkeeper(g,shop,action,time,close){
 g.reset()
 const member=villageCast[shop]
 if(member.person.afterFeast)g.home.moved=true
 const person=member.local===undefined?g.neighbors[member.shop]:g.locals[member.local]
 // The day and night clerks share the same desk and simulation slot.
 if(person.name!==member.person.name)Object.assign(person,member.person)
 const design=residents[person.name],size=design?.size??1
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
 const headY=design?.headY??2
 const aim=close?headY-.07:working?1.34:headY*.5+.43
 const target=new Vector3(x,y+size*aim,z)
 const picking=person.role==='Grocer'&&working&&action===0
 if(!close&&picking)target.x-=.33
 return {target,shop,action,height:size*(close?1.02:working?1.86:1.72),width:size*(close?.99:picking?1.62:1.31)}
}
const travelerClips=clips.slice(0,9)
const takes={
 heroine:travelerClips,hero:travelerClips,
 toto:[['Greeting',4.6,1],['Stand',4,0],['Sit',4,0],['Woof',1.55,1,1.85],
  ['Treat',3.1,2],['Run',4.4,5],['Sniff',4.85,9]],
 dragon:[['Flight',circuit+2.4,0],...Object.entries(portraits).map(([name,[a,b]])=>[name,b-a,a]),
  ['Roll',3.7,4.6],['Loop',5.2,11.6],['Land',7.6,touchdown-2.1],
  ['Fire Breath',warningLead+breathLength+.7,circuit-warningLead]]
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
 }else{
  sample(g,index,time)
  if(view.detail==='pair')g.pet.set(g.pos.x+1.44,g.pos.y-g.jump,g.pos.z+.08)
 }
}

export function studio(stage,canvas,character,createStudioDesigner){
 // Preview changes never replace the player's look until an explicit save.
 const draft={...character}
 const call=label=>draft.pet&&label==='Woof'?'Meow':label
 document.title='Moonstone Chronicles · Character studio'
 $('hud').remove()
 $('creator').remove()
 const root=document.createElement('section')
 root.id='studio'
 root.innerHTML=`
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
  <div class="studioTools" id="studioTools">
   <button id="showOptions" class="barrel" aria-controls="designer" aria-label="Customize character">Customize</button>
   <details class="cameraTools" id="framing">
    <summary class="barrel">Camera</summary>
    <div class="angles barrel">
     <button id="bodyView">Full body</button><button id="faceView">Face</button>
     <button id="gearView">Gear details</button><button id="pairView">Show both</button>
    </div>
   </details>
   <button class="barrel" id="recenter" title="Reset angle and zoom (R)" aria-label="Reset view">
    <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
     <path d="M3 4v6h6M3.5 10a8.5 8.5 0 1 1 1 6.5"/>
    </svg>
   </button>
  </div>
 </header>
 <div class="studioMain">
  <div id="studioPreview"></div>
  <section id="designer" aria-label="Customize character" hidden></section>
 </div>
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
 const actor=selected>=0||mode==='monsters'?'monsters':keeper>=0||mode==='villagers'||mode==='shopkeepers'?'shopkeepers':
  mode==='sniff'||mode==='toto'?'toto':mode==='dragon'||mode==='fire'?'dragon':
  travelers.includes(mode)?mode:travelers[draft.gender]
 const key='moonstone.studio.'+mode
 const sounds=soundscape(draft),slider=$('playhead')
 const v={actor,monster:Math.max(selected,0),shop:Math.max(keeper,0),index:mode==='fire'?takes.dragon.findIndex(([name])=>name==='Fire Breath'):mode==='sniff'?6:mode==='draw'?4:mode==='ouch'?7:0,
  time:0,playing:true,auto:!mode,speed:mode==='draw'?.5:1}
 const memberKey=(view=v)=>view.actor==='shopkeepers'?'shop':'monster'
 const list=(view=v)=>studioClips(view.actor,view[memberKey(view)])
 const isTraveler=()=>travelers.includes(v.actor)
 const currentTab=()=>isTraveler()||v.dog?'traveler':v.actor
 const hasFraming=()=>isTraveler()||v.actor==='shopkeepers'
 function camera(){
  const [name,,action]=list()[v.index]
  const dragon=v.actor==='dragon',dog=v.actor==='toto',monster=v.actor==='monsters'
  const mood=dragon&&portraits[name]?name:null
  Object.assign(v,{dog,dragon,mood,detail:null,yaw:0,pitch:.062,zoom:1,adjusted:false,close:!['Idle','Ward','Pulse','Run','Leap'].includes(name)||dog})
  if(v.actor==='shopkeepers'){
   const work=typeof action==='number'
   v.close=false
   if(work){
    v.yaw=name==='Pick apples'?.56:name==='Fill bottle'?.36:-.32
    v.pitch=name==='Fill bottle'?.15:.265
   }
  }
  if(mood)v.pitch=.015
  if(name==='Fire Breath')Object.assign(v,{detail:'fire',yaw:.67,pitch:-.26})
  if(name==='Ward')v.yaw=-.52
  if(name==='Sniff')Object.assign(v,{yaw:-.31,pitch:.065,zoom:.86})
  if(name==='Roll')v.yaw=-.66
  if(name==='Loop')v.yaw=.59
  if(name==='Land')Object.assign(v,{yaw:-.386,pitch:.05,zoom:1.49})
  if(monster){
   const attack=typeof action==='number'
   v.yaw=attack?-.92:-.2
   v.pitch=attack?.32:.105
  }
 }
 camera()
 if(mode==='back')Object.assign(v,{close:true,yaw:Math.PI,zoom:.82,adjusted:true})
 try{
  const saved=JSON.parse(sessionStorage.getItem(key))
  if(saved?.actor&&list(saved)?.[saved.index]&&(!travelers.includes(mode)||saved.actor===mode))Object.assign(v,saved)
 }catch{}
 if(isTraveler()&&v.actor!==travelers[draft.gender]){
  draft.gender=travelers.indexOf(v.actor)
  stage.customize({...draft})
 }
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
 const framing=$('framing'),species=$('species')
 function cameraControls(){
  framing.hidden=!hasFraming()
  $('recenter').hidden=!v.adjusted
  pressed($('faceView'),v.close)
  pressed($('bodyView'),!v.close&&!v.detail)
  $('gearView').hidden=$('pairView').hidden=!isTraveler()
  pressed($('gearView'),v.detail==='gear')
  pressed($('pairView'),v.detail==='pair')
  $('studioTools').hidden=currentTab()!=='traveler'&&framing.hidden&&!v.adjusted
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
  for(const button of root.querySelectorAll('[data-actor]'))pressed(button,button.dataset.actor===currentTab())
  $('take').hidden=!!entry
  $('take').textContent=call(name)
  $('picker').hidden=!entry
  if(collection&&previousCollection!==collection){
   previousCollection=collection
   const groups=[...new Set(collection.map(m=>m.group))]
   species.innerHTML=groups.map(group=>'<optgroup label="'+group+'">'+collection.map((m,i)=>
    m.group===group?'<option value="'+i+'">'+m.name+'</option>':'').join('')+'</optgroup>').join('')
  }
  if(entry)species.value=member
  const subject=entry?entry.group+' · '+(species.selectedIndex+1)+' / '+collection.length:
   isTraveler()?genders[draft.gender]:v.dog?'Toto':labels[v.actor]
  $('subject').textContent='✦ '+subject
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
  const pair=isTraveler()&&v.detail==='pair'
  const count=list().length
  v.index=(i+count)%count
  v.time=0
  v.playing=true
  v.auto=auto
  sounds.reset()
  camera()
  if(pair){v.detail='pair';v.close=false}
  update()
 }
 const panel=$('designer'),showOptions=$('showOptions'),preview=$('studioPreview')
 const designer=createStudioDesigner(panel)
 let expanded=true,step=v.dog?4:0,status=''
 function options(){
  showOptions.hidden=currentTab()!=='traveler'
  panel.hidden=showOptions.hidden||!expanded
  showOptions.setAttribute('aria-expanded',String(!panel.hidden))
  dirty=true
  if(panel.hidden)return
  designer({draft,step,page,change,status,
   reset(){
    apply({...original,gender:draft.gender})
    page(v.dog?4:0)
   },
   save(){
    status=saveCharacter(draft)?'Character saved':'Storage unavailable'
    options()
   }
  })
 }
 // The cast compares old and new options to decide which parts to rebuild.
 function apply(changes){
  if(changes.pet!==undefined&&changes.pet!==draft.pet)shown=null
  Object.assign(draft,changes)
  stage.customize({...draft})
  status=''
 }
 function change(field,id){
  if(field==='gender')return switchActor(travelers[id])
  apply({[field]:id})
  if(field==='style')changeFraming(true)
  else update()
  options()
 }
 function page(index){
  const id=index===4?'toto':travelers[draft.gender]
  if(id!==v.actor)switchActor(id,index)
  else{
   step=index
   if(!v.dog)changeFraming(step===1)
   else update()
   options()
  }
  $('features').scrollTop=0
 }
 function switchActor(id,tab=id==='toto'?4:0){
  if(id===v.actor)return
  const compare=isTraveler()&&travelers.includes(id)
  v.actor=id
  if(isTraveler()&&id!==travelers[draft.gender])apply({gender:travelers.indexOf(id)})
  // The travelers share clips, so a paused pose and camera can be compared.
  if(compare)update()
  else{
   step=tab
   choose(0)
   if(isTraveler()&&step===1)changeFraming(true)
  }
  options()
 }
 showOptions.onclick=()=>{
  expanded=!expanded
  framing.open=false
  options()
 }
 function stepMember(step,auto=false){
  // Follow the grouped menu order while retaining the original rig indices.
  const count=species.options.length
  v[memberKey()]=Number(species.options[(species.selectedIndex+step+count)%count].value)
  choose(0,auto)
 }
 for(const button of root.querySelectorAll('[data-actor]'))button.onclick=()=>{
  const tab=button.dataset.actor
  if(tab!=='traveler')return switchActor(tab)
  expanded=true
  if(isTraveler())options()
  else switchActor(travelers[draft.gender])
 }
 species.onchange=e=>{v[memberKey()]=Number(e.target.value);choose(0);e.target.blur()}
 $('previous').onclick=()=>stepMember(-1)
 $('next').onclick=()=>stepMember(1)
 function changeFraming(close,detail=null){
  v.close=close
  v.detail=detail
  v.zoom=1
  framing.open=false
  update()
 }
 $('bodyView').onclick=()=>changeFraming(false)
 $('faceView').onclick=()=>changeFraming(true)
 $('gearView').onclick=()=>changeFraming(false,'gear')
 $('pairView').onclick=()=>changeFraming(false,'pair')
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
  const {close,detail}=v
  camera()
  Object.assign(v,{close,detail})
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
  if(e.altKey||e.ctrlKey||e.metaKey||e.target===species)return
  const k=e.key.toLowerCase()
  if(k==='escape'){
   if(framing.open)framing.open=false
   else if(!panel.hidden){showOptions.click();showOptions.focus()}
  }
  if(k===' '&&e.target.matches('button:focus-visible,summary:focus-visible'))return
  if(k===' '){e.preventDefault();if(!e.repeat)$('toggle').click()}
  if(k==='c'){
   if(!hasFraming())switchActor(travelers[draft.gender])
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
  if(k==='q'&&!e.repeat){switchActor(travelers[draft.gender]);choose(8)}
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
    if(isTraveler())sounds.costume(g)
    if(v.dragon||isTraveler()&&v.index===3)sounds.dragon(g)
   }
   const box=(root.hidden?canvas:preview).getBoundingClientRect()
   stage.preview(g,v,box,subject)
   slider.value=v.time
   $('seconds').textContent=v.time.toFixed(2)+'s'
   dirty=false
  }
  requestAnimationFrame(frame)
 }
 options()
 update()
 frame(last)
 $('loading').remove()
}
