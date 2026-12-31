import {memo} from 'react'

export type Actions={
 pressSword:()=>boolean,releaseSword:()=>void,useSword:()=>void,bomb:()=>void,
 jump:()=>void,interact:()=>void,toggleRun:()=>void,
 direction:(key:string,down:boolean)=>void
}

function BombIcon(){
 return <svg viewBox="0 0 48 48" aria-hidden="true">
  <defs><radialGradient id="orb" cx=".29" cy=".24" r=".77">
   <stop stopColor="#bbacff"/><stop offset=".43" stopColor="#7956d5"/>
   <stop offset=".84" stopColor="#372271"/><stop offset="1" stopColor="#170e42"/>
  </radialGradient></defs>
  <path d="M26 16Q28 4 38 8" stroke="#ffcf66" fill="none" strokeWidth="3"/>
  <path d="M38 0L40 6 47 8 40 10 38 16 36 10 29 8 36 6Z" fill="#fff4ac"/>
  <circle cx="21" cy="28" r="16" fill="url(#orb)" stroke="#edb359" strokeWidth="2"/>
  <path fill="#ffe58c" d="M21 16L24 25 33 28 24 31 21 40 18 31 9 28 18 25Z"/>
 </svg>
}

type Props={actions:Actions,running:boolean,indoors:boolean,carrying:boolean,combat:boolean,bombSeconds:number,prompt:string,greeting:boolean}

const directions=[
 ['arrowup','Walk forward','↑'],['arrowleft','Turn left','↶'],
 ['arrowdown','Walk backward','↓'],['arrowright','Turn right','↷']
]
export const ActionBar=memo(function ActionBar({actions,running,indoors,carrying,combat,bombSeconds,prompt,greeting}:Props){
 return <>
  <div id="directions" role="group" aria-label="Movement">
   {directions.map(([key,label,icon])=>{
    const lateral=carrying&&['arrowleft','arrowright'].includes(key)
    return <button className="round" key={key} aria-label={lateral?label.replace('Turn','Move'):label}
     onPointerDown={e=>{
      if(e.button!==0)return
      e.currentTarget.setPointerCapture(e.pointerId)
      actions.direction(key,true)
     }}
     onLostPointerCapture={()=>actions.direction(key,false)}
     onClick={e=>{if(!e.detail){actions.direction(key,true);actions.direction(key,false)}}}>
     {lateral?(key==='arrowleft'?'←':'→'):icon}
    </button>
   })}
  </div>
  <button className="round" id="run" aria-pressed={running} hidden={indoors||carrying}
   onClick={actions.toggleRun}>Run</button>
  <div id="actions" hidden={indoors||!combat}>
   <button id="sword" aria-label="Sword" aria-keyshortcuts="F"
    onPointerDown={e=>{if(e.button===0&&actions.pressSword())e.currentTarget.setPointerCapture(e.pointerId)}}
    onPointerUp={actions.releaseSword} onPointerCancel={actions.releaseSword} onLostPointerCapture={actions.releaseSword}
    onClick={e=>{if(!e.detail)actions.useSword()}}>
    <i className="relic"/><kbd>F</kbd><span>Sword</span>
   </button>
   <button id="bomb" aria-label="Star Bomb" aria-keyshortcuts="B" disabled={bombSeconds>0} onClick={actions.bomb}>
    <BombIcon/><kbd>B</kbd><span>{bombSeconds?bombSeconds+'s':'Star Bomb'}</span>
   </button>
  </div>
  <button id="hint" aria-keyshortcuts="E" hidden={!prompt} className={greeting?'greet':undefined} onClick={actions.interact}><kbd>E ·</kbd><span aria-live="polite">{prompt}</span></button>
  <button className="round" id="jump" hidden={indoors} aria-label={carrying?'Turn crate':'Jump'} onClick={actions.jump}>{carrying?'↻':'↑'}</button>
 </>
})
