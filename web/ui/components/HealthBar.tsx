import {memo} from 'react'
import {MathUtils} from 'three'

type Stats={hp:number|null,coins:number,potions:number,sleeping:boolean,canDrink:boolean,drink:()=>void}
const maxHearts=5

function Heart({fill}:{fill:number}){
 return <svg viewBox="0 0 32 30" aria-hidden="true">
  <use href="#heart" fill="#3e223c" stroke="#47172b" strokeWidth="4" strokeLinejoin="round"/>
  <g className="fill" style={{clipPath:'inset(0 '+(1-fill)*100+'% 0 0)'}}>
   <use href="#heart" fill="url(#ruby)"/>
   <path d="M6.5 10Q7 6 11 6.5" stroke="#fff0d2" strokeWidth="2.6" strokeLinecap="round" fill="none"/>
  </g>
  <use href="#heart" fill="none" stroke="#ffe3a0" strokeWidth="1.65" strokeLinejoin="round"/>
 </svg>
}

export const HealthBar=memo(function HealthBar({hp,coins,potions,sleeping,canDrink,drink}:Stats){
 const value=(hp??0)/20
 return <>
  <svg width="0" height="0" className="heartDefs" aria-hidden="true"><defs>
   <path id="heart" d="M16 28C12 25 2 18 2 10A7.6 7.6 0 0 1 16 6.8A7.6 7.6 0 0 1 30 10C30 18 20 25 16 28Z"/>
   <linearGradient id="ruby" x2="0" y2="1">
    <stop stopColor="#ffb598"/><stop offset=".34" stopColor="#ff4764"/>
    <stop offset=".74" stopColor="#dc1646"/><stop offset="1" stopColor="#8d0733"/>
   </linearGradient>
  </defs></svg>
  <div id="stats">
   <div className="badge"/>
   <div id="bars">
    {hp!==null&&<div id="hearts" role="meter" aria-label="Health" aria-valuemin={0} aria-valuemax={maxHearts}
     aria-valuenow={value} aria-valuetext={value+' of '+maxHearts+' hearts'}>
     {Array.from({length:maxHearts},(_,i)=><Heart key={i} fill={MathUtils.clamp(value-i,0,1)}/>)}
    </div>}
    <div className="bar"><div id="energy"/></div>
    <div id="supplies">
     <span id="coins">◉ {coins} coins</span>
     <button className="key" id="drink" hidden={sleeping||!potions} disabled={!canDrink}
      aria-keyshortcuts="H" onClick={drink}>H · Red potion ×{potions}</button>
    </div>
   </div>
  </div>
 </>
})
