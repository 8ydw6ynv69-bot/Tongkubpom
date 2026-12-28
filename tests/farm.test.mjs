import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults} from '../src/simulation/auto.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {maps} from '../src/simulation/maps.ts'
import {choose} from '../src/simulation/farm.ts'

const start={x:-219,y:13}
function fight(farm,options={}){
 const f=createCombat(createWalker(maps.greenleaf_meadow,start),options)
 f.auto.start({...defaults,mode:'smart',farm:{...defaults.farm,...farm}},0)
 return f
}
test('HP first, cooldown shared with manual and SP',()=>{
 let time=100
 const f=fight({useHp:true,useSp:true},{clock:()=>time})
 const bag=f.ground.bag
 bag.add('small_sp')
 bag.add('small_hp')
 f.player.hp=140
 f.player.sp=1
 f.update(.1)
 assert.equal(f.player.hp,240)
 assert.equal(bag.use(bag.slots[0],f.player,time),false)
 f.update(.4)
 assert.equal(f.auto.report.spUsed,0)
 time+=3000
 f.update(.4)
 assert.equal(f.auto.report.spUsed,1)
})
test('stationary, exclusion and waypoint travel',()=>{
 const f=fight({area:'still',exclude:['greenleaf_slime']})
 f.update(.5)
 assert.equal(f.player.target,null)
 assert.deepEqual(f.player.position,start)
 const g=fight({area:'route',points:[{x:-178,y:13}]})
 for(const s of g.slots){s.unit.hp=0;s.respawnAt=100}
 g.update(.5)
 assert.ok(g.player.position.x>start.x)
 assert.equal(fight({area:'route'}).auto.reason,'config')
})
test('first matching available skill, buff duration and mob count',()=>{
 const conditions=[{metric:'buff',above:true,value:1,skill:'cross_blade'},
  {metric:'count',above:true,value:1,skill:'rising_strike'}]
 const f=fight({conditions})
 f.update(.05)
 assert.equal(f.execution.skill.id,'rising_strike')
 assert.equal(choose(conditions,f.player,f.selected().unit,2,2,()=>true),'cross_blade')
 assert.equal(choose(conditions,f.player,f.selected().unit,2,2,id=>id!=='cross_blade'),'rising_strike')
})
