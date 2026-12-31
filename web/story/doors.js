import {MathUtils,Vector3} from 'three'
import {shrine,innerGate,door,unlocked} from '../gameplay/temples.js'

// Look for a change in the same adventure, never a snapshot on load.
// The final seal may open the hall while we are still in a side wing.
export function watchDoors(){
 let trial,room,hallOpen,released
 return r=>{
  if(!r.temple){trial=null;return}
  const here=r.chamber
  const hall=unlocked(r.trial,0,1)
  const clear=here===1||here===2?!r.battleLocked:(here===3||here===6)&&r.onward
  let change
  if(trial===r.trial){
   if(room!==here&&r.battleLocked)change={room:here,side:2,closing:true,message:'Defeat '+r.chamberName+' to reopen the gate'}
   else if(hall&&!hallOpen)change={room:0,side:0,message:'Three seals · The hall opens'}
   else if(room===here&&clear&&!released){
    const back=here===2
    change={room:here,side:back?2:0,message:back?'The way back is open':here===1?'Guardian chamber unlocked':'North door open'}
   }
  }
  trial=r.trial
  room=here
  hallOpen=hall
  released=clear
  return change
 }
}

// This camera borrows the room without moving the player or advancing combat.
export function doorSequence(stage,sounds,game,overlay,still,{room,side,closing}){
 const back=side===2,z=back?door.z:innerGate.z,dir=back?-1:1
 const shot=Object.create(game)
 shot.grilleSide=side
 shot.reaches=Object.create(game.reaches,{chamber:{value:room},creatures:{value:[]},strike:{value:null}})
 const view={eye:new Vector3(),target:new Vector3(shrine,2.95,z),height:3.61,width:3.19,grille:{side,amount:0}}
 const keyed=room===6&&game.reaches.challenge.kind==='key'
 const start=keyed?.94:.16,stop=closing?.75:start+1.02,end=stop+.39
 let time=0
 return {
  advance(dt){
   const last=time
   time+=dt
   if(last<start&&time>=start)sounds.event('unlatch')
   if(last<stop&&time>=stop)sounds.event('gateStop')
   if(time>=end)return false
   const u=MathUtils.smoothstep(time,start,stop)
   const push=still?0:MathUtils.smoothstep(time,0,end)
   if(keyed)view.grille.turn=MathUtils.clamp(time/start,0,1)
   view.grille.amount=closing?1-u:u
   view.eye.set(shrine+dir*(.6-.5*push),2.67+.22*push,z+dir*(7.9-.76*push))
   view.height=3.61-.25*push
   overlay.style.setProperty('--fade',still?0:MathUtils.smoothstep(time,end-.2,end))
   stage.story(shot,view)
   return true
  },
  close(){overlay.style.setProperty('--fade',0)}
 }
}
