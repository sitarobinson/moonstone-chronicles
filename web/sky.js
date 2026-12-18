import {getPosition,getMoonPosition,getMoonIllumination,getTimes,getMoonTimes} from 'suncalc'
import {zones} from './zones.js'

const radians=Math.PI/180
const {sin,cos,min,max}=Math
const phases=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent']
function smooth(a,b,x){
 const k=max(0,min(1,(x-a)/(b-a)))
 return k*k*(3-2*k)
}
export function timeZoneSite(zone,offset){
 const coords=Object.hasOwn(zones,zone)?zones[zone]:null
 // An unknown or fixed-offset zone gives only an approximate meridian.
 const [lat,lng]=coords??[0,offset/4]
 return {lat,lng,label:coords?zone.split('/').pop().replaceAll('_',' '):'Clock offset'}
}

export function skyAt(date,{lat,lng}){
 const sun=getPosition(date,lat,lng),moon=getMoonPosition(date,lat,lng)
 const {fraction,angle,phase}=getMoonIllumination(date)
 const tilt=(angle-moon.parallacticAngle)*radians
 const z=2*fraction-1,r=Math.sqrt(max(0,1-z*z))
 // Components in the moon's apparent right, up and observer directions.
 const bright=[-r*sin(tilt),r*cos(tilt),z]
 const night=1-smooth(-6,5,sun.altitude)
 const gold=1-smooth(0,13,Math.abs(sun.altitude-1))
 return {sun,moon,night,gold,fraction,bright,phase:phases[Math.round(8*phase)%8]}
}

export function skyEvents(date,{lat,lng}){
 const noon=new Date(date)
 noon.setHours(12,0,0,0)
 const offset=-noon.getTimezoneOffset()
 const {sunrise,sunset,solarNoon:day,nadir:night}=getTimes(noon,lat,lng,0,offset)
 const {rise:moonrise}=getMoonTimes(noon,lat,lng,offset)
 return {sunrise,sunset,moonrise,day,night}
}

// The almanac uses real time. Preview clips advance only the sky and
// never accelerate the dragon, potion timers or the village clock.
export function skyClock(site,mode='auto'){
 let clip,sample,second,events,stamp
 function today(date){
  const day=date.toDateString()+date.getTimezoneOffset()
  if(day!==stamp){
   stamp=day
   events=skyEvents(date,site)
  }
  return events
 }
 function select(name,t,now=new Date()){
  const event=today(now)[name]
  second=undefined
  clip=event instanceof Date?{name,t,time:+event}:null
  if(!clip||name==='day'||name==='night')return
  return skyAt(event,site)[name==='moonrise'?'moon':'sun'].azimuth
 }
 function read(t,now=Date.now()){
  let time=now
  if(clip){
   time=clip.time
   if(clip.name!=='day'&&clip.name!=='night'){
    const progress=smooth(0,24,Math.max(0,t-clip.t))
    const minutes=clip.name==='sunset'?-40+74*progress:-29+76*progress
    time+=60000*minutes
   }
  }
  const key=Math.floor(time/1000)
  if(key!==second){
   second=key
   sample=skyAt(new Date(time),site)
  }
  return sample
 }
 const bearing=mode&&mode!=='auto'?select(mode,0):undefined
 return {today,select,read,bearing,
  get mode(){return clip?.name??'auto'},
  get site(){return site},
  set site(value){site=value;stamp=second=undefined;clip=null}
 }
}

export function browserSite(){
 return timeZoneSite(Intl.DateTimeFormat().resolvedOptions().timeZone,-new Date().getTimezoneOffset())
}

export function localSky(){
 const clock=skyClock(browserSite(),new URLSearchParams(globalThis.location?.search).get('sky'))
 // Re-evaluate the time zone after travel or a system settings change.
 globalThis.document?.addEventListener('visibilitychange',()=>{
  if(document.hidden||clock.site.device||clock.mode!=='auto')return
  const next=browserSite()
  if(next.label!==clock.site.label||next.lng!==clock.site.lng)clock.site=next
 })
 return clock
}
