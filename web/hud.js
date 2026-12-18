import * as T from 'three'

const $=id=>document.getElementById(id)
function text(element,value){
 if(element.textContent!==value)element.textContent=value
}

// The compass follows the camera directly. Only replace text nodes on change.
export function createHud(game){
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
 let shownHealth,lastHeading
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
  $('warning').hidden=r.active?!r.strike:!game.warning||game.room>=0
  $('actions').hidden=game.sleeping||game.room>=0
  $('jump').hidden=game.room>=0
  const bomb=$('bomb')
  bomb.disabled=game.bombReady>t
  text(bomb.querySelector('span'),bomb.disabled?Math.ceil(game.bombReady-t)+'s':'Star Bomb')
  if(!$('warning').hidden){
   const hint=r.active?(r.strike?.kind==='ring'?'Move inside or outside the ring':r.strike?.kind==='cross'?'Dodge diagonally!':'Leave the red circle!'):
    game.protectionReady>t?'Dragon fire! Leave the ring':'Dragon fire! Dodge or use your sword (F)'
   text($('warning'),hint)
  }
  const heading=yaw*180/Math.PI
  if(heading!==lastHeading)ticks.forEach(({i,tick,label})=>{
   const n=Math.round(heading/5)+i
   tick.style.left=label.style.left=50+(n*5-heading)/1.12+'%'
   tick.style.height=n%9?'6px':'13px'
   text(label,n%9?'':['N','NE','E','SE','S','SW','W','NW'][(n/9%8+8)%8])
  })
  lastHeading=heading
  $('needle').hidden=!objective||objective!==r.trailhead&&!r.discovered(objective)
  if(objective){
   const x=objective.x-pos.x,z=objective.z-pos.z
   const a=Math.atan2(x,-z)-yaw
   const offset=Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI
   $('needle').style.left=T.MathUtils.clamp(50+offset/1.12,6,94)+'%'
   text($('needle').querySelector('span'),(offset<-52?'‹ ':'')+Math.ceil(Math.hypot(x,z))+'m'+(offset>52?' ›':''))
  }
  text($('coins'),'◉ '+game.coins+' coins')
  $('drink').hidden=game.sleeping||!game.potions
  text($('drink'),'H · Red potion ×'+game.potions)
  $('drink').disabled=hp>=100||game.potionReady>t
  $('hint').classList.toggle('greet',!!game.neighbor)
  $('hint').hidden=!game.prompt
  text($('hint'),'E   ·   '+game.prompt)
 }
 return {draw:hud,reset(){arrivalName=''}}
}
