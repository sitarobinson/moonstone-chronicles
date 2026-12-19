import {useRef,useState} from 'react'
import {browserSite,skyAt,type skyClock} from '../../rendering/sky.js'

const modes={auto:'Live sky',day:'Day',night:'Night',sunrise:'Sunrise',sunset:'Sunset',moonrise:'Moonrise'}
type Mode=keyof typeof modes
export type SkyProps={
 sky:ReturnType<typeof skyClock>
 indoors:boolean
 select:(mode:Mode,viewMoon?:boolean)=>void
 close:()=>void
}

function bearing(angle:number){
 const compass=['N','NE','E','SE','S','SW','W','NW']
 return compass[Math.round(angle/45)%8]+' '+Math.round(angle)%360+'°'
}

export function SkyPanel({sky,indoors,select,close}:SkyProps){
 const panel=useRef<HTMLDivElement>(null)
 const [pending,setPending]=useState(false)
 const [message,setMessage]=useState('')
 const date=new Date(),time=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'})
 const site=sky.site,events=sky.today(date)
 const {moon,fraction,phase}=skyAt(date,site)
 const available=window.isSecureContext&&!!navigator.geolocation
 function choose(mode:Mode,viewMoon=false){
  select(mode,viewMoon)
  close()
 }
 function update(next:ReturnType<typeof browserSite>&{device?:boolean}){
  if(!panel.current)return
  sky.site=next
  select('auto')
  setPending(false)
  setMessage(next.device?'Using your approximate location for this visit.':'Using your time zone.')
 }
 function locate(){
  if(site.device)return update(browserSite())
  setPending(true)
  setMessage('Finding local sunrise and sunset…')
  navigator.geolocation.getCurrentPosition(({coords})=>{
   const round=(n:number)=>Math.round(n*10)/10
   update({lat:round(coords.latitude),lng:round(coords.longitude),label:'Device location',device:true})
  },()=>{
   setPending(false)
   setMessage('Location unavailable. Using your time zone.')
  },{timeout:10000,maximumAge:300000})
 }
 return <div ref={panel}>
  <h2>Local sky</h2>
  <p className="entry"><span>{site.label}{!site.device&&' · time zone estimate'}</span><span>{time.format(date)}</span></p>
  <p className="moonPhase">
   <span>{phase} · {Math.round(fraction*100)}% lit<br/>
    {moon.altitude>-.3?'Moon · '+bearing(moon.azimuth):'Moon below the horizon'}</span>
   {!indoors&&moon.altitude>-.3&&<button id="findMoon" onClick={()=>choose('auto',true)}>View moon</button>}
  </p>
  <p id="skyChoices">
   {(Object.keys(modes) as Mode[]).map(mode=>{
    const timed=mode==='sunrise'||mode==='sunset'||mode==='moonrise'
    const event=timed&&events[mode]
    return <button key={mode} data-sky={mode} disabled={timed&&!event}
     aria-pressed={mode===sky.mode} onClick={()=>choose(mode)}>
     {modes[mode]}
     {timed&&<small>{event?time.format(event)+' · '+bearing(skyAt(event,site)[mode==='moonrise'?'moon':'sun'].azimuth):'None today'}</small>}
    </button>
   })}
  </p>
  <p className="skyNote">{indoors?'Step outside to see the sky.':'Sunrise, sunset and moonrise play in 24 seconds. Move to leave the lookout.'} Choose Live sky to follow local time.</p>
  {available&&<p><button disabled={pending} onClick={locate}>{site.device?'Use time zone estimate':'Use device location'}</button></p>}
  <p className="skyNote" role="status">{message||(available?
   'For more accurate times, you can share your approximate location for this visit. It stays in this tab.':
   'Using your time zone. Device location is unavailable in this browser or connection.')}</p>
 </div>
}
