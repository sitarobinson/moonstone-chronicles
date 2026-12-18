import {Game} from '../game.js'
import {companions,costumes,genders,gloves,hairstyles,original,palettes,saveCharacter} from './character.js'

const steps=['Traveler','Colors','Outfit','Gear','Toto']
const headings=['Choose your traveler','Choose your colors','Dress for the journey','Choose your gear','Meet your companion']
const views=['pair','face','outfit','gear','pet']
const symbols={
 Heroine:'M4 19Q1 8 7 4Q10 2 14 3Q22 5 20 19L16 21M8 21L4 19M6 10Q10 10 12 6Q14 10 18 10V13A6 6 0 0 1 6 13Z M10 12v1m4-1v1',
 Hero:'M5 13L3 12L5 7L3 6L9 5L12 2L13 4Q21 3 20 13L18 12M6 11L12 7L11 10L15 8L18 11V14A6 6 0 0 1 6 14Z M10 12v1m4-1v1',
 Dog:'M6 8Q12 2 18 8Q23 9 22 16Q20 18 18 14V9M6 8Q1 9 2 16Q4 18 6 14V9M6 14Q6 20 12 20T18 14M9 12V13M15 12V13M11 15h2l-1 1Z',
 Cat:'M4 11L5 4L10 8Q12 7 14 8L19 4L20 11Q23 20 12 20T4 11ZM9 12v1m6-1v1M11 16l1-1 1 1M2 14h3m14 0h3M2 18l3-1m14 0 3 1',
 Sunvale:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 0-10 0a5 5 0 1 0 10 0',
 Wildflower:'M12 7C5-3 0 8 7 12C-3 19 8 24 12 17C19 27 24 16 17 12C27 5 16 0 12 7ZM14 12a2 2 0 1 0-4 0a2 2 0 1 0 4 0',
 Pathfinder:'M12 2L20 18L12 14L4 18ZM12 14V6M7 21L12 18L17 21',
 Moonlit:'M14 3A9 9 0 1 0 21 15A8 8 0 0 1 14 3ZM18 4v6m-3-3h6',
 Voyager:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M16 8l-2.5 5.5L8 16l2.5-5.5Z',
 Skysailor:'M14 5a2 2 0 1 0-4 0a2 2 0 1 0 4 0M12 7v14M7 10h10M3 14q1 5 9 7q8-2 9-7M3 17v-3l3 1m12 0 3-1v3',
 Forester:'M12 2L6 10h3l-5 7h16l-5-7h3ZM12 17v5',
 Stargazer:'M11 3Q10 10 3 12Q10 14 11 21Q12 14 19 12Q12 10 11 3ZM19 3v5m-2.5-2.5h5',
 Captain:'M5 16L3 6L8 10L12 4L16 10L21 6L19 16ZM5 19H19',
 'Royal guard':'M12 3L20 6Q20 17 12 21Q4 17 4 6ZM12 7L15 11L12 15L9 11Z'
}
function option(label,id,field,value){
 const symbol=symbols[label]
 const icon=symbol?'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+symbol+'"/></svg>':''
 const paint=value?' aria-label="'+label+'" title="'+label+'" style="--paint:#'+value.toString(16).padStart(6,'0')+'"':''
 return '<button data-field="'+field+'" data-id="'+id+'"'+paint+'>'+icon+(value?'':label)+'</button>'
}
function choices(label,field,list){
 const swatches=palettes[field]
 const buttons=(list??swatches).map((item,i)=>swatches?option(item[0],i,field,item[1]):option(item,i,field)).join('')
 return '<fieldset><legend>'+label+(swatches?' <span id="'+field+'Value"></span>':'')+'</legend><div class="'+(swatches?'dyes':field)+'">'+buttons+'</div></fieldset>'
}

export function createEditor(stage,canvas,character,finish){
 const root=document.getElementById('creator')
 const find=id=>root.querySelector('#'+id)
 const fields=find('features'),stepsBar=find('steps'),preview=find('turntable')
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
  for(const button of fields.querySelectorAll('button')){
   const {field,id}=button.dataset
   button.setAttribute('aria-pressed',Number(id)===draft[field])
   if(palettes[field]&&Number(id)===draft[field]){
    find(field+'Value').textContent=field==='gear'&&!draft.gear?'':palettes[field][draft[field]][0]
   }
  }
  stage.customize(draft)
 }
 function page(index){
  step=index
  setView(views[step]==='gear'?'outfit':views[step])
  for(const [i,tab] of [...stepsBar.children].entries())tab.setAttribute('aria-current',i===step?'step':'false')
  find('creatorHeading').textContent=headings[step]
  find('saveLook').hidden=step===steps.length-1
  find('nextStep').textContent=step===steps.length-1?'Save character':'Next  ›'
  find('prevStep').textContent=step?'‹  Back':'Cancel'
  if(step===0)fields.innerHTML=choices('Gender','gender',genders)+choices('Hairstyle','style',hairstyles[draft.gender])
  if(step===1)fields.innerHTML=choices('Hair','hair')+choices('Eyes','eyes')+choices('Skin','skin')
  if(step===2)fields.innerHTML=choices('Outfit','cut',costumes[draft.gender])+choices('Main color','color')
  if(step===3)fields.innerHTML=choices('Glove style','glove',gloves)+choices('Sword, boots & cuffs','gear')
  if(step===4)fields.innerHTML=choices('Companion','pet',companions)+choices('Collar color','collar')
  fields.scrollTop=0
  update()
 }
 fields.onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  const {field,id}=button.dataset
  draft={...draft,[field]:Number(id)}
  if(field==='gender'){
   fields.querySelector('.style').parentElement.outerHTML=choices('Hairstyle','style',hairstyles[draft.gender])
  }
  if(field==='style'||step===1)setView('face')
  if(field==='pet'||field==='collar')setView('pet')
  update()
 }
 stepsBar.innerHTML=steps.map(name=>'<button>'+name+'</button>').join('')
 for(const [i,tab] of [...stepsBar.children].entries())tab.onclick=()=>page(i)
 function close(save){
  if(save)Object.assign(character,draft)
  else stage.customize(character)
  const stored=!save||saveCharacter(character)
  root.close()
  if(save)portraits()
  finish(save,stored)
 }
 find('prevStep').onclick=()=>step?page(step-1):close(false)
 find('nextStep').onclick=()=>step===steps.length-1?close(true):page(step+1)
 find('saveLook').onclick=()=>close(true)
 find('cancelLook').onclick=()=>close(false)
 find('defaults').onclick=()=>{draft={...original,gender:draft.gender};yaw=0;page(0)}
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
