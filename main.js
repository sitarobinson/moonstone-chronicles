import {performancePanel} from './web/performance.ts'
import {scene} from './world.js'
import {createMenus} from './web/menus.tsx'
import {soundscape} from './sound.js'
import * as T from 'three'
import {Game,potionPrice} from './game.js'
import {previewRegion,previewVillage} from './web/previews.js'
import {createHud} from './web/hud.js'
import {outfits} from './web/wardrobe.js'
import {conversation,replies} from './web/neighbors.js'
import {sites} from './web/sites.js'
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
const sounds=soundscape(character),menus=createMenus($('content'))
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
previewRegion(game,params)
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
 resetHud()
 game.reset()
 sounds.reset()
 panel()
 $('toasts').replaceChildren()
 stage.frame(game,0,false)
 $('hud').classList.toggle('hidden',false)
 hud()
 last=performance.now()
}
const {draw:hud,reset:resetHud}=createHud(game)
function showFitting(){
 menus.tailor({...fitting,main:pigment(character,'color'),collar:pigment(character,'collar'),
  change(patch){
   Object.assign(fitting,patch)
   showFitting()
  },
  wear(){
   const {outfit,totoOutfit,match}=fitting
   Object.assign(game,{outfit,totoOutfit,match})
   panel()
  }
 })
 stage.fitting(game,fitting,innerHeight-$('panel').getBoundingClientRect().top)
}
function frameSpeaker(){
 stage.talk(game,speaker,innerHeight-$('panel').getBoundingClientRect().top)
}
// One pending action. A skip completes it, closing the panel cancels it.
function respond(line,then){
 sounds.stopSpeech()
 if(sounds.muted)return then()
 speaker.mouth=0
 frameSpeaker()
 sounds.speak('Traveler',line)
 response=()=>{
  response=null
  sounds.stopSpeech()
  then()
 }
 menus.reply(line,response)
}
function showShop(){
 menus.shop({coins:game.coins,potions:game.potions,price:potionPrice,
  buy:()=>respond(replies.buy,()=>{
   if(!game.buyPotion(speaker))return showShop()
   hud()
   const line=speaker.sale.fresh?'This one is freshly brewed!':speaker.sale.fetch?'Let me get one from the shelf.':'Here you go!'
   menus.handoff(line)
   sounds.speak(speaker.name,line)
  }),
  leave:()=>respond(replies.leave,()=>panel())
 })
 hud()
 frameSpeaker()
}
function talk(purchased){
 const [greeting,answer]=conversation(game,speaker)
 const afterNap=speaker.room===4&&game.returnedFromRoom
 let question=speaker.question,farewell=replies.bye
 if(afterNap){
  game.returnedFromRoom=false
  question=replies.nap
 }else if(speaker.room===4){
  if(game.roomKey)question=replies.upstairs
  farewell=replies.decline
 }
 if(speaker===game.neighbors[2]&&purchased)question=game.coins<potionPrice?undefined:replies.another
 function say(line,choice){
  menus.talk({title:speaker.name+' · '+speaker.role,line,question:choice,farewell,
   ask:()=>respond(choice,ask),bye:()=>respond(farewell,()=>panel())})
  sounds.speak(speaker.name,line)
  frameSpeaker()
 }
 function ask(){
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
  say(answer)
 }
 say(purchased?'Thank you for your purchase. Best of luck out there!':greeting,question)
}
function showJournal(){
 const r=game.reaches
 const {hp,done,count}=game
 let task=r.active?r.task:done?(r.won?'Sunvale is safe':'Take the west trail · Firefly Marsh'):count<3?'Search cottages for sunstones':'Enter Temple of Dawn'
 if(game.room>=0)task=game.room===4?(game.upstairs?'Bedroom and bath':game.roomKey?'Your room is upstairs':'Check in at reception'):game.upstairs?'Living quarters · Find the stairs':'Explore the shop · Look for stairs'
 if(game.sleeping)task=hp<100?'Sleeping · Recovering health':'Sleeping · Fully rested'
 const place=game.room>=0?sites[game.room][3]+(game.room===4&&game.roomKey?' · Room key ✓':''):r.title
 menus.journal({place,task,progress:r.active?r.progress:'',entry:r.journalEntry,done,count,
  visited:r.visited,found:r.found,bosses:r.bosses})
}
function panel(type,purchased=false){
 response=null
 listening=type==='music'
 if(!listening)selection=-1
 sounds.stopSpeech()
 if(speaker)delete speaker.mouth
 if(speaker?.sale)game.finishSale()
 fitting=null
 if(type!=='talk'&&type!=='shop')speaker=null
 $('overlay').classList.toggle('chat',!!speaker)
 $('hud').classList.toggle('talking',!!speaker)
 paused=!!type
 game.journal=type==='journal'
 stopInput()
 atlas.show(type==='map')
 if(atlas.open){
  menus.clear()
  $('overlay').hidden=true
  return
 }
 if(paused)focus=false
 $('overlay').hidden=!paused
 if(!paused)return menus.clear()
 if(listening)return menus.music({volume,current:selection,close:()=>panel(),
  select(index){
   ready()
   if(sounds.muted)sounds.toggle()
   selection=index
  },
  adjust(level){
   volume=level
   try{localStorage.setItem('moonstone.volume',volume)}catch{}
  }
 })
 if(type==='shop'){
  sounds.speak(speaker.name,'A red potion costs three coins and restores two and a quarter hearts.')
  return showShop()
 }
 if(speaker)return talk(purchased)
 if(type==='journal')return showJournal()
 if(type==='controls')return menus.controls()
 menus.pause({muted:sounds.muted,resume:()=>panel(),customize,restart,
  sound:()=>{sounds.toggle();panel('pause')},
  music:()=>panel('music'),controls:()=>panel('controls')})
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
 else if(speaker)frameSpeaker()
}
const measure=params.has('perf')?performancePanel(renderer,scene,stage.scenery):null
let last=performance.now()
function frame(now){
 measure?.(now)
 const dt=T.MathUtils.clamp((now-last)*.001,0,.085)
 last=now
 if(editor.open){
  editor.draw(reduced.matches?0:dt)
  requestAnimationFrame(frame)
  return
 }
 const r=game.reaches
 const track=intro?0:listening?selection:r.musicTrack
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
   if(!speaker.sale)frameSpeaker()
  }
 }
 if(speaker?.sale){
  if(game.advanceSale(dt))frameSpeaker()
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
const visit=previewVillage(game,params,stage,hud)
if(visit){
 if(visit.room===3&&params.has('fit')&&speaker){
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
