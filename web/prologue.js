import * as T from 'three'
import {Game,ground} from '../game.js'
import {scene,group,mesh,orb,cyl} from '../world.js'
import {regions,temples,altar,local} from './reaches.js'
import {journal} from './journal.js'
import {parchment,mapGrip} from './villagers.js'

const {sin,cos,PI}=Math
const {smoothstep:ease}=T.MathUtils
// End time, region, caption, speaker and optional action.
export const shots=[
 [4.5,0,'Toto and I came to Sunvale for one night. We’d been on the road for years.','Traveler'],
 [8.5,1,'I wanted to see the places Father drew in his journal.','Traveler'],
 [12,2,'He wrote about the little creatures who kept him company.','Traveler'],
 [16,3,'“As long as the Moonstone shines, even the loneliest road has a friend.”','Father'],
 [21,1,'That night… someone… someone stole the Moonstone!','Traveler','theft'],
 [22.5,3,'By dawn, our friends had turned on us.','Traveler','angry'],
 [24,2,'By dawn, our friends had turned on us.','Traveler','angry'],
 [25.5,1,'By dawn, our friends had turned on us.','Traveler','angry'],
 [28.75,0,'I opened Father’s journal again. Had I missed something?','Traveler','reading'],
 [32.85,0,'There, beside his sketch of the Moonstone… three little notes.','Traveler','pages'],
 [36.35,0,'Wait… I know that journal.','Lio','approach'],
 [40.35,0,'Your father carried it everywhere. He and I mapped Sunvale together.','Lio'],
 [45.15,0,'He used to play those notes. Said the Moonstone would sing them back if it was near.','Lio'],
 [49.15,0,'Here. Take our map. Fill in the missing paths as you go.','Lio'],
 [55.65,0,'To bring back the Moonstone, free the four temples. Start with the three Sunstones hidden in our cottages.','Lio'],
 [63.15,0,'I’ll save the Moonstone, Lio. I promise. I’ll restore all four regions to their former glory.','Traveler','promise'],
 [67.85,0,'We appreciate your help. It’s a crazy time we’re living in.','Lio','thanks']
]

const meeting=shots.find(shot=>shot[4]==='approach')[0]
const delays={approach:1.3,theft:.65,promise:.55,thanks:.29}

function shadow(parent){
 const hood=group(parent),black=0x19132e,trim=0x634389
 const glow=new T.MeshBasicMaterial({color:0xff739c})
 cyl(hood,black,0,.93,0,.34,1,1.85,24)
 cyl(hood,trim,0,.08,0,.98,1.02,.13,24)
 const cloth=new T.SphereGeometry(1,28,20)
 mesh(hood,cloth,trim,0,2.1,0).scale.set(.81,.9,.76)
 mesh(hood,cloth,0x09091c,0,2.05,.39).scale.set(.7,.73,.52)
 cyl(hood,trim,0,1.53,0,.45,.89,.59,24)
 for(const s of [-1,1]){
  const eye=mesh(hood,cloth,glow,s*.27,2.02,.87)
  eye.scale.set(.14,.052,.046)
  eye.rotation.z=s*.33
 }
 orb(hood,glow,0,1.42,.74,.11,.17,.11,true)
 const arm=group(hood,-.49,1.56,.27)
 const sleeve=cyl(arm,black,-.41,0,0,.21,.32,.87,16)
 sleeve.rotation.z=PI/2
 mesh(arm,cloth,trim,-.93,0,0).scale.set(.21,.16,.2)
 for(let j=-1;j<=1;j++)orb(arm,black,-1.06,.11+j*.043,j*.105,.16,.086,.08)
 // Keep the crescent in the thief’s palm until both vanish.
 const palm=group(arm,-1.1,.38,0)
 return (a,pull,point)=>{
  const appear=ease(a,.45,1.67)
  const vanish=ease(a,3.56,4.67)
  hood.position.set(1.85+.66*vanish,.13+.11*sin(a*3)+1.48*vanish,0)
  hood.scale.setScalar(appear*(1-vanish))
  hood.rotation.y=-.32
  arm.rotation.z=.98*(1-ease(a,1.5,2.48))-.14
  arm.rotation.y=1.26*pull
  parent.worldToLocal(palm.getWorldPosition(point))
  return 1-vanish
 }
}

export function opening(stage,sounds){
 const g=new Game(undefined,[],true),r=g.reaches
 const view={eye:new T.Vector3(),target:new T.Vector3()}
 const props=group(scene),paper=parchment(props)
 paper.scale.setScalar(1.08)
 const offerGrips=[-1,1].map(s=>mapGrip(paper,s,.114))
 const takeGrips=[-1,1].map(s=>mapGrip(paper,s,-.114))
 const {book,grips,pose}=journal(props)
 const vault=group(props,...altar),thief=shadow(vault)
 const hand=new T.Vector3()
 const gold=new T.MeshBasicMaterial({color:0xffdf74})
 const motes=Array.from({length:22},()=>orb(vault,gold,0,0,0,.036,.09,.036,true))
 const wings=[-1,1].map(()=>mesh(props,new T.SphereGeometry(1,12,8),gold))
 const lio=g.neighbors[1]
 const caption=document.getElementById('storyText'),label=document.getElementById('storyLabel')
 const overlay=document.getElementById('story')
 overlay.hidden=false
 document.getElementById('hud').hidden=true
 let index=-1,time=0,started=false,lastLine=null
 function draw(t){
  const n=shots.findIndex(([end])=>t<end)
  if(n<0)return false
  const [end,area,text,actor,beat]=shots[n],start=shots[n-1]?.[0]??0
  const a=t-start,u=(t-start)/(end-start),talk=area===0&&n>0,angry=beat==='angry'
  const inside=beat==='theft'
  if(n!==index){
   document.getElementById('storyTitle').hidden=true
   caption.textContent=text
   label.textContent=actor==='Lio'?'Lio · Mapmaker':actor==='Father'?'Father’s journal':
    beat==='promise'?'Traveler':angry?'The four regions':inside?regions[area]+' · '+temples[area]:regions[area]
   // Prepare the next set during this shot without starting its performance.
   const next=shots[n+1]
   view.next=next?.[1]?(next[4]==='theft'?{kind:'temple',area:next[1],room:2}:
    {kind:'region',area:next[1]}):undefined
   index=n
  }
  // Time the change in her voice to the theft, and let her look up before replying.
  const speaking=a>=(delays[beat]??0)
  label.hidden=caption.hidden=!started||!speaking
  if(started&&speaking&&lastLine!==text){
   lastLine=text
   sounds.speak(actor,text)
  }
  const fade=Math.min(1,a*5,(end-t)*5)
  overlay.style.setProperty('--fade',started?1-fade:.16)
  g.t=t
  view.pages=beat==='pages'
  r.area=area
  r.temple=vault.visible=inside
  if(!inside)g.storyStone=null
  paper.visible=talk&&beat!=='reading'&&!view.pages
  book.visible=beat==='reading'||view.pages||beat==='approach'
  for(const wing of wings)wing.visible=area>0&&!inside&&!angry
  function shot(x,y,z,dx,dy,dz,height,width){
   view.target.set(x,y,z)
   view.eye.set(x+dx,y+dy,z+dz)
   view.height=height
   view.width=width
  }
  if(inside){
   r.trial.room=2
   r.boss.hp=0
   g.pos.copy(altar)
   const pull=ease(a,2.48,3.55)
   const scale=thief(a,pull,hand)
   const size=(1-.65*pull)*scale
   const lift=(1-pull)*(1.98+.09*sin(t*3))
   g.storyStone={x:hand.x*pull,y:lift+hand.y*pull+.41*sin(PI*pull),z:hand.z*pull,size}
   motes.forEach((m,j)=>{
    const b=j*2.4+a*1.7,h=(j/motes.length+a*.53)%1
    const radius=(.78+.24*sin(b))*size
    m.position.set(g.storyStone.x+radius*cos(b),g.storyStone.y+(2*h-1)*size,g.storyStone.z+radius*sin(b))
    m.scale.setScalar(.068*size*sin(PI*h))
   })
   shot(altar.x+.68,1.36,altar.z,-1+1.55*u,1,6,2.42-.38*u,2.53)
  }else if(area){
   const f=[null,r.rollers[0],r.splashers[0],r.embers[0]][area]
   // Stage both Orchid Wilds shots in the clear center of the trail.
   g.pos.copy(area===2?local(14,19.3):f.home)
   f.pos.copy(g.pos)
   f.pos.y+=angry?0:.23*Math.abs(sin(a*3.4))
   f.yaw=angry?0:.31*sin(a*2)
   f.stride=t*7
   f.pace=angry?0:.65
   f.mood=angry?'angry':'happy'
   if(f.roller){
    const friend=r.flyers[0]
    f.roll={phase:'walk',at:start}
    f.pos.x-=1.36
    friend.pos.copy(f.home)
    friend.pos.x+=1.24+.12*sin(a*2)
    friend.pos.z-=.28
    friend.mood=f.mood
    // Follow the butterfly together, then turn toward the viewer.
    f.yaw=angry?.1:.34+.17*sin(a*2)
    friend.yaw=angry?-.1:-.32+.17*sin(a*2)
   }
   const {x,y,z}=g.pos
   wings.forEach((wing,j)=>{
    const s=j?1:-1
    wing.position.set(x+.99*sin(a*2)+s*.08,y+2.4+.24*sin(a*4),z+.83)
    wing.scale.set(.097,.151,.033)
    wing.rotation.z=s*(.8+.66*sin(23*t))
   })
   const h=angry?1.64-.36*u:2.08-.3*u
   if(f.roller)shot(x,1.23,z,angry?0:.58-1.16*u,1.25,6.4,2.4-.19*u,3.68)
   else shot(x,y+.91,z,angry?0:.98-1.96*u,1.12,4.7,h,h)
  }else if(talk){
   const b=t-meeting,y=ground(0,17)
   const extend=ease(b,8,10.2),take=ease(b,9.22,10.32),release=ease(b,10.5,11.5),hold=ease(b,10.76,12.12)
   const approach=ease(b,-3.5,-.56),lower=ease(b,-1.27,-.08),present=ease(b,0,.94)
   lio.x=.76+3.64*(1-approach)
   lio.walk=4*approach*(1-approach)
   lio.time=b
   lio.z=17
   lio.gift={offer:1-release,grips:offerGrips,nod:beat==='thanks'?sin(PI*ease(a,.29,1.67)):0}
   lio.mouth=sounds.mouth('Lio')
   g.gift={take,grips:takeGrips}
   if(beat==='promise'||beat==='thanks'){
    g.gift.reply=beat==='thanks'?1:ease(a,.14,.77)
    g.gift.nod=beat==='thanks'?0:sin(PI*ease(a,2.53,3.38))
    g.gift.mouth=sounds.mouth('Traveler')
   }
   g.pos.set(-.76,y,17)
   g.face=-PI/2
   g.pet.set(-1.92,ground(-1.92,17.62),17.62)
   g.petYaw=-2.35
   if(book.visible){
    const reading=1-lower
    g.gift={take:1,reading,grips}
    book.position.set(-.06-.09*lower,y+1.34-.29*lower+.015*sin(t*3),17)
    book.rotation.set(view.pages?-1.28:-.58+.14*lower,-PI/2,.037*sin(t*2),'YXZ')
    pose(t,lower)
   }
   // Tip the far edge toward each reader. Keep the near edge below Lio's
   // collar and wait for both gloves to close before he lets go.
   paper.position.set(lio.x-.46-.204*present-.08*extend-.05*hold,
    ground(lio.x,lio.z)+1+.07*present+.09*extend+.01*hold+.012*sin(t*2),lio.z)
   paper.rotation.set(1.18-.97*present-.21*extend-.24*hold,PI/2,0,'YXZ')
   const close=ease(b,7,9.9)-ease(b,11.4,13.4)
   if(beat==='reading')shot(-.42,y+1.84,17,2.01,.59,1.22-u*.66,1.22,1.19)
   else if(view.pages)shot(-.12,y+1.39,17,.26,1.74,.09-u*.18,.55,.69)
   else if(beat==='approach')shot(.5-.5*approach,y+1.42,17,.6,1.73,5.9,2.09,2.82)
   else if(beat==='promise')shot(-.29,y+1.57,17,1.92+.37*u,1,4.15,1.85-.28*u,2.1)
   else if(beat==='thanks')shot(.28,y+1.58,17,-2.1+.25*u,1.02,4.25,1.62+.27*u,2.14)
   else shot(0,y+1.4,17,.46-.97*hold,1.94,5.9,2.16-.46*close,2.63-.85*close)
  }else{
   g.pos.z=17
   g.pos.y=ground(0,17)
   g.pet.set(1.42,ground(1.42,17),17)
   g.petYaw=2.83
   shot(.4,1.51,17,-2.6+1.2*u,3.5-1.6*u,8.2,4-1.46*u,3.18)
  }
  stage.story(g,view)
  return true
 }
 return {
  draw,
  get started(){return started},
  start(){
   started=true
   document.getElementById('titleScreen').remove()
   document.getElementById('storyTitle').hidden=false
   document.getElementById('advance').hidden=false
  },
  advance(dt){
   if(!started)return true
   // The three angry reaction shots share a single narration cue.
   const [end,,text]=shots[index]
   // Let the slower reading play over the whole mountain shot.
   if(shots[index][3]==='Father'&&sounds.speaking)dt*=.69
   if(sounds.speaking&&shots[index+1]?.[2]!==text)time=Math.min(end-.24,time+dt)
   else time+=dt
   return draw(time)
  },
  next(){
   sounds.stopSpeech()
   time=shots[index][0]
   while(shots[index+1]?.[2]===lastLine)time=shots[++index][0]
  },
  close(){
   sounds.stopSpeech()
   props.removeFromParent()
   stage.releaseStory()
   overlay.hidden=true
   document.getElementById('hud').hidden=false
  }
 }
}

// The chimes answer only after the traveler has played the whole phrase.
// Cut to the sound's source without moving the player or clearing the guardian.
export const answerLine='Toto, listen! It’s singing back. The Moonstone’s here!'
export function moonstoneAnswer(stage,sounds,at,overlay,still){
 const vision=new Game(undefined,[],true),r=vision.reaches
 r.area=3
 r.temple=true
 r.trial.room=2
 r.boss.hp=0
 vision.pos.copy(altar)
 const caption=overlay.querySelector('#echoLine')
 const view={eye:new T.Vector3(),target:altar.clone(),width:2.15}
 view.target.y=1.92
 let time=0
 sounds.event('note',2)
 return {
  advance(dt){
   const previous=time
   time+=dt
   if(time>=6.8)return false
   overlay.style.setProperty('--fade',time<.58?ease(time,.18,.58):
    1-ease(time,.58,1.14)+ease(time,6.34,6.8))
   if(time<.58)return true
   const dolly=still?1:ease(time,.58,5.9)
   vision.t=at+time
   view.eye.set(altar.x-1.5+1.6*dolly,3.6-.97*dolly,altar.z+6)
   view.height=2.62-.89*dolly
   let pulse=0
   for(const [i,cue] of [1.06,1.46,1.86].entries()){
    if(previous<cue&&time>=cue)sounds.event('answer',i)
    if(!still&&time>=cue)pulse+=.19*Math.exp(-5*(time-cue))
   }
   vision.storyStone={x:0,y:1.94+.085*sin(time*3),z:0,size:.8+pulse}
   if(previous<2.39&&time>=2.39){
    caption.textContent=answerLine
    caption.hidden=false
    sounds.speak('Traveler',answerLine)
   }
   stage.story(vision,view)
   return true
  },
  close(){
   sounds.stopSpeech()
   caption.hidden=true
   caption.textContent=''
  }
 }
}
