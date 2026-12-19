import assert from 'node:assert/strict'
import {Color} from 'three'
import {skyAt,skyClock,skyEvents,timeZoneSite} from '../web/rendering/sky.js'
import {horizon} from '../web/rendering/light.js'
import {farBank,landing} from '../web/gameplay/reaches.js'
import {crossings} from '../web/gameplay/crossings.js'

// Exercise the same local calendar day regardless of the machine running the test.
process.env.TZ='America/New_York'
const ny=timeZoneSite('America/New_York',-240),tokyo=timeZoneSite('Asia/Tokyo',540)
const june=new Date('2026-06-21T16:49:30Z'),december=new Date('2026-12-21T16:00Z')
assert.equal(skyAt(june,ny).night,0)
assert.equal(skyAt(june,tokyo).night,1)
assert.equal(timeZoneSite('unknown',330).lng,82.5)
const dark=skyAt(new Date('2026-02-17T12:00Z'),ny),full=skyAt(new Date('2026-03-03T12:00Z'),ny)
assert.ok(dark.fraction<.01&&full.fraction>.99)
assert.equal(dark.phase,'New moon')
assert.equal(full.phase,'Full moon')
for(const phase of [dark,full,skyAt(june,ny)])assert.ok(Math.abs(Math.hypot(...phase.bright)-1)<1e-7)

const clock=skyClock(ny)
for(const name of ['sunrise','sunset','moonrise']){
 const bearing=clock.select(name,5,june)
 const body=name==='moonrise'?'moon':'sun'
 const start=clock.read(5),end=clock.read(29)
 assert.ok(name==='sunset'?bearing>180:bearing<180)
 assert.ok(name==='sunset'?start[body].altitude>0:start[body].altitude<0)
 assert.ok(name==='sunset'?end[body].altitude<0:end[body].altitude>0)
 if(body==='sun')assert.ok(Math.abs(start.night-end.night)>.8)
 assert.equal(clock.read(40),end,'Hold the final sky after the preview')
}
clock.select('night',40,june)
assert.equal(clock.read(41,+june).night,1)
clock.select('auto',41,june)
assert.equal(clock.read(41,+june).night,0)
clock.site=tokyo
assert.equal(clock.read(41,+june).night,1,'A location change invalidates the cached light')
for(const lat of [78,-78]){
 clock.site={lat,lng:16}
 assert.equal(clock.today(june).sunset,null)
 assert.equal(clock.select('sunrise',42,december),undefined)
 assert.equal(clock.mode,'auto')
 assert.equal(clock.read(42,+june).night,lat>0?0:1)
 assert.equal(clock.read(42,+december).night,lat>0?1:0)
}
console.log('Passed local daylight, polar seasons, lunar phases and sky previews')

// Crossing either seam must preserve the destination's fog and sky color.
for(const state of [skyAt(june,ny),skyAt(june,tokyo),skyAt(skyEvents(june,ny).sunset,ny)]){
 for(const [i,road] of crossings.entries()){
  const from=horizon(new Color(),i,state,road,landing.z)
  const to=horizon(new Color(),i,state,road,farBank.z)
  assert.equal(from.getHex(),horizon(new Color(),i,state).getHex())
  assert.equal(to.getHex(),horizon(new Color(),i+1,state).getHex())
 }
}
console.log('Passed both ends of all three crossings in daylight, twilight and darkness')
