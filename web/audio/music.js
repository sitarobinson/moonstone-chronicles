import {score} from './score.js'

const rate=24000,tau=Math.PI*2
const {sin,exp,min,max}=Math
// Sample a small bank of instruments at minor-third intervals. Each voice
// has its own attack, partials and decay, including a little finger noise.
const bank=new Map()
function sample(voice,key){
 const name=voice+key
 if(bank.has(name))return bank.get(name)
 const hz=440*2**((key-69)/12)
 const length={brush:.16,drum:.53,wood:1.4,lute:2,harp:3,glass:4,piano:4}[voice]??5
 const data=new Float32Array(rate*length)
 let state=key+1,last=0
 for(let i=0;i<data.length;i++){
  const t=i/rate,p=t*tau*hz
  state=state*16807%2147483647
  const noise=state/1073741824-1
  const air=noise-last
  last=noise
  let v
  switch(voice){
   case 'brush':v=air*.42*exp(-31*t);break
   case 'drum':v=sin(676*t+7*(1-exp(-45*t)))*exp(-10*t)+.13*noise*exp(-71*t);break
   case 'wood':v=sin(p)*exp(-6*t)+.42*sin(4.03*p)*exp(-17*t)+.13*noise*exp(-140*t);break
   case 'glass':v=sin(p)*exp(-1.42*t)+.27*sin(2.01*p)*exp(-2.6*t)+.19*sin(2.73*p)*exp(-5*t);break
   case 'harp':
   case 'lute':{
    const a=voice==='harp'?1.76:2.62
    v=sin(p)*exp(-a*t)+.45*sin(2*p)*exp(-a*2*t)+.29*sin(3*p)*exp(-a*3*t)+.11*noise*exp(-100*t)
    break
   }
   case 'piano':v=(.6*sin(p)+.4*sin(p*1.003))*exp(-1.32*t)+.48*sin(p*2.002)*exp(-2.7*t)+.24*sin(p*3.008)*exp(-5*t)+.09*sin(p*5.04)*exp(-10*t);break
   case 'bass':v=(sin(p)+.44*sin(2*p)+.12*sin(3*p))*exp(-.67*t);break
   case 'strings':v=.42*sin(p)+.33*sin(p*1.004)+.32*sin(.997*p)+.26*sin(2.005*p)+.14*sin(2.991*p)+.08*sin(4.02*p);break
   default:{
    const q=p+.17*sin(t*31)*min(t*3,1)-.46*(1-exp(-28*t))
    v=sin(q)+.17*sin(q*2)+(voice==='reed'?.32:.064)*sin(q*3)+.014*air
    if(voice==='pipe')v+=.21*sin(2*q)*exp(-5*t)
    v*=.83+.05*sin(t*5)+.08*sin(t*13)
   }
  }
  data[i]=v*min(1,(length-t)*9)
 }
 bank.set(name,data)
 return data
}
const envelopes={
 strings:[.42,.59],bass:[.024,.18],reed:[.066,.17],flute:[.049,.18],pipe:[.021,.12],
 harp:[.004,.67],lute:[.005,.32],wood:[.003,.24],piano:[.006,.76],glass:[.009,1.52],
 brush:[.006,.05],drum:[.002,.1]
}

// Mix short slices off the critical rendering path. Wrap note releases
// and early reflections into the first bar for a seamless loop.
export async function renderTrack(id,yieldToGame,restored=false){
 const {notes,seconds}=score(id,restored),size=Math.round(seconds*rate)
 const left=new Float32Array(size),right=new Float32Array(size)
 let last=performance.now()
 for(const {voice,time,midi,len,volume,pan} of notes){
  const key=Math.round(midi/3)*3,step=2**((midi-key)/12),wave=sample(voice,key)
  const [attack,release]=envelopes[voice]
  const start=Math.round((time+.006*sin(19*time+midi))*rate)+size
  const count=min(Math.floor((wave.length-1)/step),Math.round((len+release)*rate))
  const gain=.105*volume*(1+.062*sin(2.7*time+midi))
  const l=gain*Math.sqrt(1-pan),r=gain*Math.sqrt(1+pan)
  for(let j=0;j<count;j++){
   const p=j*step,k=p|0
   const value=(wave[k]+(wave[k+1]-wave[k])*(p-k))*min(1,j/(rate*attack))*min(1,(count-j)/(rate*release))**2
   const at=(start+j)%size
   left[at]+=l*value
   right[at]+=r*value
  }
  if(yieldToGame&&performance.now()-last>5){
   await yieldToGame()
   last=performance.now()
  }
 }
 // Crossfeed a diffuse tail, longer in the marsh and mountains.
 const wet=[.105,.071,.14,.083,.146][id]
 for(let k=0;k<size;k++){
  const a=(k+size-1289)%size,b=(k+size-2221)%size,c=(k+size-4057)%size
  left[k]+=wet*(right[a]+.78*left[b]+.64*right[c])
  right[k]+=wet*(left[b]+.78*right[a]+.64*left[c])
  if(yieldToGame&&k%200000===0)await yieldToGame()
 }
 return {left,right,rate}
}

// Transfer the channels once, without copying a whole arrangement through
// the animation loop. Keep the sliced path for browsers that block workers.
async function mix(track,restored,MusicWorker){
 if(MusicWorker){
  let worker
  try{
   worker=new MusicWorker()
   return await new Promise((resolve,reject)=>{
    worker.onmessage=event=>resolve(event.data)
    worker.onerror=event=>{event.preventDefault();reject(event.error)}
    worker.onmessageerror=reject
    worker.postMessage({track,restored})
   })
  }catch{
   // Some offline browsers disallow blob workers.
  }finally{
   worker?.terminate()
  }
 }
 return renderTrack(track,()=>new Promise(resolve=>setTimeout(resolve,0)),restored)
}

export function musicPlayer(ctx,master,MusicWorker){
 const bus=ctx.createGain()
 bus.connect(master)
 const cache=new Map()
 let current=null,requested=-1
 function retire(){
  if(!current)return
  const {source,volume}=current,now=ctx.currentTime
  volume.gain.setTargetAtTime(0,now,.46)
  source.stop(now+2.5)
  current=null
 }
 async function play(id,track,restored){
  if(id===requested)return
  requested=id
  if(track<0){retire();return}
  if(current?.id===id)return
  if(!cache.has(id)){
   cache.set(id,mix(track,restored,MusicWorker).then(({left,right,rate})=>{
    const buffer=ctx.createBuffer(2,left.length,rate)
    buffer.copyToChannel(left,0)
    buffer.copyToChannel(right,1)
    return buffer
   }))
  }
  const buffer=await cache.get(id)
  if(requested!==id||current?.id===id)return
  const source=ctx.createBufferSource(),volume=ctx.createGain()
  source.buffer=buffer
  source.loop=true
  source.connect(volume)
  volume.connect(bus)
  volume.gain.value=0
  volume.gain.setTargetAtTime(1,ctx.currentTime,current?.37:.042)
  retire()
  current={source,volume,id}
  source.start()
  // Keep only the current track and one recent destination.
  if(cache.size>2)for(const key of cache.keys())if(key!==id&&cache.size>2)cache.delete(key)
 }
 return {
  play(track,restored=false){
   // The same region can change arrangement while its first render is pending.
   const id=restored&&track>0?'reprise'+track:track
   if(id!==requested)return play(id,track,restored)
  },
  level(value){bus.gain.setTargetAtTime(value,ctx.currentTime,.1)}
 }
}
