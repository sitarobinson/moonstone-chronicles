import {petals} from '../gameplay/duels.js'
import {IcosahedronGeometry,CircleGeometry,MeshBasicMaterial,RingGeometry} from 'three'
import {mesh,box} from '../../world.js'
import {bake,lamp,moon} from './materials.js'
import {origin,shrine,flashTime,guardianScale,guardianHeight} from '../gameplay/reaches.js'
import {templeBeast,orchidWisp} from '../characters/monsters/templeBeasts.js'
import {bramblecap} from '../characters/monsters/bramblecap.js'
import {splasher} from '../characters/monsters/splashers.js'
import {mistwing} from '../characters/monsters/mistwing.js'

const {PI,sin}=Math

// Both the game and the studio use these rigs and their attack effects.
export function createMonsters(root){
 const splashers=[],embers=[],flyers=[],rollers=[]
 // Build a temple sculpt only on its first encounter or studio preview.
 const templeCast=new Map(),wisps=[]
 function encounter(area,boss,j,side){
  const id=(boss?'guardian':side===undefined?'rival':'wing'+side)+area+'-'+j
  if(!templeCast.has(id))templeCast.set(id,templeBeast(root,area,boss,j,side))
  return templeCast.get(id)
 }
 const warning=new MeshBasicMaterial({color:0xff281b,opacity:.32,transparent:true,depthWrite:false})
 const shield=mesh(root,new IcosahedronGeometry(1,1),
  new MeshBasicMaterial({color:0xffda76,transparent:true,opacity:.28,depthWrite:false}))
 shield.castShadow=shield.receiveShadow=false
 const edge=lamp(0xff3828)
 const disks=petals.map(()=>[mesh(root,new RingGeometry(.9,1,64),edge),mesh(root,new CircleGeometry(1,64),warning)])
 const wave=mesh(root,new RingGeometry(2.6/7,1,80),warning)
 const safe=mesh(root,new RingGeometry(2.5,2.6,80),moon)
 const cross=Array.from({length:4},(_,j)=>{
  const bar=box(root,warning,0,.066,0,1,.02,1)
  bar.rotation.y=j*PI/4
  return bar
 })
 for(const m of [...disks.flat(),wave,safe,...cross]){
  m.castShadow=m.receiveShadow=false
  if(!cross.includes(m))m.rotation.x=-PI/2
 }
 return g=>{
  const r=g.reaches,t=g.t,i=r.area,offset=r.temple?shrine:origin
  for(const m of rollers)m.visible=false
  for(const m of flyers)m.visible=false
  for(const m of splashers)m.visible=false
  for(const m of embers)m.visible=false
  for(const m of wisps)m.visible=false
  for(const m of templeCast.values())m.visible=false
  shield.visible=false
  r.creatures.forEach((f,j)=>{
   if(f.route){
    const models=f.roller?rollers:f.flying?flyers:f.fire?embers:splashers
    const m=models[f.index]??=f.roller?bramblecap(root,bake,moon):f.flying?mistwing(root,bake):splasher(root,bake,f.fire)
    m.visible=f.hp>0
    if(m.visible){
     m.position.set(f.pos.x-offset,f.pos.y,f.pos.z)
     if(f.greeting!=null){
      const age=t-f.greeting
      if(age<1)m.position.y+=.17*Math.abs(sin(2*PI*age))*(1-.55*age)
     }
     m.userData.pose(f,g)
    }
    return
   }
   const elite=r.chamber===1&&i!==0
   const m=r.temple?encounter(i,f.boss,j,f.side):(wisps[j]??=orchidWisp(root,j))
   m.visible=f.hp>0
   const lift=f.boss?guardianHeight:elite?1.87:1.26
   m.position.set(f.pos.x-offset,lift+(r.temple?.17:.21)*sin(t*3+j),f.pos.z)
   m.rotation.y=Math.atan2(g.pos.x-f.pos.x,g.pos.z-f.pos.z)
   m.rotation.z=.085*sin(t*4+j)
   if(f.boss&&f.hp&&r.guardianWard){
    shield.visible=true
    shield.position.copy(m.position)
    shield.scale.setScalar(3.94+.055*sin(t*4))
    shield.rotation.y=t*.55
   }
   m.userData.pose?.(t,r.strike?1-(r.strike.at-t)/(r.strike.duration??flashTime):0,t-f.hit,f.mood)
   m.scale.setScalar((f.boss?guardianScale:elite?1.23:.79)*(1-.27*Math.max(0,1-(t-f.hit)*4)))
  })
  const s=r.strike
  const progress=s?1-(s.at-t)/(s.duration??flashTime):0
  warning.opacity=.25+.39*progress
  wave.visible=safe.visible=s?.kind==='ring'
  if(wave.visible){
   wave.position.set(s.center.x-offset,.055,s.center.z)
   wave.scale.setScalar(s.radius)
   safe.position.copy(wave.position)
  }
  disks.forEach(([rim,fill],j)=>{
   rim.visible=s?.kind==='bloom'||j===0&&(wave.visible||s?.kind==='circle')
   fill.visible=rim.visible&&!wave.visible
   if(!rim.visible)return
   const [u,v]=petals[j]
   rim.position.set(s.center.x-offset+u,.16,s.center.z+v)
   rim.scale.setScalar(s.radius)
   fill.position.copy(rim.position)
   fill.scale.setScalar(s.radius*progress)
  })
  cross.forEach((bar,j)=>{
   bar.visible=s?.kind==='star'||s?.kind===(j%2?'diagonal':'cross')
   if(!bar.visible)return
   bar.position.set(s.center.x-offset,.16,s.center.z)
   bar.scale.set(54,.02,2*(s.width??1.25))
  })
 }
}
