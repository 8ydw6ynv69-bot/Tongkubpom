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

import {townPlan,supplyDefaults,accepts} from '../src/simulation/supply.ts'
import {Inventory} from '../src/simulation/items.ts'
test('pickup filters leave rejected loot for manual collection and lock rare rolls',()=>{
 const f=fight({})
 const s={...supplyDefaults,lock:true,grade:'G',refine:2,affix:'ATK'}
 const d={id:'iron_sword',rarity:'Rare',grade:'G',refinement:2,affixes:{ATK:2,STR:1}}
 for(const patch of [{grade:'Normal'},{refinement:1},{affixes:{}},{id:'iron_sword',rarity:'Common'}])
   assert.equal(accepts({...s,rarity:'Rare'},{...d,...patch}),false)
 const pile={id:1,position:start,drops:[d,{id:'wooden_sword'}],gold:1}
 f.ground.piles.set(1,pile)
 assert.deepEqual(f.ground.collect(pile,f.player,s).items,['iron_sword'])
 assert.ok(f.ground.bag.slots[0].locked)
 assert.equal(pile.drops.length,1)
 assert.deepEqual(f.ground.collect(pile,f.player).items,['wooden_sword'])
})
test('town stages stock, sell and storage atomically within a session budget',()=>{
 const bag=new Inventory()
 bag.deposit(1000)
 bag.add('slime_jelly',5)
 bag.add('wolf_fang')
 bag.slots[1].locked=true
 bag.add('iron_sword',1,'Rare')
 const before=bag.snapshot()
 const s={...supplyDefaults,low:true,sell:true,store:true}
 assert.equal(supplyDefaults.sell,false)
 assert.equal(townPlan(bag,s,101,'silverhaven'),'budget')
 const plan=townPlan(bag,s,100,'silverhaven')
 assert.deepEqual(bag.snapshot(),before)
 assert.equal(plan.cost,900)
 assert.equal(plan.net,-885)
 assert.ok(plan.commit())
 assert.equal(plan.commit(),false)
 assert.equal(bag.warehouse[0].id,'iron_sword')
 assert.equal(bag.slots[0].id,'wolf_fang')
 assert.deepEqual(bag.snapshot(),plan.data)
})
test('low stock requests safe town and keeps session counters on return',()=>{
 const f=fight({})
 f.auto.stop('off')
 const settings={...defaults,supply:{...supplyDefaults,low:true}}
 f.auto.start(settings,0)
 f.update(.5)
 assert.ok(f.auto.trip)
 const trip=f.auto.trip
 f.auto.stop('town')
 f.auto.report.spent=900
 f.auto.start(settings,f.time,trip)
 assert.equal(f.auto.report.spent,900)
 f.auto.stop('pause')
 assert.equal(f.auto.trip,undefined)
})
