import {tracks} from './web/score.js'
import {soundscape} from './sound.js'
import * as T from 'three'
import {Game,potionPrice} from './game.js'
import {gate,entrance,regions,temples,guardians,rivals} from './web/reaches.js'
import {outfits} from './web/wardrobe.js'
import {conversation,replies,orchardCycle,gardenCycle,shelfTime,shelfSize} from './web/neighbors.js'
import {sites,world,stairCorners} from './web/sites.js'
import {createStage} from './web/stage.js'
import {createEditor} from './web/creator.js'
import {loadCharacter,pigment} from './web/character.js'
import {studio} from './web/studio.js'
import {opening,moonstoneAnswer} from './web/prologue.js'
import {bellSequence} from './web/bell.js'
import {createMap} from './web/map.js'

const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
function icon(i){
 if(i==='note')return '<span class="spark" aria-hidden="true">♪</span>'
 if(i==='star')return '<span class="spark" aria-hidden="true">★</span>'
 if(i===1)return '<span class="spark">✦</span>'
 if(i===8)return '<span class="gem"></span>'
 return '<span class="relic" style="--x:'+(i%4)*100/3+'%;--y:'+Math.floor(i/4)*100+'%"></span>'
}
const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const inStudio=new URLSearchParams(location.search).has('studio')
const character=loadCharacter()
const stage=createStage(renderer,inStudio,character)
window.onresize=stage.resize
if(inStudio)studio(stage,canvas,character)
else play()

function play(){
const sounds=soundscape(character)
let listening=false,selection=-1,volume=60
try{volume=Number(localStorage.getItem('moonstone.volume')??60)}catch{}
const ready=sounds.ready

let speaker=null,fitting=null,response=null,interlude=null
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function toast(msg,i){
 const note=document.createElement('div')
 note.className='toast';note.innerHTML=icon(i)+msg
 $('toasts').append(note);setTimeout(()=>note.remove(),3600)
}
function event(type,msg,i){
 if(type==='monster')return sounds.monster(game,msg,i)
 if(type==='note'){
  sounds.event(type,i)
  return toast(msg,'note')
 }
 if(type==='answer'||type==='bell'&&game.reaches.area===0){
  stopInput()
  $('hud').hidden=true
  $('interlude').hidden=false
  $('interlude').style.setProperty('--fade',0)
  const scene=type==='answer'?moonstoneAnswer:bellSequence
  interlude={clip:scene(stage,sounds,game.t,$('interlude'),reduced.matches),msg,type}
  return
 }
 if(type==='talk'){
  speaker=msg
  return panel('talk')
 }
 sounds.event(type==='threshold'?'door':type,i==='star'?8:i)
 if(type==='threshold'){
  if(!reduced.matches)
   canvas.animate([{opacity:0},{opacity:1}],{duration:370,easing:'ease-out'})
  return
 }
 if(type==='burst'||type==='damage'||type==='door'||type==='pulse')return
 toast(msg,i)
}
const params=new URLSearchParams(location.search)
const game=new Game(event,stage.flowers,!params.has('dragon'))
// Optional walk-up preview. Restart always returns to ordinary play.
const crossing=params.has('crossing')
const region=params.has('region')
const preview=region?Number(params.get('region'))-1:crossing?Number(params.get('crossing')):params.has('bell')?0:Number(params.get('temple'))-1
if(Number.isInteger(preview)&&preview>=(crossing?1:0)&&preview<temples.length){
 const r=game.reaches
 game.count=3
 game.opened.fill(true)
 game.collected.fill(true)
 game.lid.fill(1)
 game.done=preview>0
 for(let j=0;j<preview;j++){
  r.bosses[j].hp=0
  r.visited[j]=r.crossed[j]=true
 }
 if(preview>=(region?2:1))r.lit=3
 if(preview>=(crossing?3:2))r.sprouted.fill(true)
 if(preview>=(region?3:2))for(const w of r.wisps)w.hp=0
 if(!region&&preview===3)r.fires.fill(true)
 if(region){
  if(preview)r.travel(game,preview)
  if(params.has('front'))game.yaw=Math.PI-game.face
  if(preview===1&&params.has('bramble')){
   const shell=r.rollers[0]
   game.pos.copy(shell.pos)
   game.pos.x-=7.25
   game.pet.copy(game.pos)
   game.pet.z+=1.15
   game.yaw=Math.PI/2
   game.face=-game.yaw
   shell.next=3.3
   r.survey(game.pos)
  }
  if(preview===2&&params.has('wisp')){
   const wisp=r.wisps[params.get('wisp')==='2'?1:0]
   game.pos.copy(wisp.pos)
   game.pos.x+=3.25
   game.pos.z+=4.75
   game.pet.copy(game.pos)
   game.pet.x+=1
   game.face=Math.atan2(3.25,4.75)
   r.survey(game.pos)
  }
 }else if(crossing)r.travel(game,preview-1,{road:true})
 else if(params.has('bell')){
  r.trial.room=2
  r.boss.hp=1
  r.travel(game,0,{temple:true})
 }
 else{
  if(preview)r.travel(game,preview,{north:true})
  game.pos.copy(preview?entrance:gate)
  game.pos.z+=preview?6.1:10
  game.pos.y=game.groundAt(game.pos.x,game.pos.z)
  game.pet.copy(game.pos)
  game.pet.x+=1
  game.yaw=game.face=0
  r.survey(game.pos)
  if(params.has('inside')){
   game.enterGate()
   if(preview===3&&params.has('chimes')){
    r.trial.lights[0]=r.trial.lights[1]=true
    game.pos.copy(r.plates[2])
   }else if(params.has('stairs')){
    r.trial.lights.fill(true)
    if(params.has('guardian')){
     r.trial.room=1
     for(const foe of r.trial.guards)foe.hp=0
    }
    game.pos.z=-3.1
    game.pos.x+=1.83
   }else if(params.has('exit')){
    game.yaw=Math.PI
    game.face=-game.yaw
    game.pos.z=2.41
    game.pos.x-=1.83
   }
   game.pet.copy(game.pos)
   game.pet.x+=1
  }
 }
}
// Preview links go straight to their own scene. Storage may be disabled offline.
const storyKey='moonstone.introSeen'
let seen=false
try{seen=localStorage.getItem(storyKey)==='1'}catch{}
let intro=params.has('intro')||params.has('creator')||(!params.size&&!seen)?opening(stage,sounds):null
function finishIntro(){
 intro.close()
 intro=null
 try{localStorage.setItem(storyKey,'1')}catch{}
 stopInput()
 stage.frame(game,0)
 hud()
 last=performance.now()
}
$('audioStart').onclick=()=>{
 ready()
 intro.start()
}
$('skip').onclick=finishIntro
$('advance').onclick=()=>intro?.next()
const atlas=createMap(game,stage,()=>panel())
const pointers=new Map()
let paused=false,focus=false,rightMouse=false
const editor=createEditor(stage,canvas,character,(save,stored)=>{
 if(save){
  game.outfit=game.totoOutfit=0
  game.match=true
 }
 if(intro){
  $('story').hidden=false
  if(save)$('localWarning').hidden=stored
  $('audioStart').focus()
 }else{
  $('hud').hidden=false
  stage.frame(game,0)
  if(!stored)toast('Your look lasts for this session. Storage is unavailable.',1)
 }
 last=performance.now()
})
function customize(){
 if(paused)panel()
 stopInput()
 $('story').hidden=$('hud').hidden=true
 editor.show()
}
$('customize').onclick=customize
function stopInput(){
 pointers.clear()
 game.keys.clear()
 game.turnTime=0
 game.touchF=game.touchR=0
 rightMouse=false
}
function finishScene(){
 if(!interlude)return
 const {clip,msg,type}=interlude
 interlude=null
 clip.close()
 $('interlude').hidden=true
 $('hud').hidden=false
 stopInput()
 stage.frame(game,0,focus)
 hud()
 if(!reduced.matches)canvas.animate([{opacity:0},{opacity:1}],{duration:360})
 if(type==='bell')sounds.event('note',0)
 toast(type==='bell'?msg+' · The first note from Father’s journal':msg,'note')
 last=performance.now()
}
$('skipScene').onclick=finishScene
function restart(){
 stopInput()
 focus=false
 arrivalName=''
 game.reset()
 sounds.reset()
 panel()
 $('toasts').replaceChildren()
 stage.frame(game,0,false)
 $('hud').classList.toggle('hidden',false)
 hud()
 last=performance.now()
}
const hearts=$('hearts')
hearts.innerHTML=Array.from({length:5},()=>`
 <svg viewBox="0 0 32 30" aria-hidden="true">
  <use href="#heart" fill="#3e223c" stroke="#47172b" stroke-width="4" stroke-linejoin="round"/>
  <g class="fill">
   <use href="#heart" fill="url(#ruby)"/>
   <path d="M6.5 10Q7 6 11 6.5" stroke="#fff0d2" stroke-width="2.6" stroke-linecap="round" fill="none"/>
  </g>
  <use href="#heart" fill="none" stroke="#ffe3a0" stroke-width="1.65" stroke-linejoin="round"/>
 </svg>`).join('')
const fills=hearts.querySelectorAll('.fill')
let shownHealth
const ticks=[]
for(let i=-12;i<=12;i++){
 const tick=document.createElement('b'),label=document.createElement('span')
 $('scale').append(tick,label);ticks.push({i,tick,label})
}
let arrivalName='',arrivalTime=0
function showArrival(r,t){
 const sign=$('arrival')
 if(arrivalName!==r.title){
  arrivalName=r.title
  arrivalTime=t
  sign.querySelector('span').textContent=arrivalName
 }
 const age=t-arrivalTime
 sign.hidden=age>=3.2||game.room>=0
 if(!sign.hidden)sign.style.opacity=T.MathUtils.smoothstep(age,0,.35)*(1-T.MathUtils.smoothstep(age,2.3,3.2))
}
function hud(){
 const {yaw,pos,objective,hp,energy,t}=game
 if(hp!==shownHealth){
  const value=hp/20
  hearts.setAttribute('aria-valuenow',value)
  hearts.setAttribute('aria-valuetext',value+' of 5 hearts')
  fills.forEach((fill,j)=>{
   const empty=1-T.MathUtils.clamp(value-j,0,1)
   fill.style.clipPath='inset(0 '+empty*100+'% 0 0)'
  })
  shownHealth=hp
 }
 $('energy').style.width=energy+'%'
 $('damage').style.opacity=Math.max(0,1-(t-(game.hit??-2))*2)
 const r=game.reaches
 showArrival(r,t)
 $('compass').hidden=game.sleeping
 $('warning').classList.toggle('temple',r.active)
 $('warning').hidden=!game.warning||game.room>=0
 $('actions').hidden=game.sleeping||game.room>=0
 $('jump').hidden=game.room>=0
 const bomb=$('bomb')
 bomb.disabled=game.bombReady>t
 bomb.querySelector('span').textContent=bomb.disabled?Math.ceil(game.bombReady-t)+'s':'Star Bomb'
 $('warning').textContent=game.protectionReady>t?'Dragon fire! Leave the ring':'Dragon fire! Dodge or use your sword (F)'
 if(r.active){
  $('warning').hidden=!r.strike
  $('warning').textContent=r.strike?.kind==='ring'?'Move inside or outside the ring':r.strike?.kind==='cross'?'Dodge diagonally!':'Leave the red circle!'
 }
 const heading=yaw*180/Math.PI
 ticks.forEach(({i,tick,label})=>{
 const n=Math.round(heading/5)+i
 tick.style.left=label.style.left=50+(n*5-heading)/1.12+'%'
 tick.style.height=n%9?'6px':'13px'
 label.textContent=n%9?'':['N','NE','E','SE','S','SW','W','NW'][(n/9%8+8)%8]
 })
 $('needle').hidden=!objective||objective!==r.trailhead&&!r.discovered(objective)
 if(objective){
 const x=objective.x-pos.x,z=objective.z-pos.z
 const a=Math.atan2(x,-z)-yaw
 const offset=Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI
 $('needle').style.left=T.MathUtils.clamp(50+offset/1.12,6,94)+'%'
 $('needle').querySelector('span').textContent=(offset<-52?'‹ ':'')+Math.ceil(Math.hypot(x,z))+'m'+(offset>52?' ›':'')
 }
 $('coins').textContent='◉ '+game.coins+' coins'
 $('drink').hidden=game.sleeping||!game.potions
 $('drink').textContent='H · Red potion ×'+game.potions
 $('drink').disabled=hp>=100||game.potionReady>t
 $('hint').classList.toggle('greet',!!game.neighbor)
 $('hint').hidden=!game.prompt
 $('hint').textContent='E   ·   '+game.prompt
}
function showFitting(){
 const {outfit,totoOutfit,match,back}=fitting
 function row(label,key){
  return '<div class="palette" role="group" aria-label="'+label+'"><strong>'+label+'</strong>'+outfits.map(({name,color},i)=>
   '<button class="key" data-choice="'+key+'" aria-pressed="'+(fitting[key]===i)+'" style="--swatch:#'+(i?color:pigment(character,key==='outfit'?'color':'collar')).toString(16).padStart(6,'0')+'">'+(i===0&&key==='totoOutfit'?'Collar':name)+'</button>'
  ).join('')+'</div>'
 }
 $('content').innerHTML='<h2>Mira’s fitting room</h2>'+row('Outfit','outfit')+(match?'':row('Toto','totoOutfit'))+
  '<div id="choices"><button class="key" id="match" aria-pressed="'+match+'">Match Toto '+(match?'✓':'')+'</button><button class="key" id="turn">'+(back?'Front':'Back')+'</button><button class="key" id="wear">E · Wear</button></div>'
 for(const palette of $('content').querySelectorAll('.palette')){
  palette.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
   fitting[button.dataset.choice]=i
   showFitting()
  })
 }
 $('match').onclick=()=>{fitting.match=!match;showFitting()}
 $('turn').onclick=()=>{fitting.back=!back;showFitting()}
 $('wear').onclick=()=>{
  game.totoOutfit=totoOutfit
  game.outfit=outfit
  game.match=match
  panel()
 }
 stage.fitting(game,fitting,innerHeight-$('panel').getBoundingClientRect().top)
}
// Keep the current controls until the traveler finishes, so a skip can
// complete the same action once and closing the panel can cancel it.
function respond(line,then){
 sounds.stopSpeech()
 if(sounds.muted)return then()
 // Close the resident’s mouth using the current framing before swapping captions.
 speaker.mouth=0
 stage.talk(game,speaker,innerHeight-$('panel').getBoundingClientRect().top)
 const content=$('content'),controls=[...content.childNodes]
 content.innerHTML='<h2>Traveler</h2><p id="reply"></p><button class="key" id="skipReply">E · Continue</button>'
 $('reply').textContent=line
 sounds.speak('Traveler',line)
 response=()=>{
  response=null
  sounds.stopSpeech()
  content.replaceChildren(...controls)
  then()
 }
 $('skipReply').onclick=response
}
function panel(type,purchased=false){
 response=null
 listening=type==='music'
 if(!listening)selection=-1
 sounds.stopSpeech()
 if(speaker)delete speaker.mouth
 if(speaker?.sale)game.advanceSale(Infinity)
 fitting=null
 if(type!=='talk'&&type!=='shop')speaker=null
 $('overlay').classList.toggle('chat',!!speaker)
 $('hud').classList.toggle('talking',!!speaker)
 paused=!!type
 game.journal=type==='journal'
 stopInput()
 atlas.show(type==='map')
 if(atlas.open){
  $('overlay').hidden=true
  return
 }
 if(paused)focus=false
 $('overlay').hidden=!paused
 if(!paused){$('content').replaceChildren();return}
 let html=''
 if(listening){
  $('content').innerHTML='<h2>Moonstone Chronicles</h2><div id="album">'+tracks.map(({title,place},i)=>
   '<button data-track="'+i+'" aria-pressed="'+(selection===i)+'"><small>'+place+'</small>'+title+'</button>').join('')+
   '</div><p><label>Music volume <output id="percent">'+volume+'%</output><input id="volume" type="range" value="'+volume+'"></label></p><p><button id="return">Back to adventure</button></p>'
  const rows=$('album').querySelectorAll('button')
  rows.forEach((row,i)=>row.onclick=()=>{
   ready()
   if(sounds.muted)sounds.toggle()
   selection=selection===i?-1:i
   rows.forEach((button,j)=>button.setAttribute('aria-pressed',j===selection))
  })
  $('volume').oninput=e=>{
   volume=e.target.valueAsNumber
   $('percent').textContent=volume+'%'
   try{localStorage.setItem('moonstone.volume',volume)}catch{}
  }
  $('return').onclick=()=>panel()
  return
 }
 if(type==='shop'){
  sounds.speak(speaker.name,'A red potion costs three coins and restores two and a quarter hearts.')
  $('content').innerHTML='<h2>Wildmint Apothecary</h2><p>Red potion · Restores 2¼ hearts. Press H or tap the bottle count to drink one.</p><p id="balance" aria-live="polite"></p><div id="choices"><button class="key" id="buy">E · '+replies.buy+' ('+potionPrice+' coins)</button><button class="key" id="leave">'+replies.leave+'</button></div>'
  const refresh=()=>{
   const poor=game.coins<potionPrice
   $('balance').textContent=game.coins+' coins · '+game.potions+(game.potions===1?' potion':' potions')+(poor?' · Look for coins around Sunvale.':'')
   $('buy').disabled=poor
   hud()
  }
  $('buy').onclick=()=>respond(replies.buy,()=>{
   if(!game.buyPotion(speaker))return refresh()
   hud()
   $('content').innerHTML='<p id="reply">'+(speaker.sale.fresh?'This one is freshly brewed!':speaker.sale.fetch?'Let me get one from the shelf.':'Here you go!')+'</p>'
   sounds.speak(speaker.name,$('reply').textContent)
  })
  $('leave').onclick=()=>respond(replies.leave,()=>panel())
  refresh()
  stage.talk(game,speaker,innerHeight-$('panel').getBoundingClientRect().top)
  return
 }
 if(speaker){
  const [greeting,answer]=conversation(game,speaker)
  const afterNap=speaker.room===4&&game.returnedFromRoom
  $('content').innerHTML='<h2>'+speaker.name+' · '+speaker.role+'</h2><p id="reply"></p><div id="choices"><button class="key" id="ask"></button><button class="key" id="bye"></button></div>'
  $('reply').textContent=purchased?'Thank you for your purchase. Best of luck out there!':greeting
  sounds.speak(speaker.name,$('reply').textContent)
  let question=speaker.question,farewell=replies.bye
  if(afterNap){
   game.returnedFromRoom=false
   question=replies.nap
  }else if(speaker.room===4){
   if(game.roomKey)question=replies.upstairs
   farewell=replies.decline
  }
  if(speaker===game.neighbors[2]&&purchased){
   question=replies.another
   $('ask').hidden=game.coins<potionPrice
  }
  $('ask').textContent='E · '+question
  $('bye').textContent=($('ask').hidden?'E · ':'')+farewell
  $('ask').onclick=()=>respond(question,()=>{
   if(speaker===game.neighbors[2])return panel('shop')
   if(speaker.room===3){
    fitting={outfit:game.outfit,totoOutfit:game.totoOutfit,match:game.match,back:false}
    return showFitting()
   }
   if(speaker.room===4&&!afterNap){
    panel()
    game.checkIn()
    stage.frame(game,0)
    hud()
    return
   }
   $('reply').textContent=answer
   sounds.speak(speaker.name,answer)
   $('ask').hidden=true
   $('bye').textContent='E · '+farewell
   stage.talk(game,speaker,innerHeight-$('panel').getBoundingClientRect().top)
  })
  $('bye').onclick=()=>respond(farewell,()=>panel())
  stage.talk(game,speaker,innerHeight-$('panel').getBoundingClientRect().top)
  return
 }
 if(type==='journal'){
 const r=game.reaches
 html='<h2>Father’s journal</h2><p>'+r.journalEntry+'</p><h3>The four temples</h3>'
 if(!game.done)html+='<p>Search the six cottages for three Sunstones. Enter the northern temple and defeat '+guardians[0]+' to ring the Sunvale bell.</p>'
 html+='<p>Leave cleared temples through the south doorway. Follow the compass to the next trail. Check the local map for paths you’ve walked.</p>'
 const {hp,done,count}=game
 let task=r.active?r.task:done?(r.won?'Sunvale is safe':'Take the west trail · Firefly Marsh'):count<3?'Search cottages for sunstones':'Enter Temple of Dawn'
 if(game.room>=0)task=game.room===4?(game.upstairs?'Bedroom and bath':game.roomKey?'Your room is upstairs':'Check in at reception'):game.upstairs?'Living quarters · Find the stairs':'Explore the shop · Look for stairs'
 if(game.sleeping)task=hp<100?'Sleeping · Recovering health':'Sleeping · Fully rested'
 const place=game.room>=0?sites[game.room][3]+(game.room===4&&game.roomKey?' · Room key ✓':''):r.title
 html='<h2>'+place+'</h2><p>'+task+(r.active?'<br>'+r.progress:'')+'</p>'+html
 const clues=[
  'Sunstone chests • '+game.count+' / 3. Step on seals in spark order.',
  'Search west, east, then northwest for flowers. In the crypt each lamp flips its neighbours too.',
  'Hunt the Orchid Wisps in the southwest and northeast ruins. Draw water for each orchid.',
  'Light the eastern and western beacons. Jump and land on the three chimes in any order.'
 ]
 regions.forEach((region,i)=>{
  if(!r.visited[i])return
  html+='<h3>'+ (i+1)+' · '+region+'</h3><p class="entry">'+temples[i]+'<span>'+(r.bosses[i].hp?guardians[i]:'Cleared ✓')+'</span></p><p>'+clues[i]+'</p><p>'+rivals[i]+' · Hidden star '+(r.found[i]?'★':'☆')+'</p>'
 })
 html+='<p>Face an enemy and tap F to strike within 10 m. Hold F to spin and hit nearby enemies. Press B to use a Star Bomb against visible enemies within 5 m. Dodge red zones. The center of a ring is safe. Move diagonally to escape crossing lanes.</p>'
 html+='<h3>Village shops</h3><p>Look for three sunstone chests downstairs. Visit the Weaver to try on outfits with Toto.</p>'

 }else if(type==='controls'){
 html='<h2>Controls</h2><p>WASD or Arrow Keys to move<br>A/D to step sideways · ← → to turn<br>Shift to run · Space to jump · Drag to look<br>E to interact · F for Sword<br>B for Star Bomb · H for red potion<br>C or hold right click for a close-up<br>V for maps · Select another visited region to fast travel · J for quests<br>M for sound · Esc to pause · R to restart</p><p>On touchscreens, drag on the left to walk and on the right to look. Tap an action to use it.</p><p>Tap F or Sword to strike the nearest visible enemy ahead within 10 m. Hold to spin and hit nearby enemies on all sides. Touching a monster costs half a heart. The sword grants 3 seconds of protection once every 5 seconds. A Star Bomb hits all visible enemies within 5 m. Buy red potions at Wildmint Apothecary.</p>'
 }else html='<h2>Moonstone Chronicles</h2><p><button id="resume">Resume adventure</button></p><p><button id="editTraveler">Customize character</button></p><p><button id="sound">Sound '+(sounds.muted?'off':'on')+'</button></p><p><button id="albumOpen">Music player</button></p><p><button id="guide">Controls</button></p><p><button id="restart">Restart adventure</button></p>'
 $('content').innerHTML=html
 if(type==='pause'){
 $('resume').onclick=()=>panel()
 $('editTraveler').onclick=customize
 $('sound').onclick=()=>{sounds.toggle();panel('pause')}
 $('albumOpen').onclick=()=>panel('music')
 $('guide').onclick=()=>panel('controls')
 $('restart').onclick=restart
 }
}
$('drink').onclick=()=>game.drink()
$('jump').onclick=()=>game.leap()
$('reset').onclick=restart
$('camera').onclick=()=>{focus=!focus}
$('map').onclick=()=>panel('map')
$('hint').onclick=()=>game.interact()
const sword=$('sword')
sword.onpointerdown=e=>{
 if(paused||e.button!==0)return
 sword.setPointerCapture(e.pointerId)
 game.keys.add('swordTouch')
 game.pressSword()
}
sword.onpointerup=sword.onpointercancel=sword.onlostpointercapture=()=>game.keys.delete('swordTouch')
sword.onclick=e=>{if(!paused&&!e.detail)game.use()}
$('bomb').onclick=()=>game.bomb()
$('close').onclick=()=>panel()
$('journal').onclick=()=>panel('journal')
$('pause').onclick=()=>panel('pause')
$('help').onclick=()=>panel('controls')
window.onkeydown=e=>{
 const k=e.key.toLowerCase()
 if(editor.open||e.metaKey||e.ctrlKey||e.altKey)return
 if((k===' '||k==='enter')&&(e.target===$('customize')||e.target===$('editTraveler')))return
 if(listening&&e.target.matches('button,input')&&[' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return
 if(k===' '||k.startsWith('arrow'))e.preventDefault()
 if(e.repeat)return
 ready()
 if(interlude){
  if(k==='escape'||k===' '||k==='enter'){
   e.preventDefault()
   finishScene()
  }else if(k==='m')sounds.toggle()
  return
 }
 if(intro){
  if(k==='escape'||(k===' '||k==='enter')&&e.target===$('skip')){
   e.preventDefault()
   finishIntro()
  }else if(k===' '||k==='e'||k==='enter'){
   e.preventDefault()
   if(intro.started)intro.next()
   else intro.start()
  }
  else if(k==='m')sounds.toggle()
  return
 }
 if(k==='r')return restart()
 if(k==='v')return panel(atlas.open?null:'map')
 if(k==='m'){sounds.toggle();if(listening)return;if(paused&&!game.journal&&!atlas.open&&!speaker)panel('pause');return}
 if(k==='escape'||k==='j'||k==='?')return panel(paused?null:k==='j'?'journal':k==='?'?'controls':'pause')
 if(fitting){
  if(k==='e')$('wear').click()
  const dog=k==='arrowup'||k==='arrowdown'
  if(k==='arrowleft'||k==='arrowright'||dog&&!fitting.match){
   const key=dog?'totoOutfit':'outfit'
   fitting[key]=(fitting[key]+(k==='arrowleft'||k==='arrowup'?-1:1)+outfits.length)%outfits.length
   showFitting()
  }
  return
 }
 if(response){if(k==='e')response();return}
 if(paused&&$('buy')&&k==='e')return $('buy').click()
 if(speaker?.sale)return
 if(speaker&&k==='e')return $($('ask').hidden?'bye':'ask').click()
 if(paused)return
 if(k==='c'){focus=!focus;return}
 game.keys.add(k)
 if(k==='h')game.drink()
 if(k==='e')game.interact()
 if(k==='f')game.pressSword()
 if(k==='q')game.use()
 if(k==='b')game.bomb()
 if(k===' ')game.leap()
}
window.onkeyup=e=>game.keys.delete(e.key.toLowerCase())
window.onblur=stopInput
window.onpointerdown=ready
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(paused||interlude)return
 if(e.button===2)rightMouse=true
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,walk:e.pointerType==='touch'&&e.clientX<innerWidth*.5})
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 const a=pointers.get(e.pointerId)
 if(!a||paused)return
 if(a.walk){
 game.touchF=(a.y-e.clientY)/60;game.touchR=(e.clientX-a.x)/60
 }else{
 game.yaw+=(e.clientX-a.x)*.005
 game.pitch=T.MathUtils.clamp(game.pitch+(e.clientY-a.y)*.004,-1.02,.98)
 a.x=e.clientX;a.y=e.clientY
 }
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
 if(e.pointerType==='mouse')rightMouse=false
 if(pointers.get(e.pointerId)?.walk)game.touchF=game.touchR=0
 pointers.delete(e.pointerId)
}
window.onresize=()=>{
 stage.resize()
 if(fitting)showFitting()
 else if(speaker)stage.talk(game,speaker,innerHeight-$('panel').getBoundingClientRect().top)
}
let destination=game.reaches.area,last=performance.now()
function frame(now){
 const dt=T.MathUtils.clamp((now-last)*.001,0,.085)
 last=now
 if(editor.open){
  editor.draw(reduced.matches?0:dt)
  requestAnimationFrame(frame)
  return
 }
 // Keep one continuous performance within a region. Crossings introduce
 // the next destination halfway across, with a small buffer for backtracking.
 const r=game.reaches
 if(!r.road)destination=r.area
 else if(game.pos.z< -2)destination=r.area+1
 else if(game.pos.z>2)destination=r.area
 const track=intro?0:listening?selection:destination+1
 let mix=game.sleeping?.25:game.room>=0||r.temple?.58:1
 if(paused)mix=sounds.speaking?.22:.43
 if(listening)mix=1.5
 if(intro)mix=sounds.speaking?.29:.54
 if(interlude)mix=.24
 if(!intro||intro.started)sounds.score(track,document.hidden?0:volume*.01*mix)
 if(intro){
  if(!document.hidden&&!intro.advance(dt))finishIntro()
  requestAnimationFrame(frame)
  return
 }
 if(interlude){
  if(!document.hidden&&!interlude.clip.advance(dt))finishScene()
  requestAnimationFrame(frame)
  return
 }
 if(response){
  if(!sounds.speaking)response()
 }else if(speaker&&!fitting){
  const mouth=sounds.mouth(speaker.name)
  if(speaker.mouth!==mouth){
   speaker.mouth=mouth
   if(!speaker.sale)stage.talk(game,speaker,innerHeight-$('panel').getBoundingClientRect().top)
  }
 }
 if(speaker?.sale){
  if(game.advanceSale(dt))stage.talk(game,speaker,innerHeight-$('panel').getBoundingClientRect().top)
  else panel('talk',true)
 }
 if(atlas.open)atlas.draw()
 if(!paused){
  for(let remaining=dt;remaining>0&&!interlude;remaining-=1/90)game.tick(Math.min(1/90,remaining))
  sounds.tick(game,game.fire)
  const close=stage.frame(game,dt,focus||rightMouse)
  $('hud').classList.toggle('hidden',close)
  if(!close)hud()
 }
 requestAnimationFrame(frame)
}
stage.frame(game,0,false)
hud()
const meet=game.neighbors.find(person=>person.name.toLowerCase()===params.get('meet'))
const shop=Number(params.get('shop'))-1
if(params.has('brew')&&!game.reaches.active){
 const fern=game.neighbors[2]
 fern.time=T.MathUtils.clamp(Number(params.get('brew'))||0,0,gardenCycle)
 const shelf=params.has('shelf'),pot=params.has('cauldron')
 if(shelf)fern.slot=fern.stock=shelfSize-1
 if(fern.time>=shelfTime)fern.stock=shelf&&fern.time>=58?3:fern.stock+1
 if(shelf&&fern.time>=58)fern.side=1
 game.tick(0)
 const inside=fern.room===1
 const x=pot?11.36:shelf?9.46:inside?8.84:2.45,z=pot?4.16:shelf?4.32:inside?2.3:2.82
 game.pos.set(x,game.groundAt(x,z),z)
 game.pet.copy(game.pos)
 game.pet.z+=.94
 game.yaw=pot?Math.atan2(10.84-x,z-6.44):shelf?Math.atan2(13.48-x,z-5.95):
  Math.atan2(fern.x-x,z-fern.z+(inside?.36:0))
 game.face=-game.yaw
 game.pitch=pot?.28:inside?.113:.16
 stage.frame(game,0)
 hud()
 if(params.has('buy')&&game.neighbor===fern)game.interact()
}else if(params.has('harvest')&&!game.reaches.active){
 const grocer=game.neighbors[5]
 grocer.time=T.MathUtils.clamp(Number(params.get('harvest'))||0,0,orchardCycle)
 game.tick(0)
 const indoors=grocer.room===5
 const x=indoors?12.45:grocer.x-2.36,z=indoors?13.16:grocer.z+(grocer.z>15?.72:-.72)
 game.pos.set(x,game.groundAt(x,z),z)
 game.pet.copy(game.pos)
 game.pet.z+=.81
 game.yaw=Math.atan2(grocer.x-x,z-grocer.z)
 game.face=-game.yaw
 game.pitch=.09
 if(indoors)game.open[5]=1
 stage.frame(game,0)
 hud()
}else if(params.has('delivery')&&!game.reaches.active){
 const [x,z]=world(0,.1,2.45)
 game.pos.set(x,game.groundAt(x,z),z)
 game.pet.copy(game.pos)
 game.pet.z+=.78
 game.open[0]=1
 game.yaw=-1.48
 game.pitch=.1
 game.face=-game.yaw
 game.t=40
 stage.frame(game,0)
 hud()
}else if(sites[shop]&&!game.reaches.active){
 const upper=params.has('upstairs')
 const [s,f]=stairCorners[shop]
 const [x,z]=upper?world(shop,.61*s,1.27*f):world(shop,0,.94)
 const [a,b]=world(shop,2.45,.08)
 game.pos.set(x,game.groundAt(x,z),z)
 game.pet.copy(game.pos)
 game.pet.z+=.74
 game.yaw=Math.atan2(a-x,z-b)
 game.pitch=.112
 game.face=-game.yaw
 if(upper&&shop===4&&!params.has('bath')&&!params.has('stairs')){
  game.checkIn()
  if(params.has('sleep'))game.interact()
 }
 else if(upper){
  if(shop===4)game.roomKey=true
  game.changeFloor()
 }
 if(upper&&params.has('stairs')){
  const [u,v]=world(shop,.48*s,2.12*f)
  const [a,b]=world(shop,2.22*s,2.32*f)
  game.pos.set(u,game.groundAt(u,v),v)
  game.yaw=Math.atan2(a-u,v-b)
  game.pitch=.89
 }else if(upper&&shop===4&&params.has('bath')){
  const [a,b]=world(4,-2.39,.34)
  game.yaw=Math.atan2(a-x,z-b)
  game.pitch=.27
 }
 stage.frame(game,0)
 hud()
}else if(meet&&!game.reaches.active){
 const x=meet.room===4?-11.75:meet.room===3?9.84:meet.room===0?meet.x-.38:meet.x-Math.sign(meet.x)*1.8
 const z=meet.room===4?-5.57:meet.room===3?-7.08:meet.z+(meet.room===0?2.41:meet.room===2?-1.2:1.04)
 game.pos.set(x,game.groundAt(x,z),z)
 game.pet.copy(game.pos)
 game.pet.z+=1.4
 game.yaw=Math.atan2(meet.x-x,z-meet.z)
 if(meet.room===0)game.pitch=.13
 game.face=-game.yaw
 stage.frame(game,0)
 if(meet.room===4&&params.has('nap'))game.roomKey=game.returnedFromRoom=true
 if(!params.has('work'))game.interact()
 if(meet.room===3&&params.has('fit')&&speaker){
  $('ask').click()
  response?.()
  const id=Number(params.get('fit'))
  fitting.outfit=outfits[id]?id:0
  const dog=Number(params.get('toto'))
  if(params.has('toto')&&outfits[dog]){
   fitting.match=false
   fitting.totoOutfit=dog
  }
  fitting.back=params.has('back')
  showFitting()
 }
}else if(params.has('map'))panel('map')
else if(params.has('music')&&!intro)panel('music')
if(intro){
 intro.draw(0)
 // Keep the crescent and lettering in place as the loading message becomes a button.
 $('story').prepend($('titleScreen'))
 $('status').replaceWith($('audioStart'),$('customize'),$('localWarning'))
 if(params.has('creator'))customize()
}
$('loading').remove()
last=performance.now()
requestAnimationFrame(frame)
}
