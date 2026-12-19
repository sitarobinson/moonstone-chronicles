import assert from 'node:assert/strict'
import {createVillagerRig} from '../web/rigs/villager.js'
import {createBramblecapRig} from '../web/rigs/bramblecap.js'
import {createMistwingRig} from '../web/rigs/mistwing.js'
import {createSplasherRig} from '../web/rigs/splasher.js'
import {createTempleBeastRig} from '../web/rigs/templeBeast.js'

// The active scene and the view through a doorway can show the same character.
for(const build of [
 ()=>createVillagerRig({bendsKnees:true}),
 createBramblecapRig,createMistwingRig,
 ()=>createSplasherRig(true),
 ()=>createTempleBeastRig({width:1,height:1,winged:true})
]){
 const first=build(),joints=new Set()
 first.root.traverse(joint=>joints.add(joint))
 const second=build()
 second.root.traverse(joint=>assert.ok(!joints.has(joint)))
 let count=0
 first.root.traverse(()=>count++)
 assert.equal(count,joints.size,'Creating a second rig must leave the first intact')
}

const ember=createSplasherRig(true)
assert.equal(ember.tails.length,9)
assert.equal(new Set(ember.tails).size,9)
assert.equal(createSplasherRig().tails.length,0)
const flyer=createMistwingRig()
flyer.paws[0].position.y=1
assert.equal(flyer.arms[0].wrist.y,1)
assert.equal(flyer.arms[1].wrist.y,0)
console.log('Passed independent character rigs, tail pivots and flight paw tracking')
