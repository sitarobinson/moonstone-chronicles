import {Fragment,useState} from 'react'
import {Inventory,type InventoryProps} from './components/Inventory.tsx'
import {SkyPanel,type SkyProps} from './components/SkyPanel.tsx'
import {Choice,screen} from './shared.tsx'
import {roster} from '../gameplay/regions.ts'
import {tracks} from '../audio/score.js'
import {outfits} from '../characters/wardrobe.js'
import {replies} from '../gameplay/neighbors.js'

type Action=()=>void
type Select=(index:number)=>void
type SaveMenuProps={
 preview:boolean
 slots:()=>({place:string,time:number,stones:number}|null)[]
 save:(slot:number)=>boolean
 load:(slot:number)=>boolean
}
function SaveMenu({preview,slots,save,load}:SaveMenuProps){
 const [rows,refresh]=useState(slots)
 const [message,report]=useState('')
 function store(i:number){
  if(rows[i]&&!confirm('Replace the adventure in slot '+i+'?'))return
  if(!save(i))return report('Could not save. Check your browser’s storage permissions and free space.')
  refresh(slots())
  report('Saved in slot '+i+'.')
 }
 return <>
  <h2>Save / Load</h2>
  <p>{preview?'Preview · Save to a slot to keep this adventure. Autosave is off.':
   'Your adventure resumes automatically in this browser. Manual saves stay until you replace them.'}</p>
  {rows.map((row,i)=><p className="saveSlot" key={i}>
   <span><strong>{i?'Slot '+i:'Autosave'}</strong> · {row?.place??'Empty'}
    {!!row?.time&&<small>{row.stones} / 3 sunstones · {new Date(row.time).toLocaleString(undefined,{dateStyle:'short',timeStyle:'short'})}</small>}
   </span>
   {i>0&&<button data-save={i} aria-label={'Save to slot '+i} onClick={()=>store(i)}>Save</button>}
   {!!row?.time&&<button aria-label={i?'Load slot '+i:'Load autosave'} data-load={i} onClick={()=>{
    if(confirm('Load this adventure? Progress since your last save will be lost.')&&!load(i))report('Could not load this save. Your current adventure is unchanged.')
   }}>Load</button>}
  </p>)}
  <p role="status">{message}</p>
 </>
}

type Pause={saves:Action,muted:boolean,resume:Action,customize:Action,sound:Action,sky:Action,music:Action,controls:Action,restart:Action}
function PauseMenu({saves,muted,resume,customize,sound,sky,music,controls,restart}:Pause){
 return <>
  <h2>Moonstone Chronicles</h2>
  <p><button id="resume" onClick={resume}>Resume adventure</button></p>
  <p><button id="openSaves" onClick={saves}>Save / Load</button></p>
  <p><button id="editTraveler" onClick={customize}>Customize character</button></p>
  <p><button id="sound" onClick={sound}>Sound {muted?'off':'on'}</button></p>
  <p><button id="albumOpen" onClick={music}>Music player</button></p>
  <p><button id="lookSky" onClick={sky}>Sky &amp; location</button></p>
  <p><button id="guide" onClick={controls}>Controls</button></p>
  <p><button id="restart" onClick={restart}>Restart adventure</button></p>
 </>
}

type Album={current:number,volume:number,select:Select,adjust:Select,close:Action}
function Music({current,volume,select,adjust,close}:Album){
 const [track,setTrack]=useState(current),[level,setLevel]=useState(volume)
 return <>
  <h2>Moonstone Chronicles</h2>
  <div id="album">{tracks.map(({title,place},i)=>
   <button key={title} data-track={i} aria-pressed={track===i} onClick={()=>{
    const next=i===track?-1:i
    setTrack(next)
    select(next)
   }}><small>{place}</small>{title}</button>)}</div>
  <p><label>Music volume <output id="percent">{level}%</output>
   <input id="volume" type="range" value={level} onChange={e=>{
    setLevel(e.target.valueAsNumber)
    adjust(e.target.valueAsNumber)
   }}/>
  </label></p>
  <p><button id="return" onClick={close}>Back to adventure</button></p>
 </>
}

type Outfit='outfit'|'totoOutfit'
type Fitting=Record<Outfit,number>&{match:boolean,back:boolean,main:number,collar:number,
 change:(value:Partial<Record<Outfit,number>&{match:boolean,back:boolean}>)=>void,wear:Action}
function Tailor(props:Fitting){
 const {match,back,main,collar,change,wear}=props
 function row(label:string,field:Outfit,defaultColor:number){
  return <div className="palette" role="group" aria-label={label}>
   <strong>{label}</strong>
   {outfits.map(({name,color},i)=><Choice key={name} tailor field={field} index={i}
    active={props[field]===i} choose={id=>change({[field]:id})} color={i?color:defaultColor}
    label={i===0&&field==='totoOutfit'?'Collar':name}/>)}
  </div>
 }
 return <>
  <h2>Mira’s fitting room</h2>
  {row('Outfit','outfit',main)}
  {!match&&row('Toto','totoOutfit',collar)}
  <div id="choices">
   <button className="key" id="match" aria-pressed={match} onClick={()=>change({match:!match})}>Match Toto {match&&'✓'}</button>
   <button className="key" id="turn" onClick={()=>change({back:!back})}>{back?'Front':'Back'}</button>
   <button className="key" id="wear" onClick={wear}>E · Wear</button>
  </div>
 </>
}

type Furniture={
 building:boolean,notice:string,placed:unknown[],items:{id:number,name:string,color:string,price:number,image:string}[],
 owned:boolean[],coins:number,buy:Select,close:Action
}
function Furnishings({building,items,owned,placed,notice,coins,buy,close}:Furniture){
 return <div id="showroom">
  <h2>Rowan’s daily collection</h2>
  <div className="stockLine"><span>New pieces at 7 AM</span><strong>{coins} coins</strong></div>
  <div className="stockCards">
   {items.map(({id,name,color,image,price})=>
    <button key={id} disabled={owned[id]||coins<price} data-buy={id} onClick={()=>buy(id)}>
     <img src={image} alt=""/>
     <span><strong>{name}</strong><small>{color}</small>
      <b>{owned[id]?(placed[id]?'At home':'In inventory'):price+' coins'}</b>
     </span>
    </button>)}
  </div>
  <footer><span role="status">{notice||(building?'Stored until move-in':'Open Furniture at home')}</span>
   <button className="key" onClick={close}>See you later!</button></footer>
 </div>
}

type Shop={coins:number,potions:number,price:number,buy:Action,leave:Action}
function Apothecary({coins,potions,price,buy,leave}:Shop){
 const poor=coins<price
 return <>
  <h2>Wildmint Apothecary</h2>
  <p>Red potion · Restores 2¼ hearts. Press H or tap the bottle count to drink one.</p>
  <p id="balance" aria-live="polite">{coins} coins · {potions} {potions===1?'potion':'potions'}{poor&&' · Look for coins around Sunvale.'}</p>
  <div id="choices">
   <button className="key" id="buy" disabled={poor} onClick={buy}>E · {replies.buy} ({price} coins)</button>
   <button className="key" id="leave" onClick={leave}>{replies.leave}</button>
  </div>
 </>
}

type Talk={title:string,line:string,question?:string,farewell:string,ask:Action,bye:Action}
function Conversation({title,line,question,farewell,ask,bye}:Talk){
 return <>
  <h2>{title}</h2>
  <p id="reply">{line}</p>
  <div id="choices">
   <button className="key" id="ask" hidden={!question} onClick={ask}>E · {question}</button>
   <button className="key" id="bye" onClick={bye}>{!question&&'E · '}{farewell}</button>
  </div>
 </>
}

type JournalPage={settled:boolean,place:string,task:string,progress:string,entry:string,done:boolean,count:number,
 visited:boolean[],found?:boolean[],bosses:{hp:number}[]}
function Journal({settled,place,task,progress,entry,done,count,visited,found,bosses}:JournalPage){
 return <>
  <h2>{place}</h2><p>{task}{progress&&<><br/>{progress}</>}</p>
  <h2>{settled?'Life in Sunvale':'Father’s journal'}</h2><p>{entry}</p><h3>The four temples</h3>
  {!done&&<p>Find three Sunstones outdoors in Sunvale, day or night. Enter the northern temple and defeat {roster[0].guardian} to ring the Sunvale bell.</p>}
  {!settled&&<p>Solve the hall and both wings in any order. In side rooms, solve the puzzle and dodge or fight the monster. Three seals open the north door. In combat-only rooms, defeat every enemy to reopen the gates. After the guardian, step into the gold light or walk back south.</p>}
  {roster.map(({name,temple,guardian,clue,rival},i)=>visited[i]&&<Fragment key={name}>
   <h3>{i+1} · {name}</h3><p className="entry">{temple}<span>{bosses[i].hp?guardian:'Cleared ✓'}</span></p>
   <p>{i===0&&<>Sunstone chests • {count} / 3. </>}{clue}</p><p>{rival}{found&&<> · Hidden star {found[i]?'★':'☆'}</>}</p>
  </Fragment>)}
  {!settled&&<p>Face an enemy and tap F to strike within 10 m. Hold F to spin and hit nearby enemies on all sides. Press B to use a Star Bomb against visible enemies within 5 m. Dodge red zones. The center of a ring is safe. Move diagonally to escape crossing lanes.</p>}
  {settled?<p>Shops open from 7 AM to 9 PM. Amberlight Lodge stays open all night.</p>:<><h3>Sunstone clues</h3><p>Check the northwest grove. East of the bell tower, look for a stone obelisk crowned with a sun. Follow the brass tracks at its base. Behind the Weaver, press E to lift or place a crate. Carry it with WASD or the arrow keys. Press Space to turn with it. Carry one crate up to another and press E to stack them by the striped awning. Use the third as your first step.</p></>}
 </>
}

function Controls({peaceful}:{peaceful:boolean}){
 return <>
  <h2>Controls</h2>
  <p>WASD or Arrow Keys to move<br/>A/D to step sideways · ← → to turn<br/>Shift to run · Space to jump · Drag to look<br/>E to interact{!peaceful&&<> · F for Sword<br/>B for Star Bomb · H for red potion</>}<br/>C or hold right click for a close-up<br/>V for the map · Zoom for landmarks · Select a visited region to travel · J for quests<br/>Y for local sky · M for sound · Esc to pause · R to restart</p>
  <p>On touchscreens, drag on the left to walk and on the right to look. Tap Run to toggle sprinting.</p>
  <label id="padOption"><input type="checkbox" defaultChecked={document.body.classList.contains('movementPad')}
   onChange={e=>{
    const show=e.currentTarget.checked
    document.body.classList.toggle('movementPad',show)
    try{localStorage.setItem('moonstone.movementPad',String(show))}catch{}
   }}/> Show movement buttons · Tap or hold to walk and turn</label>
  {peaceful&&<p>After the feast, press I for furniture inventory. Inside your cottage, select a piece, tap or drag to move, press Q to rotate and E to place. Esc cancels the move.</p>}
  {!peaceful&&<p>Tap F or Sword to strike the nearest visible enemy ahead within 10 m. Hold to spin and hit nearby enemies on all sides. Touching a monster costs half a heart. The sword grants 3 seconds of protection once every 5 seconds. A Star Bomb hits all visible enemies within 5 m. Buy red potions at Wildmint Apothecary.</p>}
 </>
}

export function createMenus(element:HTMLElement){
 const update=screen(element)
 const panel=element.closest('section')!
 function render(view:Parameters<typeof update>[0]){
  update(view)
  if(!view)return
  const heading=element.querySelector('h2')
  panel.setAttribute('aria-label',heading?.textContent||'Conversation')
  if(!element.contains(document.activeElement)){
   panel.scrollTop=0
   panel.focus({preventScroll:true})
  }
 }
 return {
  clear:()=>render(null),
  offerReturn:({yes,no,unclaimed}:{yes:Action,no:Action,unclaimed:boolean})=>render(<>
   <h2>Return to the entrance?</h2>
   {unclaimed&&<p>You’ll collect the Moonstone before you leave.</p>}
   <p><button id="returnYes" onClick={yes}>Yes</button></p>
   <p><button id="returnNo" onClick={no}>No</button></p>
  </>),
  saves:(props:SaveMenuProps)=>render(<SaveMenu {...props}/>),
  pause:(props:Pause)=>render(<PauseMenu {...props}/>),
  controls:(peaceful=false)=>render(<Controls peaceful={peaceful}/>),
  sky:(props:SkyProps)=>render(<SkyPanel {...props}/>),
  music:(props:Album)=>render(<Music {...props}/>),
  journal:(props:JournalPage)=>render(<Journal {...props}/>),
  tailor:(props:Fitting)=>render(<Tailor {...props}/>),
  inventory:(props:InventoryProps)=>render(<Inventory {...props}/>),
  furniture:(props:Furniture)=>render(<Furnishings {...props}/>),
  shop:(props:Shop)=>render(<Apothecary {...props}/>),
  talk:(props:Talk)=>render(<Conversation {...props}/>),
  handoff:(line:string)=>render(<p id="reply">{line}</p>),
  reply:(line:string,skip:Action)=>render(<>
   <h2>Traveler</h2><p id="reply">{line}</p>
   <button className="key" id="skipReply" onClick={skip}>E · Continue</button>
  </>)
 }
}
