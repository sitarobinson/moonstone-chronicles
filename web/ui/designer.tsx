import {useRef} from 'react'
import {coatFields,companions,costumes,genders,gloves,hairstyles,palettes,patterns} from '../characters/character.js'
import {Choice,screen} from './shared.tsx'

const steps=['Traveler','Colors','Outfit','Gear','Toto']
const headings=['Choose your traveler','Choose your colors','Dress for the journey','Choose your gear','Meet your companion']
export const views=['pair','face','outfit','gear','pet']
const symbols:Record<string,string>={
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
type Tint=keyof typeof palettes
type Field=Tint|'style'|'gender'|'glove'|'cut'|'pet'|'dogPattern'|'catPattern'
type Props={
 step:number, draft:Record<Field,number>, page:(index:number)=>void,
 change:(field:Field,id:number)=>void, close:(save:boolean)=>void, reset:()=>void
}

type Options=Pick<Props,'step'|'draft'|'page'|'change'>

function CharacterOptions({step,draft,page,change}:Options){
 const coat=coatFields[draft.pet]
 function choices(label:string,field:Field,labels?:string[]){
  const swatches=field in palettes?palettes[field as Tint]:undefined
  const list=labels??swatches!.map(([name])=>name)
  const picked=swatches?.[draft[field]]
  return <fieldset>
   <legend>{label}{picked&&<> <span id={field+'Value'}>{picked[1]!==undefined&&picked[0]}</span></>}</legend>
   <div className={swatches?'dyes':field}>
    {list.map((name,i)=><Choice key={name} field={field} index={i} active={draft[field]===i}
     label={name} choose={id=>change(field,id)} color={swatches?.[i][1]} icon={symbols[name]}/>)}
   </div>
  </fieldset>
 }
 return <>
  <nav id="steps" aria-label="Character options">{steps.map((label,i)=>
   <button key={label} aria-current={i===step?'step':'false'} onClick={()=>page(i)}>{label}</button>)}</nav>
  <div id="features">
   {step===0&&<>{choices('Gender','gender',genders)}{choices('Hairstyle','style',hairstyles[draft.gender])}</>}
   {step===1&&<>{choices('Hair','hair')}{choices('Eyes','eyes')}{choices('Skin','skin')}</>}
   {step===2&&<>{choices('Outfit','cut',costumes[draft.gender])}{choices('Main color','color')}</>}
   {step===3&&<>{choices('Glove style','glove',gloves)}{choices('Sword, boots & cuffs','gear')}</>}
   {step===4&&<>
    <div className="petOptions">
     {choices('Companion','pet',companions)}
     {choices('Coat',coat.pattern,patterns)}
    </div>
    {choices('Main color',coat.base)}
    {draft[coat.pattern]===1&&choices('Markings',coat.marks)}
    {choices('Collar color','collar')}
   </>}
  </div>
 </>
}

function Designer({close,reset,...options}:Props){
 const {step,page}=options
 const last=step===steps.length-1
 return <>
  <header><small>✦ &nbsp; Moonstone Chronicles</small><button id="cancelLook" aria-label="Cancel changes" onClick={()=>close(false)}>×</button></header>
  <h2 tabIndex={-1} id="creatorHeading" aria-live="polite">{headings[step]}</h2>
  <CharacterOptions {...options}/>
  <footer>
   <div><button id="defaults" onClick={reset}>Reset to default</button>
    <button id="saveLook" hidden={last} onClick={()=>close(true)}>Save character</button></div>
   <div><button id="prevStep" onClick={()=>step?page(step-1):close(false)}>{step?'‹  Back':'Cancel'}</button>
    <button id="nextStep" onClick={()=>last?close(true):page(step+1)}>{last?'Save character':'Next  ›'}</button></div>
  </footer>
 </>
}

// The studio keeps its own camera, timeline and temporary changes.
export function createStudioDesigner(element:HTMLElement){
 const render=screen(element)
 return ({save,reset,status,...options}:Options&{save:()=>void,reset:()=>void,status:string})=>render(<>
  <CharacterOptions {...options}/>
  <div className="studioActions">
   <button id="defaults" onClick={reset}>Reset to default</button>
   <button id="saveLook" onClick={save} aria-live="polite">{status||'Save character'}</button>
  </div>
 </>)
}

type Orbit={
 framing:string,frame:()=>void,rotate:(angle:number)=>void,front:()=>void
}

function PreviewControls({framing,frame,rotate,front}:Orbit){
 const previous=useRef<number|null>(null)
 return <div id="modelPreview">
  <div id="turntable" title="Drag to rotate"
   onPointerDown={e=>{
    e.currentTarget.setPointerCapture(e.pointerId)
    previous.current=e.clientX
   }}
   onPointerMove={e=>{
    if(previous.current===null||!e.currentTarget.hasPointerCapture(e.pointerId))return
    rotate((e.clientX-previous.current)*.013)
    previous.current=e.clientX
   }}
   onLostPointerCapture={()=>{previous.current=null}}/>
  <div id="orbit">
   <button id="rotateLeft" aria-label="Turn left" onClick={()=>rotate(-Math.PI/4)}>‹</button>
   <button id="frontLook" onClick={front}>Front</button>
   <button id="rotateRight" aria-label="Turn right" onClick={()=>rotate(Math.PI/4)}>›</button>
   <button id="framing" onClick={frame}>{framing}</button>
  </div>
 </div>
}

export function createDesigner(element:HTMLElement){
 const render=screen(element)
 return (props:Props,orbit:Orbit)=>render(<>
  <PreviewControls {...orbit}/>
  <section id="designer"><Designer {...props}/></section>
 </>)
}
