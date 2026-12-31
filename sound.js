// Synthesize mono samples once on the first user gesture. No external audio files.
import {greeting,sniffBreath,drawPhase} from './web/characters/acting.js'
import {dialogue} from './web/audio/dialogue.js'
import {musicPlayer} from './web/audio/music.js'
import {dragonRoar} from './web/audio/roar.js'
import {callAge,positionAt,warningLead} from './web/gameplay/patrol.js'
import {Vector3} from 'three'
const rate=24000,tau=Math.PI*2,{sin,exp}=Math
export function synth(seconds,sample){
 const data=new Float32Array(Math.round(seconds*rate))
 for(let i=0;i<data.length;i++){
  const t=i/rate
  data[i]=sample(t,Math.random()*2-1)*Math.min(1,t*200,(seconds-t)*80)
 }
 return data
}
function mew(){
 let phase=0
 return synth(.39,t=>{
  const u=t/.39
  const arch=sin(u*Math.PI)
  phase+=tau/rate*(548+224*sin(Math.PI*u**.67)-148*u+7*sin(46*t))
  return .46*arch**.72*(sin(phase)+.39*sin(2*phase)+.23*arch*sin(3*phase))
 })
}
function bark(){
 let phase=0,breath=0,noise=0
 return synth(.235,(t,n)=>{
  const u=t/.235
  breath+=.042*(n-breath)
  noise+=.28*(n-noise)
  phase+=tau/rate*(355+225*sin(4.4*u))*(1+.036*sin(47*t)+.09*breath)
  const growl=phase+.2*sin(phase*.47)+.28*noise
  const throat=sin(growl)+.67*sin(2*growl)+.44*sin(3*growl)+.3*sin(6*growl)
  return .6*Math.min(1,u*12)*(1-u*u)*(.86+.14*sin(112*t))*Math.tanh(.85*throat+.14*noise)
 })
}
function echo(call){
 // Two dark, diffuse reflections from different sides of the valley.
 const wet=new Float32Array(call.length+Math.round(.54*rate))
 for(const [seconds,level] of [[.183,.174],[.321,.115],[.527,.06]]){
  const offset=Math.round(seconds*rate)
  let dull=0
  for(let i=0;i<call.length;i++){
   dull+=.27*(call[i]-dull)
   wet[i+offset]+=level*dull
  }
 }
 for(let i=0;i<call.length;i++)wet[i]+=.87*call[i]
 return wet
}
function rush(seconds,cutoff,attack){
 let low=0,mid=0
 return synth(seconds,(t,n)=>{
  low+=cutoff*(n-low)
  mid+=.3*(n-mid)
  return Math.min(1,t/attack)*(1-(t/seconds)**3)*Math.tanh(4*low+.37*mid)*(.85+.15*sin(29*t))
 })
}
// Round off the gritty high frequencies and let each footfall fade quickly.
function footfall(impact){
 let soft=0
 return impact.map((value,i)=>{
  soft+=.12*(value-soft)
  return soft*exp(-18*i/rate)
 })
}
// A shoe brushing off the ground, followed by a softer rustle of cloth.
function pushOff(){
 let low=0,mid=0
 return synth(.18,(t,n)=>{
  low+=.075*(n-low)
  mid+=.34*(n-mid)
  const scuff=Math.min(1,t*130)*exp(-38*t)
  const fabric=exp(-(((t-.075)/.039)**2))
  return (1.3*low+.55*mid)*scuff+.42*(mid-low)*fabric
 })
}

// Two slightly staggered soles. Short, damped resonances give each
// contact some weight without turning the impact into a pitched note.
function touchdown(){
 let low=0,mid=0
 return synth(.21,(t,n)=>{
  low+=.064*(n-low)
  mid+=.29*(n-mid)
  const sole=(u,hz)=>u<=0?0:Math.min(1,310*u)*(
   (.34*sin(tau*hz*u)+.16*sin(tau*hz*1.73*u)+.77*low)*exp(-38*u)+
   .28*(mid-low)*exp(-64*u))
  return sole(t,123)+.63*sole(t-.032,106)+.14*low*exp(-14*t)
 })
}

// A little breath before the vowel, a rising onset and a rounded falling
// tail. Keep this greeting gentler than the high barks on finding treasure.
function woof(){
 let breath=0,phase=0
 return synth(.27,(t,n)=>{
  breath+=.18*(n-breath)
  const pitch=212+162*exp(-((t-.061)**2)/.003)-94*t
  phase+=tau/rate*pitch*(1+.057*breath+.024*sin(166*t))
  const throat=sin(phase)+.63*sin(2*phase)+.21*sin(3*phase)+.17*sin(phase*.5)
  const envelope=(1-exp(-t*84))*exp(-t*11)*(1-t/.27)
  return envelope*(.85*Math.tanh(throat*1.46)+breath*(.55+.74*exp(-t*36)))
 })
}
// Curved pitch sweeps give each creature a short, recognisable call.
// Filter the noise before mixing it with the voice to soften the transients.
function creature(seconds,pitch,voice,cutoff=.1){
 let phase=0,noise=0
 return synth(seconds,(t,n)=>{
  const u=t/seconds
  noise+=cutoff*(n-noise)
  phase+=tau*pitch(u)/rate
  return Math.tanh(voice(phase,u,noise))*Math.min(1,16*u,5*(1-u))
 })
}
function monsterSamples(){
 return {
  sprout:creature(.29,u=>167+440*sin(2.8*u), (p,u)=>sin(p+.24*sin(2*p))*exp(-2.6*u)),
  tumble:creature(.69,u=>206-133*u,(p,u,n)=>sin(Math.PI*u)*(.33*sin(p)+3*n)*(.71+.29*sin(13*u)),.041),
  thud:creature(.29,u=>54+126*exp(-12*u),(p,u,n)=>(sin(p)+2*n)*exp(-6*u)),
  trill:creature(.46,u=>465+165*sin(10*u)-123*u,(p,u)=>sin(p+.4*sin(2*p))*(.54+.42*sin(14*u))),
  fuse:creature(.69,u=>650-495*u,(p,u,n)=>(.21*sin(p)+1.32*n)*(.78+.22*sin(92*u)),.27),
  boom:creature(.75,u=>46+109*exp(-14*u),(p,u,n)=>(1.26*sin(p)+5*n)*exp(-4.9*u),.085),
  gulp:creature(.58,u=>237+262*u+95*sin(21*u),(p,u)=>sin(p)*(.46+.38*sin(21*u))),
  spray:creature(.82,u=>1310+310*sin(52*u),(p,u,n)=>1.25*n+.13*sin(p)*sin(29*u),.34),
  snarl:creature(.59,u=>174+97*sin(3*u),(p,u,n)=>sin(Math.PI*u)*(sin(p+.8*sin(p*.5)+n)+.38*sin(3*p))*(.67+.24*sin(63*u))),
  flare:creature(.57,u=>104+350*exp(-9*u),(p,u,n)=>(.67*sin(p)+4.2*n)*exp(-2.8*u),.074),
  omen:creature(.94,u=>102+62*u,(p,u,n)=>sin(Math.PI*u)*(.6*sin(p)+.38*sin(1.49*p)+.19*sin(3*p)+n)),
  vanish:creature(.34,u=>433-321*u,(p,u,n)=>(sin(p+.33*sin(2*p))+n)*exp(-2.5*u))
 }
}
function woodenDoor(){
 // The latch releases twice as the handle turns, then the panel shifts.
 // Dampen each resonance quickly so the hinge doesn't sound like a whistle.
 let low=0,mid=0
 return synth(.36,(t,n)=>{
  low+=.045*(n-low)
  mid+=.32*(n-mid)
  const latch=u=>u<0?0:Math.min(1,u*1100)*(
   .36*(n-mid)*exp(-175*u)+(.18*sin(tau*820*u)+.1*sin(tau*1427*u))*exp(-98*u))
  const u=Math.max(0,t-.067)
  const wood=(.31*sin(tau*138*u)+.16*sin(tau*251*u)+.27*mid)*exp(-36*u)
  const swing=(.53*low+.075*mid)*sin(Math.PI*u/.293)**2
  return latch(t-.009)+.58*latch(t-.048)+Math.min(1,u*500)*wood+swing
 })
}
export function samples(){
 return {
  ...monsterSamples(),
  roar:echo(dragonRoar(rate)),bark:bark(),woof:woof(),mew:mew(),fire:rush(1.85,.031,.15),
  sniff:rush(.137,.43,.073),silk:rush(.294,.19,.091),
  clasp:synth(.205,(t,n)=>.52*(sin(tau*t*682)+.46*sin(tau*t*1871)+.37*n)*exp(-31*t)),
  door:woodenDoor(),
  landing:touchdown(),step:footfall(rush(.13,.11,.014)),jump:pushOff(),
  wing:rush(.71,.012,.28),
  bird:synth(.21,t=>.42*sin(t*tau*(1820+710*t+45*sin(52*t)))*sin(Math.PI*t/.21)),
  bell:synth(3.7,t=>[293,586,882,1172,1567].reduce((v,f,i)=>v+.21*sin(tau*f*t)*exp(-t*(1.25+i*.52)),0)),
  hurt:synth(.52,(t,n)=>.56*(sin(tau*t*(114-85*t))+.39*n)*exp(-7*t)),
  glass:echo(synth(1.56,t=>.42*(1-exp(-95*t))*exp(-3*t)*
   (sin(tau*587.33*t)+.32*sin(tau*1177*t)+.16*sin(tau*1754*t)*exp(-6*t)))),
  chime:synth(.62,t=>.56*(sin(tau*523*t)+.38*sin(tau*1046*t))*exp(-8*t))
 }
}
export function soundscape(character={},MusicWorker){
 let speech,pending
 let ctx,master,music,lastLevel,muted=false,wasFiring=false,step=0,jumping=false,fallSpeed=0,wing=0,birds=2
 let nextSniff=0,lastWoof=0,lastCall=-1,filter,pan,flightBus,inhaling=false,draw=0
 const barkLevel=.5
 const relative=new Vector3()
 const buffers={},voices=new Set()
 function play(name,gain=1,speed=1,delay=0,bus=master,side=0){
  if(!ctx||muted)return
  const source=ctx.createBufferSource(),volume=ctx.createGain()
  if(character.pet&&(name==='bark'||name==='woof'))name='mew'
  source.buffer=buffers[name];source.playbackRate.value=speed
  volume.gain.value=gain
  source.connect(volume)
  if(side&&ctx.createStereoPanner){
   const stereo=ctx.createStereoPanner()
   stereo.pan.value=side
   volume.connect(stereo)
   stereo.connect(bus)
  }else volume.connect(bus)
  voices.add(source)
  source.onended=()=>voices.delete(source)
  source.start(ctx.currentTime+delay)
 }
 // Track the source throughout each call, including the reflected tail.
 function dragon(g){
  if(!ctx)return
  let distance=18,side=0
  if(g.pos){
   positionAt(g.t,relative).sub(g.pos)
   distance=relative.length()
   side=(relative.x*Math.cos(g.yaw)+relative.z*Math.sin(g.yaw))/Math.max(distance,1)
  }
  const amount=1/(1+(distance/34)**2),sheltered=g.room>=0||g.laneRoom>=0
  if(filter)filter.frequency.setTargetAtTime(sheltered?720:730+amount*8250,ctx.currentTime,.084)
  if(pan)pan.pan.setTargetAtTime(side*.78,ctx.currentTime,.068)
  flightBus.gain.setTargetAtTime((.09+1.11*amount)*(sheltered?.27:1),ctx.currentTime,.093)
  const age=callAge(g)
  if(age>=0&&lastCall<0){
   const incoming=g.t>=g.attackAt-warningLead
   play('roar',incoming?.97:.68,(incoming?1:.89)+Math.random()*.07,0,flightBus)
  }
  lastCall=age
 }
 function puppy(g){
  const next=greeting(g)
  if(next&&next!==lastWoof)play('woof',barkLevel*(next===1?.235:.18),next===1?1.03:.91)
  lastWoof=next
  const breath=sniffBreath(g)>.41
  if(breath&&!inhaling&&g.t>=nextSniff){
   play('sniff',.025,g.t%1.11<.29?1.06:.95)
   nextSniff=g.t+3.6
  }
  inhaling=breath
 }
 function costume(g){
  const next=drawPhase(g)
  if(draw<.245&&next>=.245)play('silk',.135,1.17)
  if(draw<.63&&next>=.63)play('chime',.148,2.15)
  if(draw>.63&&next<=.63)play('silk',.104,.86)
  if(draw>.24&&next<=.24)play('clasp',.26)
  draw=next
 }
 const audio={
  puppy,dragon,costume,
  speak(actor,text){
   if(!ctx){pending=[actor,text];return}
   if(muted)return
   speech??=dialogue(ctx,master,JSON.parse(document.getElementById('voices').textContent),character)
   speech.say(actor,text)
  },
  stopSpeech(){
   pending=null
   speech?.stop()
  },
  mouth(actor){return speech?.mouth(actor)??0},
  get speaking(){return !!speech?.playing},
  monster(g,name,point){
   if(!ctx||muted)return
   const dx=point.x-g.pos.x,dz=point.z-g.pos.z,d=Math.hypot(dx,dz)
   if(d>=17)return
   const side=(dx*Math.cos(g.yaw)+dz*Math.sin(g.yaw))/Math.max(1,d)
   const volume=.21*(1-d/17)**1.35
   play(name,volume,.96+.075*Math.random(),0,master,side*.72)
  },
  score(id,level,restored=false){
   if(!ctx)return
   music??=musicPlayer(ctx,master,MusicWorker)
   if(level!==lastLevel)music.level(level)
   lastLevel=level
   music.play(id,restored)
  },
  ready(){
   if(!window.AudioContext)return
   if(!ctx){
    ctx=new AudioContext()
    master=ctx.createGain()
    master.gain.value=.65
    master.connect(ctx.destination)
    flightBus=ctx.createGain()
    filter=ctx.createBiquadFilter?.()
    pan=ctx.createStereoPanner?.()
    if(filter)filter.type='lowpass'
    flightBus.connect(filter??pan??master)
    filter?.connect(pan??master)
    pan?.connect(master)
    for(const [name,data] of Object.entries(samples())){
     const buffer=ctx.createBuffer(1,data.length,rate)
     buffer.copyToChannel(data,0);buffers[name]=buffer
    }
   }
   if(ctx.state==='suspended')ctx.resume()
   if(pending){
    audio.speak(...pending)
    pending=null
   }
  },
  reset(){
   wasFiring=jumping=inhaling=false
   lastCall=-1
   draw=step=fallSpeed=wing=lastWoof=nextSniff=0;birds=2
   for(const voice of voices)voice.stop()
   voices.clear()
  },
  get muted(){return muted},
  toggle(){
   muted=!muted
   if(muted)audio.stopSpeech()
   if(master)master.gain.setTargetAtTime(muted?0:.65,ctx.currentTime,.015)
  },
  event(type,i){
   if(type==='burst'){
    play('wing',.34,.74)
    play('chime',.39,1.26)
    play('chime',.25,1.89,.13)
    return
   }
   if(type==='pulse'){
    play('chime',.21,1.62)
    play('wing',.18,1.38)
    return
   }
   if(type==='nuzzle')return play('woof',.14,.91)
   if(type==='door')return play('door',.33)
   if(type==='info')return
   // The opening theme’s D, F sharp and A. The answer rings an octave higher.
   if(type==='note'||type==='answer'){
    const pitch=2**([0,4,7][i]/12)
    play('glass',type==='note'?.58:.32,pitch)
    if(type==='answer')play('glass',.21,pitch*2,.045)
    return
   }
   if(type==='unlatch'){
    play('clasp',.35,.61)
    play('wing',.28,.53)
    return
   }
   if(type==='gateStop')return play('landing',.29,.43)
   if(type==='toll')return play('bell',.95)
   if(type==='damage')return play('hurt',.78)
   if(type==='bell'){
    for(let delay of [0,.86,1.72])play('bell',.95,1,delay)
    play('bark',barkLevel*.34,1.06,.32)
    return
   }
   if(type==='loot'&&i===8){
    play('bark',barkLevel*.34,1.04,.35)
    play('bark',barkLevel*.26,1.18,.59)
   }
   play('chime',.34,type==='use'?1:1.5,type==='loot'&&i!==8?.12:0)
  },
  tick(g,firing){
   if(!ctx)return
   puppy(g)
   costume(g)
   const foot=Math.floor(g.stride/Math.PI)
   if(g.jump>0){
    if(!jumping&&g.up>0)play('jump',.17,.94+.12*Math.random())
    fallSpeed=Math.max(fallSpeed,-g.up)
   }else if(jumping){
    if(fallSpeed>1&&g.landed>=0&&g.t-g.landed<.12){
     const weight=Math.min(1,fallSpeed/10)
     play('landing',.12+.24*weight,1.09-.15*weight+.06*Math.random())
    }
    fallSpeed=0
   }else if(!g.reaches?.active&&foot!==step)play('step',.074,.88+Math.random()*.2)
   jumping=g.jump>0
   step=foot
   if(g.reaches?.active)return
   if(!g.dragonPaused)dragon(g)
   if(firing&&!wasFiring)play('fire',.45)
   wasFiring=firing
   if(!g.dragonPaused&&g.t>wing){
    play('wing',.127,1,0,flightBus)
    wing=g.t+Math.PI*2/3.62
   }
   if(g.t>birds){
    play('bird',.106);play('bird',.093,1.21,.27)
    birds=g.t+5+Math.random()*6
   }
  }
 }
 return audio
}
