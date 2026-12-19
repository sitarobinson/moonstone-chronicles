import {regions} from '../gameplay/reaches.js'
import {crossings} from '../gameplay/crossings.js'

// The world chart shows connections. The local map supplies exact distances.
const locations=[[23,75],[77,75],[77,25],[23,25]]
const shores=[
 'M15 106Q7 81 38 67L36 49 78 29 111 40 144 29 183 51 191 79 218 97 208 130 158 144 121 137 73 150 34 134Z',
 'M9 93L32 71 59 70 41 49 85 26 118 39 147 25 185 55 176 76 211 87 224 116 177 149 123 137 77 150 29 133Z',
 'M12 91Q18 49 56 62Q59 25 106 43Q135 12 172 43L188 68Q233 76 211 124L168 151 141 135Q96 163 57 136Q9 139 12 91Z',
 'M12 106L33 69 66 55 86 28 123 46 153 29 188 63 213 79 222 111 185 126 175 146 105 136 74 148 27 132Z'
]
const paints=[
 ['#86b755','#396340','#f1c36a','#ba502e'],
 ['#645694','#302e63','#91d4ec','#b084ef'],
 ['#409a77','#164956','#9ad951','#f17fb5'],
 ['#9bc6e7','#495f90','#fff8dc','#536fa2']
]
function island(i){
 const [land,shade,light,accent]=paints[i]
 const peak='<path d="M-35 0 0-59 34 0Z" fill="#6882ae"/><path d="M0-59 34 0 1-11Z" fill="#42587f"/><path d="M-18-29 0-59 18-28 6-35 1-26-5-34Z" fill="white"/>'
 const tree=i===3?peak:i===1?
  '<path d="M0 0V-23" stroke="#efbda8" stroke-width="7"/><path d="M-17-18Q-3-57 17-18Q0-12-17-18Z" fill="'+accent+'"/><circle cx="-4" cy="-26" r="3" fill="'+light+'"/>':
  '<path d="M0 0V-24" stroke="#604044" stroke-width="5"/><path d="M-17-12Q-19-29-9-29Q-4-45 6-34Q20-35 17-16Q8-4-17-12Z" fill="'+shade+'"/><circle cx="-5" cy="-27" r="9" fill="'+light+'"/>'
 const cottage='<path d="M-11 0V-16H11V0Z" fill="#ffe3ad"/><path d="M-16-14 -3-29 8-29 17-14Z" fill="'+accent+'"/><path d="M-3 0V-10H3V0" fill="#55364c"/>'
 const roof=[
  '<path d="M-24-23Q0-67 24-23Z"/>',
  '<path d="M-26-22-18-52-9-22 0-64 10-22 18-52 26-22Z"/>',
  '<path d="M-28-20V-28H-18V-36H-9V-44H9V-36H18V-28H28V-20Z"/>',
  '<path d="M-27-22-17-47-9-22 0-58 9-22 17-47 27-22Z"/>'
 ][i]
 const stamp=(x,y,s,art)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+art+'</g>'
 let details=''
 for(const [x,y,k] of [[56,76,.8],[88,68,1],[151,68,.9],[177,88,1.2],[32,106,.66],[195,114,.7],[68,109,1],[155,115,.86]]){
  details+=stamp(x,y,k,i===0&&[56,68,155,177].includes(x)?cottage:tree)
 }
 return `<svg viewBox="0 0 234 170" aria-hidden="true">
  <path d="${shores[i]}" transform="translate(0 6)" fill="${shade}" stroke="#89dee7" stroke-width="3"/>
  <path d="${shores[i]}" fill="${land}" stroke="${light}" stroke-width="3"/>
  <path d="M37 114Q90 132 116 81Q124 116 192 121" fill="none" stroke="${light}" stroke-width="6"/>
  ${details}
  <g transform="translate(116 85)" stroke="#312541" stroke-width="1.8" stroke-linejoin="round">
   <path fill="#ffdb99" d="M-21 0V-23H21V0Z"/><g fill="${accent}">${roof}</g>
   <path fill="#47334b" d="M-6 0V-9Q0-20 6-9V0Z"/><circle cy="-24" r="5" fill="#fff4aa"/>
  </g></svg>`
}

export function worldChart(game){
 const r=game.reaches
 let html='<svg class="seaLanes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'
 crossings.forEach((road,i)=>{
  const [x,y]=locations[i],[a,b]=locations[i+1]
  html+='<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+(r.crossed[i]?'#ffd47f':'#9095a6')+'" />'
 })
 html+='</svg>'
 function label(x,y,art,title,subtitle,seen,here,index){
  const travel=art&&seen&&!here
  const tag=travel?'button':'div'
  const action=travel?`data-area="${index}" aria-label="Travel to ${title} entrance"`:''
  return `<${tag} ${action} class="chartPlace ${art?'landmass':'seaRoad'} ${seen?'':'unknown'} ${here?'here':''}" style="left:${x}%;top:${y}%">
   ${art}<span class="chartLabel">${here?'<b>◆ You are here</b>':''}${title}<small>${subtitle}</small></span></${tag}>`
 }
 regions.forEach((name,i)=>{
  const seen=r.visited[i],here=!r.road&&r.area===i
  const info=!seen?'Unexplored':here?'':r.bosses[i].hp?'Travel here':'✓ Travel here'
  html+=label(...locations[i],island(i),name,info,seen,here,i)
 })
 crossings.forEach((road,i)=>{
  const [x,y]=locations[i],[a,b]=locations[i+1]
  html+=label((x+a)/2,(y+b)/2,'',road.name,'',r.crossed[i],r.road===road)
 })
 return html
}
