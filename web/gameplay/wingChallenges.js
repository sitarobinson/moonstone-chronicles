// Coordinates are local to the chamber. Radius is the solid part of a prop.
// A marker, a selection or a moving creature never changes the rival's HP.
const row=(n,spacing,z,radius)=>Array.from({length:n},(_,j)=>[(j-(n-1)/2)*spacing,z,radius])
export const challenges=[
 [
  {name:'Sun Catcher',kind:'sun',sites:[[-2.3,2.2,.42]],start:[0]},
  {name:'Buried Key',kind:'key',sites:[[-4.3,2.1,1.22]],start:[0]}
 ],[
  {name:'Moth Haven',kind:'moth',sites:[[-4,2.5,.56],[4,-1.4,.72]],start:[]},
  {name:'Waxing Moon',kind:'moons',sites:row(4,3.4,1.35,.85),start:[2,0,3,1]}
 ],[
  {name:'Briar Knot',kind:'roots',sites:row(3,4.2,3,.56),start:[0,0,0]},
  {name:'Lily Leap',kind:'frogs',sites:row(7,2.3,.6,.53),start:[0,1,1,1,1,0,1]}
 ],[
  {name:'Snow Spire',kind:'spire',sites:row(3,4.5,.3,1.08),start:[0,0,0,0]},
  {name:'Aurora Prism',kind:'prism',sites:row(3,4.2,1.4,.65),start:[0,1,0]}
 ]
]
// Neighbouring moons swap. Any other pick moves the selection instead.
const adjacent=(i,j)=>Math.abs(i-j)===1
export const newChallenges=area=>challenges[area].map(data=>({
 ...data,values:data.start.slice(),selected:null,solved:false
}))
export function validValues(p,a){
 if(!Array.isArray(a)||a.length!==p.start.length||!a.every(Number.isInteger))return false
 if(p.kind==='moons')return a.slice().sort().join()==='0,1,2,3'
 if(p.kind==='frogs'){
  const frogs=a.filter(Boolean).length
  return a.every(n=>n===0||n===1)&&frogs>=1&&frogs<=p.start.filter(Boolean).length
 }
 if(p.kind==='sun')return a[0]>=0&&a[0]<=catches
 return a.every(n=>n>=0&&n<=(p.kind==='spire'||p.kind==='key'?2:1))
}

const phases=['Crescent','Half','Gibbous','Full']
const lamps=['Red triangle','Green square','Blue diamond']
const mixtures=['dark','red','green','yellow','blue','magenta','cyan','white']
export const lightMix=p=>p.values[0]+2*p.values[1]+4*p.values[2]
export const sunX=t=>3.6*Math.sin(.68*t)
// Catch the sun three times. The glowing target narrows after each catch.
export const catches=3
export const sunWindow=p=>[1.22,.86,.55][p?.values?.[0]??0]
export const aligned=(t,width=1.22)=>Math.abs(sunX(t))<width
export const livingRoot=2
export function challengeHint(p){
 switch(p.kind){
  case 'sun':return 'Pull the lever while the sun is inside the glowing ring. Catch it '+catches+' times · '+p.values[0]+' so far.'
  case 'key':return ['Use a Star Bomb beside the cracked rock.','Pick up the brass key.','Use the brass key on the north door.'][p.values[0]]
  case 'moth':return p.moth?'Lead it to the flower. If it stops, get closer.':'Call the lost moth at the lantern. Lead it to the pink flower.'
  case 'moons':return 'Only neighbouring moons can trade places. Make them wax from crescent to full.'
  case 'roots':return 'Only one vine feeds the flower. A wrong cut makes the briar grow back.'
  case 'frogs':return 'Choose a frog to jump over a neighbor onto an empty lily. Leave one frog.'
  case 'spire':return 'Move the tower to the star. Only smaller rings go on bigger ones.'
  case 'prism':return 'Make the crystal glow magenta. Now '+mixtures[lightMix(p)]+'.'
 }
}

function nearest(p,x,z){
 let at=-1,range=2.45
 p.sites.forEach(([a,b,r],j)=>{
  const d=Math.hypot(a-x,b-z)
  if(d<range&&d<=r+1.45){at=j;range=d}
 })
 return at
}
export function challengeBlocked(p,x,z,pad){
 if(p.kind==='sun'&&Math.abs(x)<4.37+pad&&Math.abs(z+1.41)<.43+pad)return true
 if(p.kind==='roots'&&Math.hypot(x,z+2)<.68+pad)return true
 if(p.kind==='prism'&&Math.hypot(x,z+1.85)<.8+pad)return true
 for(let j=0;j<p.sites.length;j++){
  if(p.kind==='key'&&(p.values[0]||p.solved))continue
  if(p.kind==='roots'&&(p.solved||p.values[j]))continue
  if(p.kind==='frogs'&&!p.values[j])continue
  const [a,b,r]=p.sites[j]
  if(Math.hypot(x-a,z-b)<r+pad)return true
 }
 return false
}
export function challengePrompt(p,x,z,t){
 if(p.solved)return ''
 const i=nearest(p,x,z)
 if(i<0)return ''
 const a=p.values,s=p.selected
 switch(p.kind){
  case 'sun':return aligned(t,sunWindow(p))?'Catch sun now':'Pull lever'
  case 'key':return a[0]===1?'Take brass key':''
  case 'moth':return i===0&&!p.moth?'Call moth':''
  case 'moons':return s===i?'Cancel':(s!=null&&adjacent(i,s)?'Swap with ':'Select ')+phases[a[i]]
  case 'roots':return a[i]?'':'Cut root'
  case 'frogs':return a[i]?'Leap frog':''
  case 'spire':return s===i?'Cancel':s!=null?'Place ring':a.includes(i)?'Lift top ring':''
  case 'prism':return (a[i]?'Turn off · ':'Turn on · ')+lamps[i]
 }
}
function finish(g,p){
 p.solved=true
 p.selected=null
 g.event('loot',p.name+' complete · '+(g.reaches.chamber===6?'North door open':'West seal earned'),1)
}
export function unlockDoor(g,p){
 if(p.values[0]===1)return g.event('info','Pick up the brass key first',1)
 if(p.values[0]!==2)return g.event('info','The key is under the cracked rock',1)
 finish(g,p)
}
export function blastRock(g,p,x,z,reach){
 if(p?.kind!=='key'||p.solved||p.values[0]!==0)return false
 const [a,b]=p.sites[0]
 if(Math.hypot(x-a,z-b)>reach)return false
 p.values[0]=1
 g.event('loot','A brass key fell out of the rock',1)
 return true
}
export function useChallenge(g,p,x,z){
 if(!challengePrompt(p,x,z,g.t))return
 const i=nearest(p,x,z),a=p.values,s=p.selected
 const hint=msg=>g.event('info',msg,1)
 switch(p.kind){
  case 'sun':
   if(!aligned(g.t,sunWindow(p))){
    const missed=a[0]>0
    a[0]=0
    return hint(missed?'The sun slipped past. Start again from the first catch':'Wait until the sun is inside the glowing ring')
   }
   if(++a[0]<catches){
    g.event('tone','',a[0])
    return hint('Caught! The ring narrows · '+a[0]+' of '+catches)
   }
   return finish(g,p)
  case 'key':
   a[0]=2
   return g.event('loot','Brass key · Unlock the north door',1)
  case 'moth':
   p.moth={x:p.sites[0][0],z:p.sites[0][1]}
   break
  case 'moons':
   if(s!==i&&(s==null||!adjacent(i,s))){p.selected=i;break}
   p.selected=null
   if(s===i)break
   ;[a[i],a[s]]=[a[s],a[i]]
   if(a.every((n,j)=>n===j))return finish(g,p)
   break
  case 'roots':
   if(i===livingRoot)return finish(g,p)
   // Guessing costs something: the briar regrows and the sentry recovers.
   a.fill(0)
   const f=g.reaches.sentry
   if(f?.hp>0&&f.hp<f.max){
    f.hp=f.max
    return hint('The briar grows back, and '+f.name+' recovers')
   }
   return hint('That vine ends before the flower. The briar grows back')
  case 'frogs':{
   const over=[-1,1].find(d=>a[i+d]&&a[i+2*d]===0)
   if(!over)return hint('A frog needs a neighbor and an empty lily beyond it')
   const to=i+2*over
   a[i]=a[i+over]=0
   a[to]=1
   p.leap={from:i,to,at:g.t}
   if(a.filter(Boolean).length===1)return finish(g,p)
   break
  }
  case 'spire':{
   if(s==null){p.selected=i;break}
   if(s!==i){
    // Ring indices run from the smallest at the top to the largest.
    const top=a.indexOf(s),base=a.indexOf(i)
    if(base>=0&&top>base)return hint('That ring would crush the smaller one')
    a[top]=i
   }
   p.selected=null
   if(a.every(n=>n===2))return finish(g,p)
   break
  }
  case 'prism':
   a[i]=1-a[i]
   if(lightMix(p)===5)return finish(g,p)
   break
 }
 g.event('tone','',i%3)
}

export function tickChallenge(g,p,x,z,dt){
 if(p.solved||!p.moth)return
 const m=p.moth,[a,b]=p.sites[1]
 const dx=x-m.x,dz=z-m.z,d=Math.hypot(dx,dz)
 if(d>5.3||d<.01)return
 const u=Math.min(1,3.85*dt/d)
 m.x+=dx*u
 m.z+=dz*u
 if(Math.hypot(a-m.x,b-m.z)<1.95)finish(g,p)
}
