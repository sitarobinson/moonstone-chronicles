// Permanent IDs: the first ten are the original pieces in existing saves.
// Append new finishes, never reorder these rows.
const types=[
 ['Cloud armchair',4,'armchair'],['Maple bookcase',6,'bookcase'],
 ['Star quilt bed',8,'bed'],['Clover tea table',5,'tea table'],
 ['Velvet sofa',7,'sofa'],['Country kitchen',10,'kitchen'],
 ['Breakfast table & chairs',6,'dining set'],['Bath suite',8,'bath suite'],
 ['Laundry set',6,'laundry set'],['Writing desk & stool',5,'writing desk']
]
export const furniture=types.map(([name,price],type)=>({type,name,price,color:'',style:'',paint:0}))
const styles=['Sunpetal','Starlight','Harbor']
const finishes={Rose:0xc45067,Sage:0x398866,Bluebell:0x466ebd,Honey:0xe29432}
for(const style of styles)for(const [color,paint] of Object.entries(finishes)){
 types.forEach(([,price,label],type)=>{
  furniture.push({type,price,color,paint,style,name:style+' '+label})
 })
}
export const pieceName=id=>{
 const {name,color}=furniture[id]
 return color?name+' · '+color:name
}

// Use the local opening date, including on either side of a DST change.
export function shopDay(local){
 return Date.UTC(local.getFullYear(),local.getMonth(),local.getDate()-(local.getHours()<7?1:0))/86400000
}

function shuffle(seed,count=types.length){
 const order=Array.from({length:count},(_,i)=>i)
 for(let i=order.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const j=Math.floor(seed/4294967296*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 return order
}

const finishesPerType=styles.length*Object.keys(finishes).length
const rotations=types.map((_,type)=>shuffle(Math.imul(type+1,2246822519),finishesPerType))

// Deal four pieces per morning from a shuffled run of ten types. Each
// type appears twice in five days, cycling all its finishes before repeating.
export function dailyStock(day){
 const cycle=Math.floor(day/5),start=(day-cycle*5)*4
 const order=shuffle(Math.imul(cycle,2654435761))
 const previous=shuffle(Math.imul(cycle-1,2654435761)).slice(6)
 if(order.slice(0,4).every(id=>previous.includes(id))){
  ;[order[0],order[4]]=[order[4],order[0]]
 }
 return [0,1,2,3].map(i=>{
  const slot=start+i,type=order[slot%types.length]
  const visit=cycle*2+Math.floor(slot/types.length)
  const finish=rotations[type][(visit%finishesPerType+finishesPerType)%finishesPerType]
  return type+(finish+1)*types.length
 })
}
