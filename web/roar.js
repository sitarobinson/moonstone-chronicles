// One dry call. The game handles distance, reflections and playback variation.
const {sin,cos,PI,tanh}=Math
function rise(t,start,end){
 const u=Math.min(1,Math.max(0,(t-start)/(end-start)))
 return u*u*(3-2*u)
}

// Two sets of folds can slip out of sync under pressure. Vary the duration
// and strength of each closure independently. A slow opening and a very fast
// closing produce the low thud and the higher harmonics of the same pulse.
function folds(noise){
 let phase=0,speed=1,amp=1,odd=1
 return step=>{
  phase+=step*speed
  if(phase>=1){
   phase-=1
   odd=-odd
   speed=1+.16*noise()+.044*odd
   amp=1+.28*noise()+.16*odd
  }
  const x=phase-.64
  if(x>0)return x<.107?-amp*sin(PI*x/.107):0
  return amp*(.107/.64)*sin(PI*phase/.64)
 }
}

// Constant peak bandpass. Retune in short blocks as the jaw opens, keeping
// the filter history intact so adjacent blocks join without transients.
function resonance(rate,q){
 let b=0,a1=0,a2=0,x1=0,x2=0,y1=0,y2=0
 function filter(x){
  const y=b*(x-x2)+a1*y1+a2*y2
  x2=x1;x1=x;y2=y1;y1=y
  return y
 }
 filter.tune=hz=>{
  const w=2*PI*hz/rate,alpha=sin(w)/(2*q)
  b=alpha/(1+alpha)
  a1=2*cos(w)/(1+alpha)
  a2=(alpha-1)/(1+alpha)
 }
 return filter
}

export function dragonRoar(rate=24000){
 const data=new Float32Array(Math.round(2.87*rate))
 let seed=39527
 function noise(){
  seed=(Math.imul(1664525,seed)+1013904223)|0
  return seed/2147483648
 }
 const low=folds(noise),high=folds(noise)
 const chest=resonance(rate,1.15),throat=resonance(rate,2.3)
 const mouth=resonance(rate,3.2),snarl=resonance(rate,3.7)
 const cry=resonance(rate,5.1),air=resonance(rate,2.2)
 // Reject subsonic pressure from the asymmetric pulses and soften the hiss.
 const floor=1-Math.exp(-2*PI*29/rate),ceiling=1-Math.exp(-2*PI*4200/rate)
 let pitch,jaw,pressure,rough,flutter=0,wind=0,rumble=0,tone=0,peak=0
 for(let i=0;i<data.length;i++){
  const t=i/rate
  if(i%32===0){
   // A short intake, the first bellow, then a second push of breath that
   // breaks into low, uneven rattles as the throat relaxes.
   const burst=rise(t,.11,.29)*(1-rise(t,.66,1.19))
   const push=rise(t,1.04,1.37)*(1-rise(t,1.48,2.23))
   const strain=burst+.81*push
   pressure=.43*rise(t,0,.105)+.33*rise(t,.14,.27)+.24*strain-.48*rise(t,1.49,2.59)
   jaw=.08+.55*rise(t,.11,.38)+.36*strain-.56*rise(t,1.66,2.59)
   pitch=(34+13*rise(t,.04,.45)+28*strain-18*rise(t,1.38,2.7)+2.2*sin(37*t)+1.3*sin(73*t))/rate
   rough=.83+.11*sin(53*t+1.2*sin(21*t))+.06*sin(111*t)
   chest.tune(68+24*strain)
   throat.tune(118+68*jaw+9*sin(21*t))
   mouth.tune(222+187*jaw+16*sin(28*t))
   snarl.tune(542+185*jaw+37*sin(18*t))
   cry.tune(1030+390*jaw+65*sin(33*t))
   air.tune(2090+630*jaw)
  }
  const a=low(pitch),b=high(pitch*(1.47+.31*jaw))
  flutter+=.013*(noise()-flutter)
  wind+=.21*(noise()-wind)
  const turbulence=(.49+Math.abs(a)+.55*Math.abs(b))*(1+.84*flutter)
  const hiss=noise()*turbulence
  const source=a+.7*b+.53*turbulence*wind+.22*hiss
  const bass=.87*chest(source)+throat(source)
  const growl=mouth(source)+.89*snarl(source+.096*hiss)+.61*cry(source+.32*hiss)
  const breath=air(hiss)*(.13+.076*jaw)
  const voice=tanh(1.82*bass)+(.58+.59*jaw)*tanh(2.17*growl)+breath
  tone+=ceiling*(pressure*rough*tanh(1.22*voice)-tone)
  rumble+=floor*(tone-rumble)
  const fade=rise(t,0,.014)*(1-rise(t,2.14,(data.length-1)/rate))
  data[i]=fade*(tone-rumble)
  peak=Math.max(peak,Math.abs(data[i]))
 }
 const gain=.85/peak
 for(let i=0;i<data.length;i++)data[i]*=gain
 return data
}
