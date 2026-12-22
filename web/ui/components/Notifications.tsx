import {memo,useCallback,useEffect,useImperativeHandle,useRef,useState} from 'react'
import type {CSSProperties,Ref} from 'react'

type Icon=number|'star'|'note'|'crate'
type Notice={id:number,message:string,icon:Icon}
export type NotificationList={push:(message:string,icon:Icon)=>void,clear:()=>void}

function ItemIcon({icon}:{icon:Icon}){
 if(icon==='note'||icon==='star'||icon===1)return <span className="spark" aria-hidden="true">
  {icon==='note'?'♪':icon==='star'?'★':'✦'}
 </span>
 if(icon==='crate')return <svg viewBox="0 0 40 40" width="35" height="35" aria-hidden="true" style={{flexShrink:0}}>
  <path d="M3 10 14 4H37V28L27 36H3Z" fill="#8d4828" stroke="#ffdc90" strokeWidth="2" strokeLinejoin="round"/>
  <path d="M3 10 14 4H37L27 10Z" fill="#f5be70"/>
  <path d="M5 12H25V34H5Z" stroke="#eaa351" strokeWidth="4" fill="#ab5a2c"/>
  <path d="M6 13 24 33M6 33 24 13" stroke="#ffca7b" strokeWidth="3"/>
  <path d="M28 11 36 6M28 33 36 27M29 13 35 26M29 30 35 10" stroke="#d38b46" strokeWidth="2"/>
 </svg>
 if(icon===8)return <span className="gem"/>
 const style={'--x':(icon%4)*100/3+'%','--y':Math.floor(icon/4)*100+'%'} as CSSProperties
 return <span className="relic" style={style}/>
}

function Toast({notice,remove}:{notice:Notice,remove:(id:number)=>void}){
 useEffect(()=>{
  const timer=setTimeout(()=>remove(notice.id),3600)
  return ()=>clearTimeout(timer)
 },[notice,remove])
 return <div className="toast"><ItemIcon icon={notice.icon}/>{notice.message}</div>
}

export const Notifications=memo(function Notifications({ref}:{ref:Ref<NotificationList>}){
 const [items,setItems]=useState<Notice[]>([])
 const next=useRef(0)
 useImperativeHandle(ref,()=>({
  push(message,icon){
   const item={message,icon,id:next.current++}
   setItems(prev=>[...prev,item])
  },
  clear(){setItems([])}
 }),[])
 const remove=useCallback((id:number)=>setItems(prev=>prev.filter(item=>item.id!==id)),[])
 return <div id="toasts" aria-live="polite">
  {items.map(item=><Toast key={item.id} notice={item} remove={remove}/>)}
 </div>
})
