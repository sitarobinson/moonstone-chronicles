import assert from 'node:assert/strict'
import {framePacer} from '../web/rendering/frames.js'

// One GPU marker can be outstanding. Reading it must never wait for work.
function screen(hz){
 let queued=false,markers=0,issued=0,stamp=0
 const dt=1/hz
 const pace=framePacer({
  TIMEOUT_EXPIRED:1,
  fenceSync(){assert.equal(markers++,0);issued++;return {}},
  clientWaitSync(marker,flags,timeout){
   assert.equal(timeout,0)
   return queued?1:2
  },
  deleteSync(){markers--}
 })
 function frames(count,busy){
  queued=busy
  const visible=[]
  for(let i=0;i<count;i++){
   const elapsed=pace.step(stamp,dt,stamp)
   if(elapsed!==undefined){
    pace.submitted(stamp)
    visible.push({time:stamp,elapsed,shared:pace.reuseShadow})
   }
   stamp+=dt*1000
  }
  return visible
 }
 return {frames,pace,get markers(){return markers},get issued(){return issued}}
}

for(const hz of [60,120]){
 const screenTest=screen(hz)
 const {frames,pace}=screenTest
 const normal=frames(hz,false)
 assert.equal(normal.length,hz)
 assert.ok(!normal.some(f=>f.shared))
 assert.ok(screenTest.issued<=7)
 // A single slow result only affects shadows, never two frames in a row.
 const spike=frames(hz/10,true)
 assert.equal(spike.length,hz/10)
 assert.ok(spike.some(f=>f.shared))
 assert.ok(spike.every((f,i)=>!f.shared||!spike[i-1]?.shared))
 assert.equal(frames(hz,false).length,hz)

 frames(hz,true)
 const limited=frames(2*hz,true)
 assert.equal(limited.length,60)
 assert.ok(limited.every(f=>!f.shared&&Math.abs(f.elapsed-1/30)<1e-6))
 for(let i=1;i<limited.length;i++)
  assert.ok(Math.abs(limited[i].time-limited[i-1].time-1000/30)<1e-6)
 assert.equal(frames(hz,false).length,30,'Brief relief should not change cadence')
 frames(hz,false)
 assert.equal(frames(hz,false).length,hz,'Recover full rate with sustained headroom')
 // Slowing down again immediately should extend the next recovery window.
 frames(hz,true)
 assert.equal(frames(2*hz,false).length,60)
 pace.reset()
 assert.equal(screenTest.markers,0)
 assert.equal(frames(hz,false).length,hz)
 pace.reset()
 assert.equal(screenTest.markers,0)
}

const fallback=framePacer({})
fallback.submitted(0)
assert.equal(fallback.step(20,.02,20),.02)
assert.equal(fallback.reuseShadow,false)
