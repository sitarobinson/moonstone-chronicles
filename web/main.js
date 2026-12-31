import {watchDoors,doorSequence} from './story/doors.js'
import {returnSequence} from './story/return.js'
import {rescueSequence} from './story/rescue.js'
import {turnDelivery} from './gameplay/sunstones.js'
import {homecoming} from './story/homecoming.js'
import {arrangeFurniture,cottagePoint} from './gameplay/furniture.js'
import {adventureSaves} from './gameplay/saves.js'
import {pieceName} from './gameplay/stock.js'
import {furniture,favorTask} from './gameplay/lane.js'
import {framePacer} from './rendering/frames.js'
import {performancePanel} from './rendering/performance.ts'
import {scene} from '../world.js'
import {createMenus} from './ui/menus.tsx'
import MusicWorker from './audio/musicWorker.js?worker&inline'
import {soundscape} from '../sound.js'
import {MathUtils,PCFShadowMap,WebGLRenderer} from 'three'
import {Game,potionPrice} from '../game.js'
import {previewRegion,previewVillage} from './studio/previews.js'
import {createHud} from './ui/components/HUD.tsx'
import {createStoryScreen,mountInterlude} from './ui/components/StoryScreen.tsx'
import {outfits} from './characters/wardrobe.js'
import {conversation,conversationStage,replies} from './gameplay/neighbors.js'
import {sites,lane} from './gameplay/sites.js'
import {createStage} from './scenes/stage.js'
import {createEditor} from './ui/creator.js'
import {createStudioDesigner} from './ui/designer.tsx'
import {loadCharacter,pigment} from './characters/character.js'
import {studio} from './studio/studio.js'
import {opening,moonstoneAnswer} from './story/prologue.js'
import {victorySequence} from './story/victory.js'
import {createMap} from './ui/map.js'

const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
const renderer=new WebGLRenderer({canvas,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=PCFShadowMap
const inStudio=new URLSearchParams(location.search).has('studio')
const character=loadCharacter()
const stage=createStage(renderer,inStudio,character)
window.onresize=stage.resize
if(inStudio)studio(stage,canvas,character,createStudioDesigner)
else play()

function play(){
const sounds=soundscape(character,MusicWorker)
let listening=false,selection=-1,volume=60
try{volume=Number(localStorage.getItem('moonstone.volume')??60)}catch{}
const ready=sounds.ready
try{document.body.classList.toggle('movementPad',localStorage.getItem('moonstone.movementPad')==='true')}catch{}

let speaker=null,fitting=null,response=null,interlude=null
const doorChange=watchDoors()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function event(type,msg,i){
 if(['loot','homecoming','note','rescue','unseal','answer','gate','bell'].includes(type))save()
 if(type==='statue'){
  save()
  return sounds.event('unlatch')
 }
 if(type==='offerReturn')return panel('return')
 if(type==='monster')return sounds.monster(game,msg,i)
 if(type==='tone')return sounds.event('note',i)
 if(type==='note'){
  sounds.event(type,i)
  return toast(msg,'note')
 }
 if(type==='grille'||type==='transport'||type==='rescue'||type==='homecoming'||type==='unseal'||type==='answer'||type==='gate'||type==='bell'&&game.reaches.area===0){
  stopInput()
  $('hud').hidden=true
  const overlay=$('interlude')
  overlay.hidden=false
  overlay.style.setProperty('--fade',0)
  if(type==='transport'&&game.reaches.canClaimMoonstone)msg='Moonstone restored • Back at the temple entrance'
  const clip=type==='grille'?doorSequence(stage,sounds,game,overlay,reduced.matches,i):
   type==='transport'?returnSequence(stage,sounds,game,overlay,reduced.matches):
   type==='rescue'?rescueSequence(stage,sounds,game,overlay,reduced.matches):
   type==='homecoming'?homecoming(stage,sounds,game,overlay,reduced.matches):
   type==='answer'?moonstoneAnswer(stage,sounds,game.t,overlay,reduced.matches):
   victorySequence(stage,sounds,game.t,overlay,reduced.matches,game.reaches.area,type==='unseal')
  interlude={clip,msg,type}
  return
 }
 if(type==='talk'){
  speaker=msg
  return panel('talk')
 }
 if(type==='threshold'&&interlude)return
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
let storage,intro=null,saveWarning=false
try{storage=localStorage}catch{}
const files=adventureSaves(game,storage)
const preview=params.size>0
const resumed=!preview&&files.load(0)
function save(force=false){
 if(preview||intro)return
 if(files.save(0,force))saveWarning=false
 else if(!saveWarning){
  saveWarning=true
  toast('Autosave paused. Check browser storage or another game tab. Try a manual slot.',1)
 }
}
window.addEventListener('pagehide',()=>save())
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
if(import.meta.hot)import.meta.hot.on('vite:beforeFullReload',()=>save())
setInterval(()=>{if(!document.hidden&&!paused)save()},15000)
previewRegion(game,params)
game.setClock(Date.now())
stage.watchSky(game,stage.sky.bearing)
let paused=false,focus=false,rightMouse=false
function jump(){
 if(game.crateGrip)turnDelivery(game)
 else game.leap()
}
// Keep short taps long enough for a simulation step. A captured pointer
// releases on lift, cancellation or loss of focus, even outside the button.
const pressed=new Map()
function direction(key,down){
 const prior=pressed.get(key)
 if(down&&!paused){
  clearTimeout(prior?.timer)
  pressed.set(key,{since:performance.now()})
  game.keys.add(key)
 }else if(prior){
  prior.timer=setTimeout(()=>{
   game.keys.delete(key)
   pressed.delete(key)
  },Math.max(0,110-(performance.now()-prior.since)))
 }
}
const {draw:hud,reset:resetHud,toast}=createHud($('hud'),game,{
 panel,direction,toggleRun:()=>{game.runMode=!game.runMode},camera:()=>{focus=!focus},
 drink:()=>game.drink(),jump,interact:()=>game.interact(),bomb:()=>game.bomb(),
 pressSword(){
  if(paused)return false
  game.keys.add('swordTouch')
  game.pressSword()
  return true
 },
 releaseSword:()=>game.keys.delete('swordTouch'),
 useSword:()=>{if(!paused)game.use()}
})
const menus=createMenus($('content'))
mountInterlude($('interlude'),finishScene,()=>interlude?.clip.next?.())

// Preview links go straight to their own scene. Storage may be disabled offline.
const storyKey='moonstone.introSeen'
let seen=false
try{seen=localStorage.getItem(storyKey)==='1'}catch{}
if(params.has('intro')||params.has('creator')||(!params.size&&!resumed&&!seen)){
 const story=createStoryScreen($('story'),{
  begin(){ready();intro.start()},skip:finishIntro,next:()=>intro.next(),customize
 })
 intro=opening(stage,sounds,story)
}
function finishIntro(){
 intro.close()
 intro=null
 try{localStorage.setItem(storyKey,'1')}catch{}
 stopInput()
 stage.frame(game,0)
 hud()
 last=performance.now()
}
const atlas=createMap(game,stage,()=>panel())
const pointers=new Map()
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
function stopInput(){
 pointers.clear()
 for(const held of pressed.values())clearTimeout(held.timer)
 pressed.clear()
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
 if(type==='transport')save()
 $('interlude').hidden=true
 $('hud').hidden=false
 stopInput()
 stage.frame(game,0,focus)
 hud()
 if(!reduced.matches)canvas.animate([{opacity:0},{opacity:1}],{duration:360})
 toast(type==='bell'?msg+' · The first note from Father’s journal':msg,type==='rescue'?1:'note')
 last=performance.now()
}
function restart(){
 if(!preview&&!confirm('Restart the adventure and replace the autosave? Your manual saves will stay.'))return
 game.reset()
 resumeGame()
}
function resumeGame(){
 stopInput()
 focus=false
 resetHud()
 game.setClock(Date.now())
 stage.watchSky(game,stage.sky.select(stage.sky.mode,game.t))
 sounds.reset()
 panel()
 stage.frame(game,0,false)
 $('hud').classList.toggle('hidden',false)
 hud()
 save(true)
 last=performance.now()
}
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
let restockTimer
function showFurniture(notice=''){
 game.setClock(Date.now())
 if(game.closed)return panel()
 const {stock,coins,home}=game
 const photos=stage.shopPhotos(game)
 const items=stock.map((id,i)=>({...furniture[id],id,image:photos[i]}))
 menus.furniture({items,placed:home.placed,notice,building:!!home.readyAt,owned:home.owned,coins,
  buy(id){
   game.setClock(Date.now())
   if(game.closed||game.stock!==stock)return showFurniture()
   if(!game.buyFurniture(id))return
   hud()
   showFurniture(pieceName(id)+' added to inventory')
  },
  close:()=>panel()
 })
 // Time keeps passing during conversation, even with the simulation paused.
 clearTimeout(restockTimer)
 const close=new Date(game.clock).setHours(21,0,0,0)
 restockTimer=setTimeout(()=>showFurniture(),close-game.clock+1)
 frameSpeaker()
}
function showInventory(){
 menus.inventory({home:game.home,inside:game.laneRoom===1,building:!!game.home.readyAt,
  player:cottagePoint(game.pos),pet:cottagePoint(game.pet),
  draw:(rect,id,pose)=>stage.floorPlan(rect,game.home.placed,id,pose),
  restore:()=>stage.frame(game,0),
  commit(id,pose){
   if(!arrangeFurniture(game,id,pose))return false
   save()
   hud()
   sounds.event('loot',8)
   return true
  },
  close:()=>panel()
 })
}
function talk(purchased){
 let [greeting,answer]=conversation(game,speaker)
 const afterNap=speaker.room===4&&game.returnedFromRoom
 let question=speaker.question,farewell=replies.bye
 const favor=game.favor
 const delivered=game.deliver(speaker)
 if(delivered)hud()
 if(speaker.room===4&&!afterNap){
  if(game.roomKey)question=replies.upstairs
  // Nell can handle a favor and a room booking in the same conversation.
  if(!game.atStairs&&game.home.moved&&speaker.name===favor.name){
   return say(delivered?favor.thanks:favor.request,'Ask about a room',()=>{
    farewell=replies.decline
    say(greeting,question)
   })
  }
  farewell=replies.decline
 }else if(delivered){
  greeting=favor.thanks
  question=undefined
 }else if(speaker.local===0)question=game.reaches.won?'May I see the furniture?':'What are you working on?'
 else if(afterNap){
  game.returnedFromRoom=false
  question=replies.nap
 }else if(game.reaches.won)question=undefined
 else if(answer&&conversationStage(game)>0)question=replies.advice
 if(speaker===game.neighbors[2]&&purchased)question=game.coins<potionPrice?undefined:replies.another
 function say(line,choice,advance){
  menus.talk({title:speaker.name+' · '+speaker.role,line,question:choice,farewell,
   ask:advance??(()=>respond(choice,ask)),bye:()=>respond(farewell,()=>panel())})
  sounds.speak(speaker.name,line)
  frameSpeaker()
 }
 function ask(){
  if(speaker.local===0&&game.reaches.won)return showFurniture()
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
 let task=r.active?r.task:done?(r.won?'Sunvale is safe':'Take the west trail · Firefly Marsh'):count<3?'Search Sunvale outdoors for sunstones':'Enter Temple of Dawn'
 if(game.room>=0)task=game.room===4?(game.upstairs?'Bedroom and bath':game.roomKey?'Your room is upstairs':'Check in at reception'):game.upstairs?'Living quarters · Find the stairs':'Explore the shop · Look for stairs'
 if(game.sleeping)task=r.won?'Sleeping':hp<100?'Sleeping · Recovering health':'Sleeping · Fully rested'
 const place=game.room>=0?sites[game.room][3]+(game.room===4&&game.roomKey?' · Room key ✓':''):r.title
 const building=game.home.readyAt>0,settled=building||game.home.moved
 const entry=building?'Rowan is building our cottage on the west lane. Check back at 7 AM local time.':settled?'Our cottage is on the west lane. Grow moonflowers outside or visit Rowan at the furniture shop, opposite the bakery.':''
 menus.journal({place:game.laneRoom>=0?[lane[game.laneRoom][3],game.residence].filter(Boolean).join(' · '):place,
  task:building?'Cottage under construction':settled?favorTask(game):task,
  progress:building?'Ready at 7 AM '+(new Date(game.clock).toDateString()===new Date(game.home.readyAt).toDateString()?'today':'tomorrow'):settled?'Reward · 4 coins and '+game.favor.reward:r.active?r.progress:'',
  entry:entry||r.journalEntry,done,count,settled,
  visited:r.visited,found:r.won?undefined:r.found,bosses:r.bosses})
}
let opener
function panel(type,purchased=false){
 if(!paused&&type)opener=document.activeElement
 for(const child of $('hud').children)if(child!==$('overlay'))child.inert=!!type
 clearTimeout(restockTimer)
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
 if(!paused){
  menus.clear()
  opener?.focus({preventScroll:true})
  opener=null
  return
 }
 if(type==='return')return menus.offerReturn({
  unclaimed:game.reaches.canClaimMoonstone,
  no:()=>panel(),
  yes(){
   panel()
   if(game.reaches.returnSpot)event('transport','Back at the temple entrance')
  }
 })
 if(type==='saves')return menus.saves({preview,slots:files.slots,save:files.save,load(slot){
  if(!files.load(slot))return false
  resumeGame()
  toast('Adventure loaded · '+game.count+' / 3 sunstones',8)
  return true
 }})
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
 if(type==='inventory')return showInventory()
 if(type==='journal')return showJournal()
 if(type==='sky')return menus.sky({sky:stage.sky,indoors:game.room>=0||game.laneRoom>=0||game.reaches.temple,
  select(mode,viewMoon=false){
   const sky=stage.sky,bearing=sky.select(mode,game.t)
   if(viewMoon){
    const moon=sky.read(game.t).moon
    stage.watchSky(game,moon.azimuth,moon.altitude)
   }else stage.watchSky(game,bearing)
   const url=new URL(location.href)
   if(sky.mode==='auto')url.searchParams.delete('sky')
   else url.searchParams.set('sky',sky.mode)
   try{history.replaceState(history.state,'',url)}catch{}
  },close:()=>panel()})
 if(type==='controls')return menus.controls(game.reaches.won)
 menus.pause({saves:()=>panel('saves'),muted:sounds.muted,resume:()=>panel(),customize,restart,
  sound:()=>{sounds.toggle();panel('pause')},
  sky:()=>panel('sky'),music:()=>panel('music'),controls:()=>panel('controls')})
}
window.onkeydown=e=>{
 const k=e.key.toLowerCase()
 if(e.key==='Tab'&&paused){
  const modal=atlas.open?$('atlas'):$('panel')
  const controls=Array.from(modal.querySelectorAll('button:enabled,input:enabled,select:enabled,a[href]'))
   .filter(node=>node.getClientRects().length&&node.tabIndex>=0)
  const index=controls.indexOf(document.activeElement)
  if(index<0||(e.shiftKey?index===0:index===controls.length-1)){
   e.preventDefault()
   controls.at(e.shiftKey?-1:0)?.focus()
  }
  return
 }
 if((k===' '||k==='enter')&&e.target.matches('button,input,select'))return
 if(paused&&k.startsWith('arrow')&&!fitting&&!$('returnYes'))return
 if(editor.open||$('inventory')||e.metaKey||e.ctrlKey||e.altKey)return
 if(listening&&e.target.matches('button,input')&&[' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return
 if(k===' '||k.startsWith('arrow'))e.preventDefault()
 if(e.repeat)return
 ready()
 if(interlude){
  if(interlude.clip.next&&['e',' ','enter'].includes(k)&&e.target!==$('skipScene')){
   e.preventDefault()
   interlude.clip.next()
  }else if(k==='escape'||k===' '||k==='enter'){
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
 if($('returnYes')){
  if(k==='escape'||k==='n')panel()
  else if(k==='y'||k==='e'||k===' '||k==='enter'){
   e.preventDefault()
   $(e.target===$('returnNo')?'returnNo':'returnYes').click()
  }else if(k.startsWith('arrow'))$(document.activeElement===$('returnYes')?'returnNo':'returnYes').focus()
  return
 }
 if(k==='r')return restart()
 if(k==='y')return panel($('skyChoices')?null:'sky')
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
 if(speaker&&$('ask')&&k==='e')return $($('ask').hidden?'bye':'ask').click()
 if(paused)return
 if(k==='i'&&!game.porchSeat&&!game.sleeping&&(game.home.moved||game.home.readyAt))return panel('inventory')
 if(k==='c'){focus=!focus;return}
 game.keys.add(k)
 if(k==='h')game.drink()
 if(k==='e')game.interact()
 if(k==='f')game.pressSword()
 if(k==='q')game.use()
 if(k==='b')game.bomb()
 if(k===' ')jump()
}
window.onkeyup=e=>game.keys.delete(e.key.toLowerCase())
window.onblur=stopInput
window.onpointerdown=ready
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(paused||interlude)return
 if(e.button===2)rightMouse=true
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,walk:!game.porchSeat&&e.pointerType==='touch'&&e.clientX<innerWidth*.5})
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 const a=pointers.get(e.pointerId)
 if(!a||paused)return
 if(a.walk){
  game.touchF=(a.y-e.clientY)/60;game.touchR=(e.clientX-a.x)/60
 }else{
  game.lookAround((e.clientX-a.x)*.005,(e.clientY-a.y)*.004)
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
const pace=framePacer(renderer.getContext())
let last=performance.now()
document.addEventListener('visibilitychange',()=>{
 pace.reset()
 last=performance.now()
})
function frame(now){
 if(document.hidden||paused||intro||interlude||editor.open)pace.reset()
 measure?.(now)
 const dt=MathUtils.clamp((now-last)*.001,0,.085)
 last=now
 if(editor.open){
  editor.draw(reduced.matches?0:dt)
  requestAnimationFrame(frame)
  return
 }
 const r=game.reaches
 const track=intro?0:listening?selection:r.musicTrack
 let mix=game.sleeping?.25:game.room>=0||game.laneRoom>=0||r.temple?.58:1
 if(paused)mix=sounds.speaking?.22:.43
 if(listening)mix=1.5
 if(intro)mix=sounds.speaking?.29:.54
 if(interlude)mix=.24
 if(!intro||intro.started)sounds.score(track,document.hidden?0:volume*.01*mix,r.won)
 if(intro){
  if(!document.hidden&&!intro.advance(dt))finishIntro()
  requestAnimationFrame(frame)
  return
 }
 if(!interlude&&!paused){
  const change=doorChange(r)
  if(change){
   // Never resume on the last frame of a warning that the shot covered.
   if(r.challenge){
    r.strike=null
    r.next=Math.max(r.next,game.t+1.8)
   }
   event('grille',change.message,change)
  }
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
  game.setClock(Date.now())
  for(let remaining=dt;remaining>0&&!paused&&!interlude;remaining-=1/90)game.tick(Math.min(1/90,remaining))
  sounds.tick(game,game.fire)
  const elapsed=pace.step(now,dt,performance.now())
  if(elapsed!==undefined){
   const close=stage.frame(game,elapsed,focus||rightMouse,pace.reuseShadow)
   pace.submitted(performance.now())
   $('hud').classList.toggle('hidden',close)
   if(!close)hud()
  }
 }
 requestAnimationFrame(frame)
}
stage.frame(game,0,false)
hud()
const visit=previewVillage(game,params,stage,hud)
if(params.has('inventory')&&game.home.moved)panel('inventory')
else if(visit){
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
}else if(!intro&&params.has('temple')&&params.has('opening')&&game.passage)event('unseal','Temple entrance open')
else if(params.has('ride')&&game.reaches.returnSpot)event('transport','Back at the temple entrance')
else if(params.has('rescue')&&!intro&&!game.reaches.won)event('rescue','Toto brought you back to the entrance')
else if(params.has('map'))panel('map')
else if(params.has('music')&&!intro)panel('music')
if(intro){
 intro.draw(0)
 if(params.has('creator'))customize()
}
$('loading').remove()
last=performance.now()
requestAnimationFrame(frame)
}
