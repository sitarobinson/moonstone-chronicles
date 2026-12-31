import {createRef,memo} from 'react'
import type {Ref} from 'react'
import type {Game} from '../../../game.js'
import {screen} from '../shared.tsx'
import {animateHud,watchHud,type hudState} from '../hud.js'
import {ActionBar,type Actions} from './ActionBar.tsx'
import {HealthBar} from './HealthBar.tsx'
import {Compass,trackCompass} from './Compass.tsx'
import {Notifications,type NotificationList} from './Notifications.tsx'

type Controls=Actions & {
 drink:()=>void,camera:()=>void,
 panel:(name?:'map'|'journal'|'pause'|'controls'|'inventory'|'saves')=>void
}
type State=ReturnType<typeof hudState>

const Toolbar=memo(function Toolbar({panel,camera}:Pick<Controls,'panel'|'camera'>){
 return <>
  <div id="menu">
   <button className="round" id="map" title="World map (V)" aria-label="World map (V)" aria-keyshortcuts="V" onClick={()=>panel('map')}>
    <svg viewBox="0 0 24 24"><path d="M2 5 9 2 15 5 22 2V19L15 22 9 19 2 22ZM9 2V19M15 5V22"/></svg>
   </button>
   <button className="round" id="journal" title="Quest log (J)" aria-label="Quest log" onClick={()=>panel('journal')}>
    <svg viewBox="0 0 24 24"><path d="M2 5Q8 3 12 7Q16 3 22 5V20Q16 18 12 21Q8 18 2 20ZM12 7V21M5 9L9 10M5 13L9 14M15 10L19 9M15 14L19 13"/></svg>
   </button>
   <button className="round" id="pause" aria-label="Pause" title="Pause (Esc)" onClick={()=>panel('pause')}>
    <svg viewBox="0 0 24 24"><path d="M4 6H20M4 12H20M4 18H20"/></svg>
   </button>
  </div>
  <button className="round" id="camera" title="Close-up (C)" aria-label="Toggle close-up" onClick={camera}>
   <svg viewBox="0 0 24 24"><path d="M2 7H7L9 4H15L17 7H22V20H2Z"/><circle cx="12" cy="13" r="4"/></svg>
  </button>
 </>
})

// The menu renderer owns #content, including its local state and focus.
const Panels=memo(function Panels({panel}:Pick<Controls,'panel'>){
 return <>
  <div id="tools">
   <button className="key" id="help" aria-label="Controls" onClick={()=>panel('controls')}><kbd>?</kbd><span> Controls</span></button>
   <button className="key" id="save" onClick={()=>panel('saves')} title="Save or load an adventure">Save</button>
  </div>
  <div id="overlay" hidden>
   <section id="panel" role="dialog" aria-modal="true" tabIndex={-1} aria-label="Adventure menu">
    <button className="round" id="close" aria-label="Close" onClick={()=>panel()}>×</button>
    <div id="content"/>
   </section>
  </div>
 </>
})

function HUD({state,controls,notices}:{state:State,controls:Controls,notices:Ref<NotificationList>}){
 const {hp,coins,potions,sleeping,canDrink,warning,regional,indoors,prompt,greeting,bombSeconds}=state
 return <>
  <div id="damage"/>
  <HealthBar hp={hp} coins={coins} potions={potions} sleeping={sleeping} canDrink={canDrink} drink={controls.drink}/>
  <Compass hidden={sleeping}/>
  <div id="arrival" role="status"><span>{state.title}</span><div aria-hidden="true">✦</div></div>
  <Toolbar panel={controls.panel} camera={controls.camera}/>
  <div id="warning" role="alert" className={regional?'temple':undefined} hidden={!warning||!!state.chamber}>{!state.chamber&&warning}</div>
  {state.chamber&&<div id="chamber">
   <strong role="status">{state.chamber}{state.battle&&' · '+state.battle}{state.seals!==null&&' · '+state.seals+' / 3 seals'}</strong>
   {warning?<div className="danger" role="alert">{warning}</div>:<div role="status">{state.hint}</div>}
  </div>}
  <Notifications ref={notices}/>
  {state.inventory&&<button id="openInventory" className="key" aria-keyshortcuts="I" onClick={()=>controls.panel('inventory')}>
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V5Q3 3 5 3H19Q21 3 21 5V9M6 13H18M6 19V22M18 19V22M3 19V14Q0 9 4 9Q7 9 7 13M17 13Q17 9 20 9Q24 9 21 14V19H3"/></svg>
   <kbd>I</kbd> Furniture
  </button>}
  <ActionBar actions={controls} running={state.running} indoors={indoors} carrying={state.carrying} combat={!sleeping&&!state.carrying&&hp!==null} bombSeconds={bombSeconds} prompt={prompt} greeting={greeting}/>
  <Panels panel={controls.panel}/>
 </>
}

export function createHud(root:HTMLElement,game:Game,controls:Controls){
 const render=screen(root),notices=createRef<NotificationList>()
 const sync=watchHud(game,(state:State)=>render(<HUD state={state} controls={controls} notices={notices}/>))
 sync()
 const motion=animateHud(game,root,trackCompass(root))
 return {
  draw(){sync();motion.draw()},
  reset(){motion.reset();notices.current!.clear()},
  toast:notices.current!.push
 }
}
