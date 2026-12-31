import {Fragment,memo} from 'react'
import {MathUtils} from 'three'

const directions=['N','NE','E','SE','S','SW','W','NW']
const ticks=Array.from({length:25},(_,i)=>i-12)
type Point={x:number,z:number}

export const Compass=memo(function Compass({hidden}:{hidden:boolean}){
 return <div id="compass" role="img" aria-label="Compass" hidden={hidden}>
  <div id="scale">{ticks.map(i=><Fragment key={i}><b/><span/></Fragment>)}</div>
  <div id="north">▼</div><div id="needle"><div/><span/></div>
 </div>
})

// Cache the 25 tick pairs once. Turning the camera never schedules a React update.
export function trackCompass(root:HTMLElement){
 const lines=root.querySelectorAll<HTMLElement>('#scale b'),labels=root.querySelectorAll<HTMLElement>('#scale span')
 const compass=root.querySelector<HTMLElement>('#compass')!
 const needle=root.querySelector<HTMLElement>('#needle')!
 const distance=needle.querySelector('span')!
 let lastHeading:number|undefined,lastDirection:string|undefined
 return (yaw:number,pos:Point,target:Point|null)=>{
  const heading=yaw*180/Math.PI
  if(heading!==lastHeading){
   ticks.forEach((i,j)=>{
    const n=Math.round(heading/5)+i
    const line=lines[j],label=labels[j]
    line.style.left=label.style.left=50+(n*5-heading)/1.12+'%'
    line.style.height=n%9?'6px':'13px'
    const text=n%9?'':directions[(n/9%8+8)%8]
    if(label.textContent!==text)label.textContent=text
   })
   const direction=directions[(Math.round(heading/45)%8+8)%8]
   if(direction!==lastDirection){
    compass.setAttribute('aria-label','Compass, facing '+direction)
    lastDirection=direction
   }
   lastHeading=heading
  }
  needle.hidden=!target
  if(!target)return
  const x=target.x-pos.x,z=target.z-pos.z
  const a=Math.atan2(x,-z)-yaw
  const offset=Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI
  needle.style.left=MathUtils.clamp(50+offset/1.12,6,94)+'%'
  const text=(offset<-52?'‹ ':'')+Math.ceil(Math.hypot(x,z))+'m'+(offset>52?' ›':'')
  if(distance.textContent!==text)distance.textContent=text
 }
}
