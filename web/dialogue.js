// The build embeds each line as a separate MP3. Decode just the current
// speaker's line and ignore late decodes after a skip or a change of scene.
export function dialogue(ctx,master,clips){
 let active=null
 function stop(){
  const old=active
  active=null
  if(!old?.source)return
  old.volume.gain.setTargetAtTime(0,ctx.currentTime,.008)
  old.source.stop(ctx.currentTime+.04)
 }
 async function say(actor,text){
  stop()
  const encoded=clips[actor]?.[text]
  if(!encoded)return
  const line={actor}
  active=line
  try{
   const data=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
   const buffer=await ctx.decodeAudioData(data.buffer)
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
   if(active===line)active=null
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
