import assert from 'node:assert/strict'
import {PassThrough} from 'node:stream'
import vm from 'node:vm'
import {readFile} from 'node:fs/promises'
import {dialogue} from './web/dialogue.js'
import {conversation,neighbors,replies} from './web/neighbors.js'
import {preview} from './dev.js'
import {shots,answerLine} from './web/prologue.js'

const html=await readFile('index.html','utf8')
const script=html.split('<script>')[1].split('</script>')[0]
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
assert.equal(read,html)
const forbidden=response()
handle({url:'/../package.json'},forbidden)
assert.equal(forbidden.status,404)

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
