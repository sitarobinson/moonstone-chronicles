import {MathUtils,Vector3} from 'three'
import {Game,ground} from '../../game.js'
import {scene,group,box,orb,cyl,limb} from '../../world.js'
import {bake,star} from '../scenes/materials.js'
import {parchment,mapGrip} from '../characters/villagers/villagers.js'
import {nightClerk} from '../gameplay/lane.js'

const {PI,sin,cos}=Math
const {smoothstep:ease}=MathUtils
export const welcome=[
 ['Nell','Welcome home, you two! We heard the bell all the way up in the attic.','square'],
 ['Pip','Toto! I saved you the heel of the very first honey loaf.','square'],
 ['Fern','A little creature brought me wildmint this morning. It put the whole sprig in my hand.','square'],
 ['Mira','Look at that cape, Toto. How did you get snow in the lining?','square'],
 ['Lio','May I see our map? I’ve been itching to find out where that last path went.','map'],
 ['Traveler','Here you are. The paw prints are Toto’s. He found a few shortcuts.','map'],
 ['Lio','All four regions, in your own hand. Thank you. Your father would have loved those paw prints.','map'],
 ['Kit','Can Toto come over to play tomorrow?','square'],
 ['Bram','I hope you brought an appetite. I’ve been peeling apples since dawn!','square'],
 ['Pip','Let’s feast! Bram, our grocer, made supper for the whole village!','square'],
 ['Bram','Pass the apple pie down this way. And mind the little nose under the table!','table'],
 ['Ivy','We’ve got room on our lane. How do you feel about neighbors who sing while they garden?','table'],
 ['Nell','You promised you’d stay until the Moonstone was safe. Well, it’s safe now, and I’d miss you two terribly. How would you like to make Sunvale your home?','table'],
 ['Lio','There’s room for a cottage by the west wall. Shall I draw it on the map?','table'],
 ['Traveler','Yes! We’d love to live here. Draw us a little garden too, won’t you?','table'],
 ['Rowan','I’ll start on your cottage tonight. Stay at the lodge, and I’ll have it ready by seven tomorrow morning!','table'],
 ['Mira','I’ll stitch the curtains. Welcome home, neighbor!','table']
]

// Leave the near side open for the camera and a place for Toto.
const seats=[]
for(let j=0;j<6;j++)seats.push([(j-2.5)*1.74,-3.04,0])
for(const side of [-1,1])for(const z of [-1.74,0,1.74])seats.push([side*5.43,z,-side*PI/2])

function supper(parent,y){
 const table=group(parent,0,y,11),oak=0x86462d,honey=0xd38743,cream=0xffecc4
 const plum=0x842b56,gold=0xffbf54
 box(table,oak,0,-.54,0,12.6,1.07,8.3)
 for(let j=-8;j<=8;j++)box(table,j%2?0xb46b41:0xb9734b,0,0,j*.48,12.6,.07,.47)
 for(const x of [-4.48,4.48])for(const z of [-2.1,2.1]){
  cyl(table,oak,x,.63,z,.16,.23,1.22,16)
  cyl(table,honey,x,.22,z,.24,.24,.11,16)
 }
 box(table,oak,0,1.16,0,9.94,.22,5.16)
 box(table,cream,0,1.24,0,10,.15,5.2)
 box(table,plum,0,1.322,0,10.04,.018,1.42)
 for(const sign of [-1,1]){
  box(table,gold,0,1.337,sign*.62,10.04,.015,.055)
  box(table,plum,sign*5.01,.97,0,.025,.72,1.42)
  box(table,gold,sign*5.03,.69,0,.025,.06,1.42)
 }
 for(const [x,z,yaw] of seats){
  const seat=group(table,x,0,z)
  seat.rotation.y=yaw
  for(const a of [-.36,.36])for(const b of [-.35,.35])cyl(seat,oak,a,.34,b,.059,.048,.63)
  box(seat,oak,0,.64,0,1,.11,1)
  box(seat,plum,0,.715,0,.96,.09,.93)
  for(const a of [-.41,.41])cyl(seat,oak,a,1.02,-.41,.07,.07,.84)
  box(seat,honey,0,1.33,-.41,.94,.24,.09)
  cyl(seat,gold,0,1.34,1.02,.37,.29,.05,28)
  cyl(seat,0xfef9e2,0,1.37,1.02,.35,.27,.052,28)
  orb(seat,0xec9b49,0,1.44,1,.22,.105,.157)
  cyl(seat,0x327680,.49,1.47,1.23,.134,.099,.292,20)
  cyl(seat,gold,.49,1.619,1.23,.138,.138,.024,20)
  cyl(seat,0x912f42,.49,1.632,1.23,.116,.116,.01,20)
 }
 for(const x of [-3.5,0,3.5]){
  cyl(table,cream,x,1.41,0,.7,.5,.145,32)
  if(!x){
   cyl(table,honey,x,1.53,0,.62,.54,.19,32)
   cyl(table,0xa94521,x,1.636,0,.56,.56,.04,32)
   for(let i=-2;i<=2;i++)for(const a of [-.83,.83]){
    const bar=box(table,0xffbd64,i*.139,1.67+a*.017,-i*.139*Math.sign(a),.074,.041,1.12-.084*i*i)
    bar.rotation.y=a
   }
  }else for(let j=0;j<11;j++){
   const r=j<7?.43:.19,h=j<7?1.61:1.87
   const p=x+r*sin(j*1.92),q=r*cos(j*1.92)
   orb(table,[0xda3c3e,0xffad2c,0x93be44][j%3],p,h,q,.225,.21,.215)
   orb(table,0x39783e,p+.052,h+.2,q,.089,.035,.046).rotation.z=.48
  }
 }
 for(const x of [-1.91,1.91]){
  cyl(table,gold,x,1.43,0,.076,.29,.18,20)
  cyl(table,cream,x,1.78,0,.113,.115,.55,20)
  orb(table,star,x,2.17,0,.076,.17,.076)
  for(let j=0;j<12;j++){
   const sprig=group(table,x,1.39,0)
   sprig.rotation.y=j*PI/6
   orb(sprig,j%2?0x3a8460:0x579743,0,.02,.34,.1,.056,.21)
   orb(sprig,0xe4445f,0,.11,.26,.073)
  }
 }
 orb(table,plum,-1,.16,3.18,.98,.21,.76)
 cyl(table,0x478381,.06,.17,3.23,.34,.26,.26,20)
 for(let j=0;j<6;j++)orb(table,honey,.06+.17*sin(j),.31,3.23+.17*cos(j),.092)
 bake(table)
 return table
}

export function homecoming(stage,sounds,game,overlay,still){
 const g=new Game(undefined,[],true),view={eye:new Vector3(),target:new Vector3()}
 const props=group(scene),paper=parchment(props),base=ground(0,11)+.93
 paper.scale.setScalar(1.08)
 // Ink in the return route on the same scroll Lio handed over in the opening.
 for(let j=0;j<4;j++){
  const x=.17*j-.27,z=.095*cos(j*2)
  orb(paper,0xa53340,x,.021,z,.024,.005,.024)
  if(j)limb(paper,0x985743,[x-.17,.021,.095*cos((j-1)*2)],[x,.021,z],.005)
 }
 const offerGrips=[-1,1].map(s=>mapGrip(paper,s,.114))
 const takeGrips=[-1,1].map(s=>mapGrip(paper,s,-.114))
 const table=supper(props,base)
 table.visible=paper.visible=false
 g.gathering=g.done=true
 g.reaches.restoreMoonstone()
 g.count=3
 g.previewOffset=game.previewOffset
 g.outfit=game.outfit
 g.totoOutfit=game.totoOutfit
 g.match=game.match
 g.june={...nightClerk}
 const [pip,lio,fern,mira,nell,bram]=g.neighbors
 const [rowan,ivy,kit,otis]=g.locals
 const guests=[otis,kit,fern,pip,lio,nell,bram,mira,ivy,rowan,g.june]
 const dinner=[pip,lio,g,nell,ivy,mira,bram,fern,kit,rowan,otis,g.june]
 const caption=overlay.querySelector('#echoLine'),button=overlay.querySelector('#advanceScene')
 button.hidden=caption.hidden=false
 let index=0,time=0,elapsed=0,cued=-1
 function next(){
  sounds.stopSpeech()
  time=0
  index++
 }
 function frame(x,y,z,dx,dy,dz,h,w){
  view.target.set(x,y,z)
  view.eye.set(x+dx,y+dy,z+dz)
  view.height=h
  view.width=w
 }
 function draw(){
  const [actor,text,place]=welcome[index]
  if(index!==cued){
   caption.dataset.speaker=actor
   caption.textContent=text
   sounds.speak(actor,text)
   cued=index
  }
  g.t=game.t+elapsed
  g.feasting=table.visible=place==='table'
  paper.visible=place==='map'
  const speaking=guests.find(n=>n.name===actor)
  const mouth=sounds.mouth(actor)
  for(const n of guests){
   n.celebrate=!paper.visible||n===lio
   n.seated=table.visible
   n.speaking=n===speaking
   n.mouth=n.speaking?mouth:0
   n.walk=0
   n.glance=0
  }
  g.gift=lio.gift=undefined
  const drift=still?0:ease(time,0,4)
  if(paper.visible){
   const y=ground(0,17)
   const u=index===4?0:index===5?ease(time,.12,2.35):1
   Object.assign(lio,{x:.76,y,z:17,turn:-PI/2})
   g.pos.set(-.76,y,17)
   g.face=-PI/2
   g.pet.set(-1.98,ground(-1.98,17.62),17.62)
   g.petYaw=-1.85
   paper.position.set(-.034+.132*u,y+1.16-.09*u,17)
   paper.rotation.set(-.24+.45*u,PI/2,0,'YXZ')
   g.gift={take:1-ease(u,.51,.91),grips:takeGrips,reply:u,nod:0,mouth:actor==='Traveler'?mouth:0}
   lio.gift={offer:ease(u,.11,.48),grips:offerGrips,nod:index===6?sin(PI*ease(time,.25,1.52)):0}
   frame(0,y+1.26,17,.38-.72*u,1.93,5.9,2.07-.11*drift,2.48)
  }else if(table.visible){
   dinner.forEach((n,j)=>{
    const [x,z,turn]=seats[j]
    if(n===g){
     g.pos.set(x,base+.09,11+z)
     g.face=PI
    }else Object.assign(n,{x,y:base+(n===kit?.38:.09),z:11+z,turn,glance:j<6?-.1*x:0})
   })
   g.mouth=actor==='Traveler'?mouth:0
   g.nod=actor==='Traveler'?.19*sin(PI*ease(time,.05,1.12)):0
   g.pet.set(-1,base+.32,14.18)
   g.petYaw=-2.75
   if(index===10||index>=15)frame(0,base+.9,11,.44*drift,6.42,13.6,4.6,7.5)
   else frame((speaking??g.pos).x*.79,base+1.24,8.4,-.4,2.27,7.7,2.34-.12*drift,3.65)
  }else{
   g.pos.set(0,ground(0,13),13)
   g.face=0
   g.pet.set(1.53,ground(1.53,13),13)
   g.petYaw=.4
   guests.forEach((n,j)=>{
    const a=(j-5)*.305,x=5.45*sin(a),z=13-5.45*cos(a)
    Object.assign(n,{x,y:ground(x,z),z,turn:-a})
   })
   if(!index||index===9)frame(0,ground(0,11)+.89,10.65,.6*drift,5.85,12.6,4.58,7.42)
   else{
    const {x,y,z,turn}=speaking
    frame(x,y+1.21,z,4.59*sin(turn),1.23,4.59*cos(turn),2.08-.1*drift,2.63)
   }
  }
  stage.story(g,view)
 }
 return {
  next,
  advance(dt){
   if(index>=welcome.length)return false
   time+=dt
   elapsed+=dt
   draw()
   if(!sounds.speaking&&time>Math.max(3.3,welcome[index][1].length*.059))next()
   return index<welcome.length
  },
  close(){
   sounds.stopSpeech()
   props.removeFromParent()
   table.children.forEach(mesh=>mesh.geometry.dispose())
   paper.children[0].geometry.dispose()
   button.hidden=caption.hidden=true
   caption.textContent=''
   delete caption.dataset.speaker
   stage.releaseStory()
  }
 }
}
