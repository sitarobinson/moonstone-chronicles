import {memo,useCallback,useEffect,useImperativeHandle,useRef,useState} from 'react'
import type {CSSProperties,Ref} from 'react'

type Icon=number|'star'|'note'
type Notice={id:number,message:string,icon:Icon}
export type NotificationList={push:(message:string,icon:Icon)=>void,clear:()=>void}

function ItemIcon({icon}:{icon:Icon}){
 if(icon==='note'||icon==='star'||icon===1)return <span className="spark" aria-hidden="true">
  {icon==='note'?'♪':icon==='star'?'★':'✦'}
 </span>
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
