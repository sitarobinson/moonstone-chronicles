// Display time controls drawing only. Input, simulation and sound still run
// on every animation callback, including ones between two rendered frames.
export function framePacer(gl){
 let marker,issued=0,sampleAt=0,pressure=0
 let recovery=0,required=30,resumed=-Infinity
 let limited=false,next=0,elapsed=0,reuseShadow=false,last
 function discard(){
  if(marker)gl.deleteSync(marker)
  marker=null
 }
 function reset(){
  discard()
  last=undefined
  next=elapsed=sampleAt=pressure=recovery=0
  required=30
  resumed=-Infinity
  limited=reuseShadow=false
 }
 function sample(now){
  if(!marker)return
  const age=now-issued
  const result=gl.clientWaitSync(marker,0,0)
  // Allow three refreshes at 60 Hz for normal browser buffering.
  const busy=result===gl.TIMEOUT_EXPIRED
  if(busy&&age<48)return
  discard()
  if(result===gl.WAIT_FAILED)return
  pressure=busy?Math.min(3,pressure+1):Math.max(0,pressure-1)
  if(!limited&&pressure===3){
   // If full speed immediately overloads the GPU again, allow more
   // time at the steady cadence before trying it again.
   required=now-resumed<3000?Math.min(240,required*2):30
   limited=true
   recovery=0
   next=0
  }else if(limited){
   // Require sustained headroom before accelerating again so the rate
   // doesn't flip back and forth whenever the queue briefly empties.
   if(busy)recovery=0
   else if(age<=38)recovery+=age<22?3:1
   else recovery=Math.max(0,recovery-2)
   if(recovery>=required){
    resumed=now
    limited=false
    pressure=next=0
   }
  }
 }
 return {
  reset,
  step(stamp,dt,now){
   if(last!==undefined&&(stamp-last>150||stamp<last))reset()
   last=stamp
   sample(now)
   elapsed+=dt
   if(limited){
    if(stamp+2<next)return
    const period=1000/30
    next=(next&&stamp-next<period?next:stamp)+period
   }
   // Intermediate load can reuse one town shadow pass. When the whole
   // frame is already paced to 30 Hz, refresh shadows on every draw.
   reuseShadow=!limited&&pressure>0&&!reuseShadow&&elapsed<.036
   const frameTime=Math.min(.085,elapsed)
   elapsed=0
   return frameTime
  },
  submitted(now){
   if(!gl?.fenceSync||marker||now<sampleAt)return
   marker=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   issued=now
   sampleAt=now+160
  },
  get reuseShadow(){return reuseShadow}
 }
}
