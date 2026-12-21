// Eighth-note grids. Digits are scale degrees, a/b are 10/11, - sustains,
// and . leaves space. The opening call climbs 1–3–5–6 then falls to 5.
export const tracks=[
 {title:'Moonstone Chronicles',place:'Main theme',root:62,mode:'major',pulse:6,bpm:576/7,
  chords:'16415251 64623551 16416251',
  tune:`1-356- 5--3-. 4-321- 2--3-.
        5-689- 8--65- 2-3452 1---..
        6--5-4 3---2- 1-234- 2---..
        3-578- 9--87- 5--2-- ....5-
        8-356- 5--3-. 4-568- a--98-
        6--5-3 4-321- 2---7- 8----.`},
 {title:'A Pocketful of Sun',place:'Sunvale',root:62,mode:'dorian',pulse:6,bpm:88,
  chords:'17411571 34157145 17413571 44715351 31457141',
  tune:`1-3-5- 6-5-.. 4--32- 1---.. 3--5-3 2---.. 4-2--- 1---..
        3--58- 6---.. 5-3-1- 2---.. ...... 3--21- 4---6- 5---..
        1-3-5- 6-5-.. 4--32- 1---.. 8--65- 5-3-2- 4---2- 1---..
        6---5- 4--3-2 2---.. 3---.. ....2- 3-5-3- 2---.. ......
        3--5-8 5---.. 6--54- 2---.. 4---2- 3--21- 4-3-2- 1----.`},
 {title:'Lanterns in the Mist',place:'Gloamwood',root:60,mode:'phrygian',pulse:8,bpm:64,
  chords:'12114621 62417121 12641321 46121421',
  tune:`1--3-56- 5---2--- 1-----.. ........ 4---3-4- 6-----.. 4--3-2-- 1-----..
        ........ 2---4--- 6---5-4- 3-----.. 2------- 1---.... .4-3.2-- 1-----..
        1--3-56- 5---2--- 3---.... 4--6-4-- 5-----.. 7---5--- 4-3-2--- 1-----..
        4---6--- 3------- ........ 2-----.. 1---3-5- 6---4--- 2------- 1-----..`},
 {title:'Rain on Banana Leaves',place:'Orchid Wilds',root:60,mode:'minor',pulse:8,bpm:89,
  chords:'16451741 41671545 16451741 64715451 16451741',
  tune:`.1-3.56- 5---3-.. 4--3.21- 2-----.. .5-3.1-- 2---4-.. 6--54--- 3-----..
        ....4-6- 5--3.1-- 3---.... 4---.2-. 1----... .2-3.5-- 4--3.21- 2-----..
        ........ 3--1.3-- 4---.... 5---.2-. 1---3-5- 4---2--- 6--5.43- 1-----..
        6---.53- 4---.... .2-4.7-- 8--6.5-- 2------- 4---3-1- 2--3.52- 1-----..
        .1-3.56- 5---3-.. 4--3.21- 2-----.. .5--.3-1 2---4-.. 6--54-2- 1-----..`},
 {title:'Above the Last Cloud',place:'Cloudspire',root:57,mode:'minor',pulse:8,bpm:66,
  chords:'16514751 63154671 16514751 64175451',
  tune:`1---3-5- 6---5--- 2-----.. 3---.... 4---6--- 7---4--- 2------- 1-----..
        ........ 3---5--- 8-----.. 7------- 6---4--- 3-----.. 2------- ........
        5---8--- 6-----.. 7---5--- 3-----.. 4------- 2---4--- 5---2--- 1-----..
        1---3-5- 6---5--- 3-----.. 2------- ........ 4---3--- 2-----.. 1-----..`}
]
const modes={major:[0,2,4,5,7,9,11],mixolydian:[0,2,4,5,7,9,10],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],phrygian:[0,1,3,5,7,8,10]}
// Keep each melody and meter. The recovered Moonstone changes the harmony
// and gives the bass and plucked instruments a lighter, dancing response.
const reprises=[
 null,
 {mode:'major',bpm:100,voice:'lute'},
 {mode:'dorian',bpm:78,voice:'harp'},
 {mode:'mixolydian',bpm:102,voice:'lute'},
 {mode:'major',bpm:78,voice:'glass'}
]
export function score(id,restored=false){
 const reprise=restored&&reprises[id]
 const {tune,chords,pulse,root}=tracks[id]
 const {mode,bpm}=reprise||tracks[id]
 const bars=tune.split(/\s+/),bass=chords.replaceAll(' ','')
 const unit=30/bpm,notes=[]
 const pitch=d=>root+modes[mode][(d+69)%7]+12*Math.floor((d-1)/7)
 for(const [i,bar] of bars.entries()){
  const part=i>>3,j=i%8,c=Number(bass[i])
  const note=(voice,at,d,len,volume,pan=0)=>{
   const time=(i*pulse+at)*unit
   notes.push({voice,time,midi:pitch(d),len:len*unit,volume,pan})
  }
  const lead=[part===0?'flute':part===1?'piano':'flute',part%2?'flute':'piano','reed','pipe','flute'][id]
  for(let k=0;k<bar.length;k++){
   if('.-'.includes(bar[k]))continue
   const d=parseInt(bar[k],12)
   let n=1
   while(bar[k+n]==='-')n++
   note(lead,k,d,n*.94,(k===0?.92:.8)*(id===0?1:.82),.08)
   if(id===0&&part===2)
    note('glass',k+.04,d,n,.28,-.25)
   if(id===4&&j===0)note('strings',k+.06,d-7,n,.23,-.35)
  }
  // Open, low voicings under the melody. Lift the high roots to inversions.
  const b=c-14,chord=[b+7,b+9,b+11].map(d=>d>2?d-7:d)
  // Hold the tonic under Gloamwood’s half-step and let Cloudspire’s
  // open fifths leave space for the flute.
  if(reprise&&j!==7){
   const half=pulse/2
   note('bass',0,b,half*.82,.61)
   note('bass',half,b+4,half*.64,.4)
   note(reprise.voice,1,c-5,1.35,.31,.36)
   note(reprise.voice,half+1,c-(j%2?3:0),1.65,.29,.36)
   if(j===3)note('harp',pulse-1,c+4,2,.28,-.21)
  }else note('bass',0,!reprise&&id===2&&j<4?-13:b,pulse*.86,.65)
  const strings=id===4?[b+7,b+11]:chord
  for(const [k,d] of strings.entries())note('strings',.04*k,d,pulse-.05,reprise?.21:.28,k*.5-.5)
  if(id===0){
   for(const [k,up] of [7,11,14,16,14,11].entries()){
    if(part!==1||k%2===0)note('harp',k,c+up-14,3,.38-.026*k,-.38)
   }
   if(i===7||i===15||i===23)note('glass',2,8,4,.48,.42)
  }else if(id===1){
   note('harp',1,b+11,3,.32,-.42)
   if(j!==7)note('harp',3.5,b+14,2.5,.23,-.36)
   if(j===3||j===7)note('lute',4,c+2,2,.27,.42)
  }else if(id===2){
   if(j%2===0)note('harp',5,b+11,3,.32,-.48)
   if(j===3||j===6)note('glass',3,c+2,5,.24,.62)
   if(j===7)note('reed',6,2,1.8,.29,-.4)
  }else if(id===3){
   // A low, irregular response to the rain, with a rest at each cadence.
   for(const [k,up] of [0,4,2].entries())
    note('wood',[0,3,6.5][k],c+up-7,2,k===0?.49:.32,k%2?.41:-.39)
   note('drum',0,1,1,.39,-.18)
   if(j<7)note('drum',j%2?5.5:4.5,1,1,.22,-.18)
   for(const k of [1.5,6])note('brush',k,1,.4,.12,.52)
  }else{
   note('piano',0,c-7,6,.43,-.38)
   if(j%2===0)note('piano',4,c-3,4,.31,-.26)
   if(j===3||j===7)note('glass',5,c+4,5,.18,.56)
  }
 }
 return {notes,seconds:bars.length*pulse*unit}
}
