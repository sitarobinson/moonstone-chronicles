import {createPortal} from 'react-dom'
import {screen} from '../shared.tsx'

type Controls={begin:()=>void,customize:()=>void,skip:()=>void,next:()=>void}
type Caption={label:string,text:string,visible:boolean}
type StoryProps={controls:Controls,actions:HTMLElement,started:boolean,title:boolean,caption:Caption}

function StoryScreen({controls,actions,started,title,caption}:StoryProps){
 return <>
  {!started&&createPortal(<>
   <button id="audioStart" onClick={controls.begin}>Begin story</button>
   <button id="customize" onClick={controls.customize}>Customize character</button>
   <small id="localWarning" hidden>Storage is unavailable. Your look lasts for this session.</small>
  </>,actions)}
  <nav>
   <button id="advance" hidden={!started} onClick={controls.next}>Next ›</button>
   <button id="skip" onClick={controls.skip}>Skip intro</button>
  </nav>
  <h1 id="storyTitle" hidden={!title}>Moonstone Chronicles</h1>
  <footer aria-live="polite">
   <span id="storyLabel" hidden={!caption.visible}>{caption.label}</span>
   <span id="storyText" hidden={!caption.visible}>{caption.text}</span>
  </footer>
 </>
}

export function createStoryScreen(overlay:HTMLElement,controls:Controls){
 // Reuse the pre-WebGL loading art and mount the buttons in its status slot.
 const cover=document.getElementById('titleScreen')!
 const actions=document.getElementById('titleAction')!
 const render=screen(overlay.querySelector<HTMLElement>('#storyUI')!)
 actions.replaceChildren()
 overlay.prepend(cover)
 let started=false,title=false
 let caption:Caption={label:'',text:'',visible:false}
 function update(){
  render(<StoryScreen controls={controls} actions={actions} started={started} title={title} caption={caption}/>)
 }
 return {
  start(){
   started=title=true
   update()
   cover.remove()
  },
  show(label:string,text:string,visible:boolean,first:boolean){
   if(caption.text===text&&caption.label===label&&caption.visible===visible)return
   title=started&&first
   caption={label,text,visible}
   update()
  },
  close(){
   render(null)
   cover.remove()
  }
 }
}

export function mountInterlude(element:HTMLElement,skip:()=>void,next:()=>void){
 screen(element)(<>
  <span id="trailTitle" hidden aria-live="polite"/>
  <span id="echoLine" hidden aria-live="polite"/>
  <button id="advanceScene" hidden onClick={next}>Next ›</button>
  <button id="skipScene" aria-keyshortcuts="Escape" onClick={skip}>Skip</button>
 </>)
}
