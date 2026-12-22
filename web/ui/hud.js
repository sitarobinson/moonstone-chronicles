import {MathUtils} from 'three'

function warningText(game){
 const r=game.reaches
 if(r.active){
  if(!r.strike)return ''
  if(r.strike.kind==='ring')return 'Move inside or outside the ring'
  return r.strike.kind==='cross'?'Dodge diagonally!':'Leave the red circle!'
 }
 if(!game.warning||game.room>=0)return ''
 return game.protectionReady>game.t?'Dragon fire! Leave the ring':'Dragon fire! Dodge or use your sword (F)'
}

// Only discrete values belong in React. Camera and animation time change every frame.
export function hudState(game){
 const {hp,coins,potions,t,room,reaches}=game
 const sleeping=game.sleeping||!!game.porchSeat
 return {
  hp:reaches.won?null:hp,coins,potions:reaches.won?0:potions,sleeping,indoors:!!game.porchSeat||room>=0||game.laneRoom>=0,title:reaches.title,
  chamber:reaches.temple?reaches.chamberName:'',
  seals:reaches.temple&&(reaches.wing||reaches.chamber===0)?reaches.sealCount:null,
  hint:reaches.temple?reaches.task:'',
  inventory:!sleeping&&(game.home.moved||game.home.readyAt>0),
  canDrink:!reaches.won&&hp<100&&game.potionReady<=t,
  bombSeconds:Math.max(0,Math.ceil(game.bombReady-t)),
  carrying:!!game.crateGrip,prompt:game.prompt,greeting:!!game.neighbor,
  warning:warningText(game),regional:reaches.active
 }
}

export function watchHud(game,render){
 let shown
 return ()=>{
  const next=hudState(game)
  for(const key in next)if(!shown||next[key]!==shown[key]){
   shown=next
   render(next)
   break
  }
 }
}

// The animation loop owns these styles. React keeps the elements mounted.
export function animateHud(game,root,compass){
 const energy=root.querySelector('#energy'),damage=root.querySelector('#damage')
 const arrival=root.querySelector('#arrival')
 let name='',arrived=0
 return {
  reset(){name=''},
  draw(){
   const {t,reaches,objective}=game
   energy.style.width=game.energy+'%'
   damage.style.opacity=Math.max(0,1-(t-(game.hit??-2))*2)
   if(name!==reaches.title){
    name=reaches.title
    arrived=t
   }
   const age=t-arrived
   arrival.hidden=age>=3.2||game.room>=0
   if(!arrival.hidden)arrival.style.opacity=MathUtils.smoothstep(age,0,.35)*(1-MathUtils.smoothstep(age,2.3,3.2))
   const visible=objective&&(objective===reaches.trailhead||reaches.discovered(objective))
   compass(game.yaw,game.pos,visible?objective:null)
  }
 }
}
