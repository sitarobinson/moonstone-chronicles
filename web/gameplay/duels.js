// The two wing sentries in each temple belong to the local rival's family.
export const sentries=[
 [{name:'Cinderpip',moves:['circle','cross']},{name:'Glimmer',moves:['circle']}],
 [{name:'Duskmask',moves:['diagonal','circle']},{name:'Wickshade',moves:['cross','ring']}],
 [{name:'Thornbell',moves:['ring','bloom']},{name:'Rainbud',moves:['circle','diagonal']}],
 [{name:'Shardclad',moves:['cross','diagonal']},{name:'Froststep',moves:['ring','cross']}]
]
// A phase ends when its last pip is gone. The first attack in the next
// phase must resolve before the shield falls and hits can land again.
export const phases=[
 [['circle'],['diagonal','circle'],['bloom','diagonal','cross']],
 [['ring','circle'],['diagonal','ring'],['star','ring','diagonal']],
 [['cross','circle'],['bloom','cross'],['ring','bloom','circle']],
 [['circle','ring','cross'],['bloom','diagonal','ring'],['star','bloom','ring','cross']]
]
export const guardianHealth=[9,12,12,15]
export const phaseOf=boss=>Math.min(2,Math.floor((boss.max-boss.hp)/(boss.max/3)))
export const phaseStart=boss=>boss.hp>0&&boss.hp<boss.max&&boss.hp%(boss.max/3)===0
export const petals=[[0,0],[-4.2,1.6],[4.2,-1.6]]
export function inStrike(s,pos){
 const x=pos.x-s.center.x,z=pos.z-s.center.z
 const axes=Math.min(Math.abs(x),Math.abs(z))
 const diagonal=Math.abs(Math.abs(x)-Math.abs(z))*Math.SQRT1_2
 if(s.kind==='cross')return axes<(s.width??1.25)
 if(s.kind==='diagonal')return diagonal<s.width
 if(s.kind==='star')return Math.min(axes,diagonal)<s.width
 if(s.kind==='bloom')return petals.some(([u,v])=>Math.hypot(x-u,z-v)<=s.radius)
 const range=Math.hypot(x,z)
 return range<=s.radius&&(s.kind!=='ring'||range>=2.6)
}
