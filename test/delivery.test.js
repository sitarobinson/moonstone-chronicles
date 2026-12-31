import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {preview} from 'vite'
import {dialogue} from '../web/audio/dialogue.js'
import {conversation,neighbors,replies} from '../web/gameplay/neighbors.js'
import {shots,answerLine} from '../web/story/prologue.js'

const html=await readFile('index.html','utf8')
const hosted=await readFile('dist/index.html','utf8')
const manifest=page=>JSON.parse(page.match(/<script id="voices" type="application\/json">(.*?)<\/script>/s)[1])
const clips=manifest(html),remote=manifest(hosted)
assert.doesNotMatch(hosted,/@vite\/client|@react-refresh|offlineReload/)
assert.doesNotMatch(html,/<link rel="stylesheet"|<script [^>]*src=|@vite\/client|@react-refresh/)
assert.ok(hosted.length<html.length/2,'Hosted page should leave large voice data out')

// Exercise the same static server used for LAN previews, on a loopback port.
const server=await preview({preview:{host:'127.0.0.1',port:0}})
try{
 const base='http://127.0.0.1:'+server.httpServer.address().port+'/'
 async function asset(path,type){
  const response=await fetch(new URL(path,base))
  assert.equal(response.status,200,path)
  assert.equal(response.headers.get('content-type').split(';')[0],type)
  return Buffer.from(await response.arrayBuffer())
 }
 assert.equal((await asset('?studio=toto','text/html')).toString(),hosted)
 for(const path of ['package.json','web/main.js','main.js','test/delivery.test.js','voices/lines.json','voices/Traveler-01.mp3.js']){
  assert.equal((await fetch(base+path)).status,404,path)
 }

 const script=hosted.match(/<script [^>]*src="([^"]+\.js)"/)[1]
 const code=(await asset(script,'text/javascript')).toString()
 assert.ok(!code.includes('process.env.NODE_ENV'))
 assert.ok(html.includes('<script type="module">'+code.replaceAll('</script','<\\/script')+'</script>'))

 const href=hosted.match(/<link [^>]*href="([^"]+\.css)"/)[1]
 let css=(await asset(href,'text/css')).toString()
 for(const selector of [':root','#hud','#panel','#atlas','#story','#creator','#studio'])assert.ok(css.includes(selector),selector)
 for(const [name,type] of [['Heroine','png'],['Relics','png'],['World','webp']]){
  const path=css.match(new RegExp('url\\(([^)]*'+name+'-[^)]*\\.'+type+')\\)'))[1]
  const image=await asset(new URL(path,new URL(href,base)),'image/'+type)
  assert.ok(image.equals(await readFile('web/images/'+name+'.'+type)),name)
  css=css.replaceAll(path,'data:image/'+type+';base64,'+image.toString('base64'))
 }
 assert.ok(html.includes('<style>'+css+'</style>'),'Hosted and offline styles differ')

 const lines=JSON.parse(await readFile('web/voices/lines.json','utf8'))
 assert.deepEqual(Object.keys(clips.Hero),lines.Traveler)
 for(const [actor,texts] of Object.entries({...lines,Hero:lines.Traveler})){
  for(const [i,text] of texts.entries()){
   const path='./voices/'+actor+'-'+String(i+1).padStart(2,'0')+'.mp3'
   const url=remote[actor][text]
   const audio=await asset(url,'audio/mpeg')
   assert.equal(url,path+'?v='+createHash('sha256').update(audio).digest('hex').slice(0,12))
   assert.ok(audio.equals(Buffer.from(clips[actor][text],'base64')),url)
  }
 }
}finally{
 server.httpServer.closeIdleConnections()
 await server.close()
}
console.log('Passed Vite preview routes and offline script, stylesheet, image and voice parity')

let tick,reloads=0
const local={location:{protocol:'file:',reload(){reloads++}},
 setInterval(fn){tick=fn},document:{createElement(){return {}},head:{append(tag){assert.match(tag.src,/revision.js/)}}}}
local.window=local
vm.runInNewContext(html.match(/<script id="offlineReload">(.*?)<\/script>/s)[1],local)
tick()
vm.runInNewContext(await readFile('revision.js','utf8'),local)
assert.equal(reloads,0)
local.sunvaleRevision('new-build')
assert.equal(reloads,1)
console.log('Passed local file refresh')

for(const text of [...neighbors.map(p=>p.question),...Object.values(replies)])assert.ok(clips.Traveler[text],text)
const victories=[1,2,3].map(count=>({
 count:3,done:true,reaches:{bosses:[0,1,2].map(i=>({hp:i<count?0:1}))}
}))
for(const p of neighbors){
 for(const props of [{},{count:3},...victories,{returnedFromRoom:true},{roomKey:true},{reaches:{won:true}}]){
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
assert.match(shots[theft][2],/someone stole the Moonstone/)
assert.equal(shots.at(-2)[3],'Traveler')
assert.match(shots.at(-2)[2],/restore all four regions/)
assert.equal(shots.at(-1)[3],'Lio')
assert.match(shots.at(-1)[2],/I’m glad you’re here/)
// Skipping while a recording decodes must never replay the old speaker.
const decoded=[],started=[],stopped=[]
const context={
 currentTime:0,
 decodeAudioData:()=>new Promise(resolve=>decoded.push(resolve)),
 createGain:()=>({gain:{setTargetAtTime(){}},connect(){}}),
 createBufferSource:()=>({connect(){},start(){started.push(this)},stop(){stopped.push(this)}})
}
const speech=dialogue(context,{},clips)
const [pip,lio]=neighbors.map(person=>conversation({},person)[0])
const first=speech.say('Pip',pip)
const second=speech.say('Lio',lio)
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

// The editor saves into the same character object between conversations.
{
 const character={gender:0}
 let heard
 const player=dialogue({
  currentTime:0,createGain:context.createGain,
  createBufferSource:()=>({connect(){},start(){},stop(){}}),
  async decodeAudioData(bytes){
   heard=Buffer.from(bytes).toString('base64')
   return {sampleRate:24000,getChannelData:()=>new Float32Array(2000).fill(.1)}
  }
 },{},clips,character)
 async function expectVoice(actor,text,voice){
  heard=null
  await player.say(actor,text)
  assert.ok(heard&&heard===clips[voice][text],voice+' · '+text)
  assert.ok(player.mouth(actor)>.4)
 }
 await expectVoice('Traveler',shots[0][2],'Traveler')
 character.gender=1
 for(const [,,text,actor] of shots)await expectVoice(actor,text,actor==='Traveler'?'Hero':actor)
 for(const text of Object.keys(clips.Traveler)){
  assert.ok(clips.Hero[text]!==clips.Traveler[text],text)
  await expectVoice('Traveler',text,'Hero')
 }
 character.gender=0
 await expectVoice('Traveler',neighbors[1].question,'Traveler')
 player.stop()
}
console.log('Passed Hero and Heroine narration, journal reading, mapmaker and replies')

// The previous actor's delayed fetch must never take over a new reply.
const requests=[],originalFetch=globalThis.fetch
try{
 globalThis.fetch=(url,{signal})=>new Promise(resolve=>requests.push({url,signal,resolve}))
 const online=dialogue(context,{},remote)
 const old=online.say('Pip',pip)
 const latest=online.say('Lio',lio)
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
