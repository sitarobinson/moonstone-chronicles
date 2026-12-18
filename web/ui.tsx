import type {CSSProperties,ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'

// Commit menu changes before Three.js measures the panel to frame a portrait.
// No subscription to simulation ticks or camera motion.
export function screen(element:HTMLElement){
 const root=createRoot(element)
 return (view:ReactNode)=>flushSync(()=>root.render(view))
}

type ChoiceProps={
 field:string, index:number, label:string, active:boolean,
 choose:(index:number)=>void, color?:number, tailor?:boolean, icon?:string
}
export function Choice({field,index,label,active,choose,color,tailor,icon}:ChoiceProps){
 const style=color===undefined?undefined:{
  [tailor?'--swatch':'--paint']:'#'+color.toString(16).padStart(6,'0')
 } as CSSProperties
 return <button className={tailor?'key':undefined} aria-pressed={active}
  data-field={tailor?undefined:field} data-choice={tailor?field:undefined} data-id={index}
  title={style?label:undefined} aria-label={label} style={style} onClick={()=>choose(index)}>
  {icon&&<svg aria-hidden="true" viewBox="0 0 24 24"><path d={icon}/></svg>}
  {(!style||tailor)&&label}
 </button>
}
