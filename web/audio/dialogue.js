// Offline pages embed MP3s. Hosted pages fetch one line at a time.
// Ignore late network and decoder results when the speaker changes.
export function dialogue(ctx,master,clips,character={}){
 let active=null
 function stop(){
  const old=active
  active=null
  old?.request?.abort()
  if(!old?.source)return
  old.volume.gain.setTargetAtTime(0,ctx.currentTime,.008)
  old.source.stop(ctx.currentTime+.04)
 }
 async function say(actor,text){
  stop()
  // Read the saved look at playback time. Both voices animate the Traveler rig.
  const voice=actor==='Traveler'&&character.gender===1?'Hero':actor
  const encoded=clips[voice]?.[text]
  if(!encoded)return
  const line={actor}
  active=line
  try{
   let data
   if(encoded.startsWith('./voices/')){
    line.request=new AbortController()
    const timeout=setTimeout(()=>line.request.abort(),5000)
    try{
     const response=await fetch(encoded,{signal:line.request.signal})
     if(!response.ok)throw new Error('Recording unavailable')
     data=await response.arrayBuffer()
    }finally{clearTimeout(timeout)}
    if(active!==line)return
   }else data=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer
   const buffer=await ctx.decodeAudioData(data)
   if(line!==active)return
   const source=ctx.createBufferSource(),volume=ctx.createGain()
   source.buffer=buffer
   source.connect(volume)
   volume.connect(master)
   source.onended=()=>{if(active===line)active=null}
   const start=ctx.currentTime
   Object.assign(line,{source,volume,start})
   source.start(start)
  }catch(error){
   if(active!==line)return
   active=null
   console.warn('Using captions for '+actor,error)
  }
 }
 function mouth(actor){
  if(!active?.source||actor!==active.actor)return 0
  const buffer=active.source.buffer,pcm=buffer.getChannelData(0)
  const at=Math.floor((ctx.currentTime-active.start)*buffer.sampleRate)
  const from=Math.max(0,at-Math.floor(.043*buffer.sampleRate))
  const to=Math.min(pcm.length,at+Math.floor(.04*buffer.sampleRate))
  let power=0
  for(let i=from;i<to;i+=4)power+=pcm[i]*pcm[i]
  return Math.min(.74,5*Math.sqrt(power*4/Math.max(1,to-from)))
 }
 return {say,stop,mouth,get playing(){return !!active}}
}
