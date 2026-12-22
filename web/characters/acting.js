// The stage and the character viewer sample the same performance in game time.
// Eyes find a target first, then the head follows and the shoulders settle.
import {warningLead,breathLength} from '../gameplay/patrol.js'
const {sin,cos,max,min}=Math
const clamp=x=>max(0,min(1,x))
function ease(x){
 const u=clamp(x)
 return u*u*(3-2*u)
}
function beat(t,start,inTime,end,outTime){
 return ease((t-start)/inTime)*(1-ease((t-end)/outTime))
}
function blink(t){
 // The downstroke is much quicker than the release.
 return beat(t,0,.072,.095,.133)
}

// Both the muzzle and the soft greeting use the same two accents. Starting
// to walk cancels the exchange with the heroine.
export function greeting(g){
 if(g.watchSpot||g.petResting||g.roaming||g.moving||g.warning||g.t<g.treat||g.t-g.hit<1||g.jump>0)return 0
 const t=(g.t-g.lastStep)%27.6
 if(t>=2.37&&t<2.64)return 1
 if(t>=2.72&&t<3.01)return 2
 return 0
}
export function sniffBreath(g){
 const cycle=g.t%1.11
 return (g.tracking??0)*(beat(cycle,.02,.097,.14,.143)+beat(cycle,.33,.117,.47,.18))
}
export function puppyPose(g,look){
 if(g.petResting)return {t:g.t,resting:true,sit:0,look:0,running:false,excited:false,woof:0,pace:0,
  stride:0,tracking:0,sniff:0,inhale:0,lift:0,sweep:0,blink:1,pant:0}
 const {t}=g,running=g.petRunning,excited=t<g.treat||t<g.ring+2
 const age=(t-g.lastStep)%27.6
 const yap=greeting(g)
 const reply=yap?beat(age-(yap===1?2.37:2.72),0,.055,.111,.156):0
 const treat=1.4-(g.treat-t)
 const cheer=excited?max(beat(treat,.32,.05,.42,.11),beat(treat,.56,.05,.67,.12)):0
 const phase=t%10.8
 const tracking=g.tracking??0,sniff=g.sniff??0
 const pace=running?clamp((g.petPace||6)/3.5):0
 // Stand through short stops. Sit for the opening greeting and settle
 // occasionally during a long wait, then get back up on all fours.
 const wait=t-g.lastStep
 const greet=g.lastStep===0?beat(wait,1.08,.45,3.02,.4):0
 const sit=running||excited||g.roaming||g.moving||g.warning?0:
  max(greet,beat(wait%13.8,4.78,.57,8.36,.52))*(1-tracking)
 const stride=g.petStride||18*t
 // Two quick inhalations, a longer breath out, then nose across the trail.
 const inhale=sniffBreath(g)
 const lift=sniff*clamp((g.sniffHeight-.14)/.34)*(.63-.29*cos(6*t))
 const sweep=tracking*(.25*sin(t*5.65)+.074*sin(t*9.9))*(1-.44*sniff)
 return {t,look,running,excited,sit,woof:max(reply,cheer),pace,stride,tracking,sniff,inhale,lift,sweep,
  blink:max(blink(phase-.92),blink(phase-3.47),blink(phase-6.59),blink(phase-9.73)),
  pant:.5+.5*sin(12.6*t+.91*sin(2.76*t))}
}

// Share the timeline between the two-arm rig, the face and the sound cues.
// Retain the start of the warning even when a pulse interrupts the dragon.
export function drawPhase(g){
 const t=g.t
 function action(age,duration,hold){
  return Math.min(clamp(age/duration),clamp(1-(age-hold)/1.02))
 }
 const warning=action(t-(g.alertedAt??-10),.82,warningLead+breathLength)
 if(g.swing>=0&&g.swing>=g.pulse){
  return max(warning,Math.min(clamp((t-g.drawStart)/.235),clamp(1-(t-g.swordReady)/.39)))
 }
 return max(warning,g.shield>0?action(3-g.shield+t,.89,3):0,action(t-(g.pulse??-10),.56,1.53))
}
export function acting(g){
 const {t,stride}=g
 const idle=(t-g.lastStep)%13.8
 const hurt=beat(t-g.hit,0,.065,.33,.54)
 const air=clamp(g.jump*3.7)
 const landing=beat(t-g.landed,0,.071,.091,.26)
 const walk=clamp(g.pace/4.9)*(1-air)
 const run=clamp((g.pace-4.9)/3.1)*(1-air)
 const strideWave=sin(stride),foot=walk*strideWave
 const breath=sin(t*2.39+.34*sin(t*1.33))
 const hitTime=t-g.hit
 const win=t-g.ring
 const reveal=g.treat-t
 const joy=max(beat(win,0,.25,1.83,.94),beat(1.4-reveal,0,.23,.94,.46))*(1-hurt)
 const protect=beat(3-(g.shield-t),0,.19,2.58,.42)
 // The hips load first, then the shoulders lead the blade through the cut.
 const swinging=g.swing>=0&&g.swing>=g.pulse
 const age=t-g.swing
 const spin=g.spin?.weight??0
 const windup=swinging&&!g.spin?beat(age,0,.17,.17,.12):0
 const support=swinging?ease((t-g.drawStart-.14)/.1)*(1-ease((t-g.swordReady)/.11)):0
 const slash=swinging&&!g.spin?beat(age,.205,.132,.36,.23):0
 const drive=swinging?beat(age,.155,.153,.345,.24):0
 const cast=swinging?slash:beat(t-g.pulse,.46,.15,.68,.46)
 const alertTime=t-g.attackAt+warningLead
 const alarm=g.done||g.room>=0?0:beat(alertTime,0,.09,.43,.47)*(1-protect)
 const brace=g.done||g.room>=0?0:beat(alertTime,.41,.32,1.81,.53)
 const resolve=max(protect,cast,brace,.54*run,.26*walk)*(1-hurt)*(1-joy)
 const draw=drawPhase(g)
 const belt=sin(Math.PI*draw)*(1-alarm)
 const calm=(1-max(alarm,hurt,joy,resolve,air,walk))
 const together=calm*(1-g.tracking)
 const checkIn=beat(idle,1.72,.48,3.26,.75)*together
 const puppyEyes=beat(idle,1.55,.105,3.17,.18)*together
 const glance=beat(idle,8.42,.5,9.82,.72)*calm
 const glanceEyes=beat(idle,8.27,.11,9.68,.18)*calm
 const sx=g.pet.x-g.pos.x,sz=g.pet.z-g.pos.z
 const side=sx*cos(g.face)-sz*sin(g.face)>0?-1:1
 const smirk=beat(idle,2.37,.33,3.31,.74)*calm
 const watch=beat(idle,5.18,.21,5.92,.52)*calm
 const curious=glance+.63*checkIn+.64*watch
 const saccade=beat(idle,.48,.095,.97,.16)-.65*beat(idle,6.6,.12,7.4,.23)
 const breathShift=.57*sin(t*1.28+.2)+.43*sin(t*.86-.8)
 const blinkTime=t%15.8
 const blinkBoth=max(blink(blinkTime-1.31),blink(blinkTime-4.13),blink(blinkTime-6.39),
  blink(blinkTime-6.68),blink(blinkTime-10.28),blink(blinkTime-14.32))
 const laugh=beat(1.4-reveal,.57,.12,.84,.16)*joy
 const shut=max(blinkBoth*(1-max(alarm,joy,smirk,hurt)),beat(hitTime,0,.045,.32,.28),laugh,.66*landing)
 const lift=joy*.87+.33*alarm+.2*protect
 const grin=joy*(.94+.06*cos(t*14))
 const face={
  shut,smirk,curious,resolve,alarm,hurt,joy,
  lookX:clampSigned(calm*.17*saccade+side*.78*puppyEyes-.72*glanceEyes+.46*alarm+.24*brace+.48*belt),
  lookY:clampSigned(-.79*puppyEyes+.51*glanceEyes+.23*watch+.88*alarm+.5*brace+.25*air+.14*joy-.59*belt),
  ...mouth(grin,smirk,alarm,hurt,resolve,air,walk,run,curious,breath,landing)
 }
 if(g.sleeping){
  // Part the lips gently, then let them settle between breaths.
  const inhale=beat(t%4.2,0,1.55,1.65,2.05)
  Object.assign(face,{shut:1,smirk:0,joy:0,alarm:0,curious:0,resolve:0,hurt:0,
   smile:.28-.2*inhale,width:.049-.01*inhale,part:.34*inhale})
 }
 const torque=.39*drive-.19*windup
 const sway=.026*breathShift*calm+.038*foot+.04*side*checkIn-.061*drive+.036*windup
 const twist=.042*breathShift+.083*foot+.126*side*checkIn-.108*glance+.131*joy-.145*protect-.107*belt+torque+.13*spin
 const pitch=.018*breath-.042*walk-.061*run+.075*alarm-.071*resolve+.03*air-.108*landing+.125*hurt-.086*drive+.061*windup
 const bob=.009*breath+walk*(.022-.026*cos(2*stride))+.028*run-.086*landing-.056*hurt+.044*joy-.065*drive-.072*spin
 // Pitch is positive looking up. Hair follows the previous phase of the stride.
 return {face,foot,run,walk,air,landing,breath,checkIn,sway,twist,pitch,bob,joy,alarm,hurt,protect,draw,cast,slash,windup,support,spin,
  nod:.014*sin(t*2.31+.5)+.021*foot+.05*run-.225*checkIn-.1*belt+.121*glance+.063*watch+
     .226*alarm+.105*brace-.062*resolve+.075*air-.12*landing-.14*hurt+.10*joy+.043*joy*sin(11*t),
  turn:.048*breathShift+.405*side*checkIn-.125*belt-.28*glance+.26*alarm+.19*brace-.076*joy-.68*torque,
  tilt:.029*sin(1.66*t+.8)+.051*foot+.104*side*checkIn-.12*glance+.069*watch+.105*smirk+.108*joy-.103*hurt,
  reach:lift-.185*walk-.264*run-.12*checkIn-.27*hurt,
  swish:.32*spin+.12*walk*sin(stride-1.05)+.033*sin(t*2.8)+.097*air-.113*landing
 }
}
function clampSigned(x){return min(1,max(-1,x))}
function mouth(grin,smirk,alarm,hurt,resolve,air,walk,run,curious,breath,landing){
 const smile=.23+.56*grin+.14*smirk-.29*resolve-.34*alarm-1.34*hurt+.09*curious+.13*air-.25*landing
 const part=max(.87*grin,.57*alarm,.43*hurt,.29*air,.17*run*(.73+.27*breath),.23*curious*(1-smirk),.09*landing)
 return {smile,part,width:.049+.028*grin+.009*smirk-.021*alarm+.029*hurt-.005*resolve+.002*walk}
}
