import {createDesigner,views} from './designer.tsx'
import {Game} from '../game.js'
import {original,saveCharacter} from './character.js'

export function createEditor(stage,canvas,character,finish){
 const root=document.getElementById('creator')
 const find=id=>root.querySelector('#'+id)
 const preview=find('turntable'),designer=createDesigner(find('designer'))
 const model=new Game(undefined,[],true)
 model.groundAt=()=>0
 model.done=true
 let draft,step=0,yaw=0,view,time=0
 function pose(mode,box){
  const paired=mode==='pair'
  model.pos.set(paired?-.45:0,0,0)
  model.pet.set(paired?.82:0,0,paired?.13:0)
  model.face=model.petYaw=Math.PI+yaw
  model.t=11+time
  model.lastStep=model.t-(mode==='badge'?0:6.18)
  stage.previewCharacter(model,box,mode)
 }
 // Capture front views once per saved look, independent of the editor orbit.
 function portraits(){
  yaw=time=0
  const style=document.documentElement.style
  const side=Math.min(innerWidth,innerHeight,380)
  const box={x:(innerWidth-side)/2,y:(innerHeight-side)/2,width:side,height:side}
  const img=document.createElement('canvas')
  img.width=img.height=192
  const size=side*canvas.width/innerWidth
  function capture(name,scale=1,offset=0){
   const width=size*scale
   const context=img.getContext('2d')
   context.imageSmoothingQuality='high'
   context.drawImage(canvas,(canvas.width-width)/2,(canvas.height-width)/2+size*offset,width,width,0,0,192,192)
   style.setProperty(name,'url('+img.toDataURL()+')')
  }
  pose('badge',box)
  capture('--traveler-badge')
  // Keep the closer face crop beside the hearts.
  if(character.gender||character.hair||character.style||character.eyes||character.skin||character.cut||character.color){
   capture('--badge',.75,.077)
  }else style.removeProperty('--badge')
  pose('petBadge',box)
  capture('--toto-badge')
 }
 function setView(mode){
  view=mode
  find('framing').textContent=views[step]==='gear'?(view==='gear'?'Full length':'Details'):
   view==='pair'?'Close-up':'Show both'
 }
 function update(){
  stage.customize(draft)
  designer({draft,step,page,change,close,reset(){
   draft={...original,gender:draft.gender}
   yaw=0
   page(0)
  }})
 }
 function page(index){
  step=index
  setView(views[step]==='gear'?'outfit':views[step])
  update()
  find('features').scrollTop=0
 }
 function change(field,id){
  draft={...draft,[field]:id}
  if(field==='style'||step===1)setView('face')
  if(field==='pet'||field==='collar')setView('pet')
  update()
 }
 function close(save){
  if(save)Object.assign(character,draft)
  else stage.customize(character)
  const stored=!save||saveCharacter(character)
  root.close()
  if(save)portraits()
  finish(save,stored)
 }
 find('framing').onclick=()=>{
  if(views[step]==='gear')setView(view==='gear'?'outfit':'gear')
  else setView(view==='pair'?(step===0?'face':views[step]):'pair')
 }
 find('rotateLeft').onclick=()=>{yaw-=Math.PI/4}
 find('rotateRight').onclick=()=>{yaw+=Math.PI/4}
 find('frontLook').onclick=()=>{yaw=0}
 root.oncancel=e=>{e.preventDefault();close(false)}
 preview.onpointerdown=e=>{
  preview.setPointerCapture(e.pointerId)
  const start=e.clientX,angle=yaw
  preview.onpointermove=event=>{yaw=angle+(event.clientX-start)*.013}
 }
 preview.onlostpointercapture=()=>{preview.onpointermove=null}
 portraits()
 return {
  get open(){return root.open},
  show(){
   time=yaw=0
   draft={...character}
   page(0)
   root.showModal()
   find('creatorHeading').focus({preventScroll:true})
  },
  draw(dt){
   time+=dt
   pose(view,preview.getBoundingClientRect())
  }
 }
}
