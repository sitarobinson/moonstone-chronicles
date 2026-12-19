import {Fragment,useState} from 'react'
import {SkyPanel,type SkyProps} from './components/SkyPanel.tsx'
import {Choice,screen} from './shared.tsx'
import {roster} from '../gameplay/regions.ts'
import {tracks} from '../audio/score.js'
import {outfits} from '../characters/wardrobe.js'
import {replies} from '../gameplay/neighbors.js'

type Action=()=>void
type Select=(index:number)=>void
type Pause={muted:boolean,resume:Action,customize:Action,sound:Action,sky:Action,music:Action,controls:Action,restart:Action}
function PauseMenu({muted,resume,customize,sound,sky,music,controls,restart}:Pause){
 return <>
  <h2>Moonstone Chronicles</h2>
  <p><button id="resume" onClick={resume}>Resume adventure</button></p>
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

type JournalPage={place:string,task:string,progress:string,entry:string,done:boolean,count:number,
 visited:boolean[],found:boolean[],bosses:{hp:number}[]}
function Journal({place,task,progress,entry,done,count,visited,found,bosses}:JournalPage){
 return <>
  <h2>{place}</h2><p>{task}{progress&&<><br/>{progress}</>}</p>
  <h2>Father’s journal</h2><p>{entry}</p><h3>The four temples</h3>
  {!done&&<p>Search the six cottages for three Sunstones. Enter the northern temple and defeat {roster[0].guardian} to ring the Sunvale bell.</p>}
  <p>Leave cleared temples through the south doorway. Follow the compass to the next trail. Check the local map for paths you’ve walked.</p>
  {roster.map(({name,temple,guardian,clue,rival},i)=>visited[i]&&<Fragment key={name}>
   <h3>{i+1} · {name}</h3><p className="entry">{temple}<span>{bosses[i].hp?guardian:'Cleared ✓'}</span></p>
   <p>{i===0&&<>Sunstone chests • {count} / 3. </>}{clue}</p><p>{rival} · Hidden star {found[i]?'★':'☆'}</p>
  </Fragment>)}
  <p>Face an enemy and tap F to strike within 10 m. Hold F to spin and hit nearby enemies on all sides. Press B to use a Star Bomb against visible enemies within 5 m. Dodge red zones. The center of a ring is safe. Move diagonally to escape crossing lanes.</p>
  <h3>Village shops</h3><p>Look for three sunstone chests downstairs. Visit the Weaver to try on outfits with Toto.</p>
 </>
}

function Controls(){
 return <>
  <h2>Controls</h2>
  <p>WASD or Arrow Keys to move<br/>A/D to step sideways · ← → to turn<br/>Shift to run · Space to jump · Drag to look<br/>E to interact · F for Sword<br/>B for Star Bomb · H for red potion<br/>C or hold right click for a close-up<br/>V for maps · Select another visited region to fast travel · J for quests<br/>Y for local sky · M for sound · Esc to pause · R to restart</p>
  <p>On touchscreens, drag on the left to walk and on the right to look. Tap an action to use it.</p>
  <p>Tap F or Sword to strike the nearest visible enemy ahead within 10 m. Hold to spin and hit nearby enemies on all sides. Touching a monster costs half a heart. The sword grants 3 seconds of protection once every 5 seconds. A Star Bomb hits all visible enemies within 5 m. Buy red potions at Wildmint Apothecary.</p>
 </>
}

export function createMenus(element:HTMLElement){
 const render=screen(element)
 return {
  clear:()=>render(null),
  pause:(props:Pause)=>render(<PauseMenu {...props}/>),
  controls:()=>render(<Controls/>),
  sky:(props:SkyProps)=>render(<SkyPanel {...props}/>),
  music:(props:Album)=>render(<Music {...props}/>),
  journal:(props:JournalPage)=>render(<Journal {...props}/>),
  tailor:(props:Fitting)=>render(<Tailor {...props}/>),
  shop:(props:Shop)=>render(<Apothecary {...props}/>),
  talk:(props:Talk)=>render(<Conversation {...props}/>),
  handoff:(line:string)=>render(<p id="reply">{line}</p>),
  reply:(line:string,skip:Action)=>render(<>
   <h2>Traveler</h2><p id="reply">{line}</p>
   <button className="key" id="skipReply" onClick={skip}>E · Continue</button>
  </>)
 }
}
