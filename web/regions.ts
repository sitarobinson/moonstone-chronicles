// The journal, map, encounter labels and quest prompts share one roster.
// Keep the order stable because progress and level layouts use these IDs.
type Region={
 name:string, temple:string, guardian:string, rival:string, gallery:string,
 objective:string, clue:string
}
export const sparks=['Flick','Flare']
export const roster:readonly Region[]=[
 {name:'Sunvale',temple:'Temple of Dawn',guardian:'Sunplume',rival:sparks.join(' & '),
  gallery:'Seal Gallery',objective:'',clue:'Step on seals in spark order.'},
 {name:'Gloamwood',temple:'Lantern Crypt',guardian:'Nightglass',rival:'Wickmask',
  gallery:'Mirror Lamps',objective:'Light flowers in spark order',
  clue:'Search west, east, then northwest for flowers. In the crypt each lamp flips its neighbours too.'},
 {name:'Orchid Wilds',temple:'Rain Temple',guardian:'Mossfang',rival:'Dewbell',
  gallery:'Thirsty Garden',objective:'Hunt Orchid Wisps in the two ruins',
  clue:'Hunt the Orchid Wisps in the southwest and northeast ruins. Draw water for each orchid.'},
 {name:'Cloudspire',temple:'Sky Temple',guardian:'Aurora Lynx',rival:'Rimeclad',
  gallery:'Sky Chimes',objective:'Light both ridge beacons',
  clue:'Light the eastern and western beacons. Jump and land on the three chimes in any order.'}
]
export const regions=roster.map(area=>area.name)
export const temples=roster.map(area=>area.temple)
export const guardians=roster.map(area=>area.guardian)
export const rivals=roster.map(area=>area.rival)
export const galleries=roster.map(area=>area.gallery)
export const locations=roster.map(area=>area.objective)
