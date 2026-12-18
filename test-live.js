import assert from 'node:assert/strict'
import {PassThrough} from 'node:stream'
import vm from 'node:vm'
import {readFile} from 'node:fs/promises'
import {dialogue} from './web/dialogue.js'
import {conversation,neighbors,replies} from './web/neighbors.js'
import {preview} from './dev.js'
import {shots,answerLine} from './web/prologue.js'

const html=await readFile('index.html','utf8')
const hosted=await readFile('dist/index.html','utf8')
const script=hosted.split('<script>')[1].split('</script>')[0].replace('window.livePreview','true')
const version=script.match(/const revision='([a-f0-9]+)'/)[1]
assert.ok(!html.includes('{{version}}')&&!html.includes('<!--bundle-->'))
const {handle,publish}=preview(version)
function response(){
 const stream=new PassThrough()
 stream.setHeader=(k,v)=>stream[k]=v
 stream.writeHead=(code,headers)=>{stream.status=code;Object.assign(stream,headers);return stream}
 return stream
}
const page=response()
handle({url:'/?test'},page)
let read=''
for await(const chunk of page)read+=chunk.toString()
assert.equal(read,hosted.replace('window.livePreview','true'))
assert.ok(hosted.length<html.length/2,'Hosted page should leave large voice data out')
assert.ok(!hosted.includes('process.env.NODE_ENV'))
const remote=JSON.parse(hosted.split('id="voices" type="application/json">')[1].split('</script>')[0])
const forbidden=response()
handle({url:'/../package.json'},forbidden)
assert.equal(forbidden.status,404)

for(const url of ['/voices/../package.json','/voices/lines.json','/voices/Traveler-01.mp3.js']){
 const denied=response()
 handle({url},denied)
 assert.equal(denied.status,404)
}
let reloads=0,listener
const browser={addEventListener(){},location:{protocol:'http:',reload(){reloads++}},
 EventSource:class{constructor(path){listener=this;this.path=path}}}
browser.window=browser
vm.runInNewContext(script,browser)
const changes=response()
changes.on('data',msg=>listener.onmessage({data:msg.toString().trim().slice(6)}))
handle({url:listener.path},changes)
assert.equal(changes['Content-Type'],'text/event-stream')
publish(version)
assert.equal(reloads,0)
publish('new-build')
assert.equal(reloads,1)
changes.destroy()
let tick
const local={location:{protocol:'file:',reload(){reloads++}},addEventListener(){},
 setInterval(fn){tick=fn},document:{createElement(){return {}},head:{append(tag){assert.match(tag.src,/revision.js/)}}}}
local.window=local
vm.runInNewContext(script,local)
tick()
vm.runInNewContext(await readFile('revision.js','utf8'),local)
assert.equal(reloads,1)
local.sunvaleRevision('new-build')
assert.equal(reloads,2)
console.log('Passed HTML delivery, restricted routes, event-stream refresh and local file refresh')

// Check the actual offline payload, including alternate greetings.
const clips=JSON.parse(html.split('id="voices" type="application/json">')[1].split('</script>')[0])
for(const [actor,lines] of Object.entries(clips)){
 for(const [text,encoded] of Object.entries(lines)){
  const url=remote[actor][text]
  assert.match(url,/^\.\/voices\/[A-Za-z]+-\d+\.mp3\?v=[0-9a-f]+$/)
  const res=response()
  handle({url:url.slice(1)},res)
  const chunks=[]
  for await(const chunk of res)chunks.push(chunk)
  assert.equal(res['Content-Type'],'audio/mpeg')
  assert.ok(Buffer.concat(chunks).equals(Buffer.from(encoded,'base64')),url)
 }
}
console.log('Passed hosted voice delivery and offline parity')
for(const text of [...neighbors.map(p=>p.question),...Object.values(replies)])assert.ok(clips.Traveler[text],text)
for(const p of neighbors){
 for(const props of [{},{done:true},{count:3},{returnedFromRoom:true},{roomKey:true},{reaches:{won:true}}]){
  for(const text of conversation({reaches:{},...props},p))assert.ok(clips[p.name][text],text)
 }
}
for(const [,,text,actor] of shots)assert.ok(clips[actor][text],text)
// The theft ends in the crypt. Neither the voices nor the pictures reveal its destination.
assert.ok(clips.Traveler[answerLine])
assert.ok(!shots.some(([,,text])=>text===answerLine))
assert.doesNotMatch(JSON.stringify(shots),/Cloudspire|Sky Temple|never came back|his trail/i)
assert.match(shots.find(s=>s[4]==='pages')[2],/three little notes/)
assert.ok(shots.some(s=>s[3]==='Lio'&&s[2].includes('sing them back')))
const theft=shots.findIndex(shot=>shot[4]==='theft')
assert.equal(shots[theft][1],1)
assert.equal(shots[theft+1][4],'angry')
assert.equal(shots.filter(s=>s[4]==='theft').length,1)
assert.equal(shots[theft-1][3],'Father')
assert.equal(shots[theft][3],'Traveler')
assert.match(shots[theft][2],/someone… someone/)
assert.equal(shots.at(-2)[3],'Traveler')
assert.match(shots.at(-2)[2],/restore all four regions/)
assert.equal(shots.at(-1)[3],'Lio')
assert.match(shots.at(-1)[2],/We appreciate your help/)
// Skipping while a recording decodes must never replay the old speaker.
const decoded=[],started=[],stopped=[]
const context={
 currentTime:0,
 decodeAudioData:()=>new Promise(resolve=>decoded.push(resolve)),
 createGain:()=>({gain:{setTargetAtTime(){}},connect(){}}),
 createBufferSource:()=>({connect(){},start(){started.push(this)},stop(){stopped.push(this)}})
}
const speech=dialogue(context,{},clips)
const first=speech.say('Pip',neighbors[0].hello)
const second=speech.say('Lio',neighbors[1].hello)
decoded[1]({sampleRate:24000,getChannelData:()=>new Float32Array(2000).fill(.1)})
decoded[0]({})
await Promise.all([first,second])
assert.equal(started.length,1)
assert.ok(speech.mouth('Lio')>.4)
assert.equal(speech.mouth('Pip'),0)
const reply=speech.say('Traveler',neighbors[1].question)
decoded[2]({sampleRate:24000,getChannelData:()=>new Float32Array(2000).fill(.1)})
await reply
assert.equal(speech.mouth('Lio'),0)
assert.ok(speech.mouth('Traveler')>.4)
started[0].onended()
assert.ok(speech.playing)
speech.stop()
assert.deepEqual(started,stopped)
assert.equal(speech.playing,false)
console.log('Passed offline dialogue coverage, interrupted speech and mouth movement')

// The previous actor's delayed fetch must never take over a new reply.
const requests=[],originalFetch=globalThis.fetch
try{
 globalThis.fetch=(url,{signal})=>new Promise(resolve=>requests.push({url,signal,resolve}))
 const online=dialogue(context,{},remote)
 const old=online.say('Pip',neighbors[0].hello)
 const latest=online.say('Lio',neighbors[1].hello)
 assert.ok(requests[0].signal.aborted)
 const ok={ok:true,arrayBuffer:async()=>new ArrayBuffer(3)}
 requests[0].resolve(ok)
 await old
 assert.equal(decoded.length,3)
 requests[1].resolve(ok)
 await new Promise(resolve=>setImmediate(resolve))
 decoded[3]({})
 await latest
 assert.equal(started.length,3)
 online.stop()
 assert.deepEqual(started,stopped)
}finally{globalThis.fetch=originalFetch}
console.log('Passed on-demand voice cancellation')
