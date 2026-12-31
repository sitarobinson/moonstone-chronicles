// Feed the real encounter rigs from a fresh, isolated rehearsal on each seek.
import {origin,shrine,guardians,rivals,patterns,rivalMoves,summit,guardianHeight,guardianScale} from '../gameplay/reaches.js'

const moves={circle:'Circle',ring:'Ring',cross:'Cross'}
const slug=name=>name.toLowerCase().replace(/[^a-z]+/g,'-')
function combatClips(attacks){
 return [['Idle',4],...attacks.map((move,i)=>[moves[move],2.68,i]),['Hit',1.65,'hit']]
}
function roaming(id,name,area,pack,center,height,width,attack,length){
 return {id,name,area,pack,center,height,width,group:'Roaming monsters',
  clips:[['Idle',4],[pack==='flyers'?'Fly':'Walk',3.6,'move'],['Happy',3,'happy'],['Angry',3,'angry'],[attack,length,0]]}
}

export const monsters=[
 roaming('mistwing','Mistwing',1,'flyers',1.8,1.83,2.12,'Throw bomb',3.25),
 roaming('bramblecap','Bramblecap',1,'rollers',1.21,1.49,1.63,'Somersault',5.16),
 roaming('splasher','Splasher',2,'splashers',1.16,1.45,1.47,'Water spray',2.98),
 roaming('ember','Ember',3,'embers',1.34,1.64,2.1,'Fireball',2.75),
 {id:'wisp',name:'Orchid Wisp',area:2,pack:'wisps',center:1.27,height:1.36,width:2.08,group:'Roaming monsters',clips:combatClips(['circle'])},
 ...rivals.map((name,area)=>({
  name,area,id:slug(name),room:1,group:'Temple rivals',
  center:[1.36,2.08,2.04,2.1][area],height:[1.53,2.17,2.12,2.16][area],width:[2.93,2.22,2.29,2.31][area],clips:combatClips(rivalMoves[area])
 })),
 ...guardians.map((name,area)=>({
  name,area,id:slug(name),room:2,group:'Guardians',
  center:guardianHeight+[.42,.43,.17,.48][area],height:guardianScale*[1.74,1.71,1.53,1.78][area],
  width:guardianScale*[2.61,2.47,2.36,2.52][area],clips:combatClips(patterns[area])
 }))
]

// The practice target is just ahead of the selected actor. This gives
// projectiles room to travel and keeps the same hit and release timings.
export function sampleMonster(g,entry,index,time){
 g.reset()
 const r=g.reaches,{area,room,pack,clips}=entry
 r.area=area
 r.temple=!!room
 if(room)r.trial.room=room
 const action=clips[index][2],attacking=typeof action==='number'
 const actors=room?r.foes:[r[pack][0]]
 const f=actors[0]
 for(const other of r.foes)if(!actors.includes(other))other.hp=0
 if(room){
  actors.forEach((actor,j)=>actor.pos.set(shrine+(j-(actors.length-1)/2)*2.62,0,0))
 }else{
  // Keep a clear lane in the simulation, away from walls and arrival zones.
  const z=area===3?15:area===2?13:0
  f.pos.set(origin+(area===1?-16:14),area===3?summit(z):0,z)
  f.yaw=0
 }
 g.pos.copy(f.pos)
 g.pos.z+=f.roller?6.8:actors.length===2&&!attacking?8:actors.length===2?1.9:3.5
 if(room)g.pos.x=shrine
 if(area===3&&!room)g.pos.y=summit(g.pos.z)
 if(attacking){
  r.turn=action
  // Show the attack expression even in the lead-in before the first tick.
  if(pack==='splashers'||pack==='embers')f.mood='angry'
  // Replaying fixed steps also reconstructs the bomb in the paws, a
  // partially spent stream and the exact roll angle after scrubbing back.
  for(let frame=33;frame<=Math.floor(time*60);frame++){
   g.t=frame/60
   r.tick(g,1/60)
  }
 }else if(f.route){
  f.stride=time*8
  f.pace=action==='move'?1:0
  if(f.roller)f.roll={phase:'walk',at:0,angle:0}
  if(action==='happy'||action==='angry')f.mood=action
 }else if(action==='hit'&&time>=.52){
  for(const actor of actors)actor.hit=.52
 }
 g.t=time
 const target=f.pos.clone()
 target.x=actors.length===2?0:target.x-(room?shrine:origin)
 let {height,width}=entry
 target.y+=entry.center
 if(attacking){
  if(f.roller){
   target.y+=.39
   height=2.18
   width=2.15
  }else if(f.route){
   target.z+=(g.pos.z-f.pos.z)*.4
   height+=.62
   width+=1.45
  }else if(pack==='wisps'){
   target.z+=1.35
   height=2.2
   width=3.55
  }else{
   height*=1.2
   width*=1.2
  }
 }
 return {target,height,width}
}
