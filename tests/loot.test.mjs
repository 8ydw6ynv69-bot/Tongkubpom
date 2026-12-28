import test from 'node:test'
import assert from 'node:assert/strict'
import { Inventory,rollDrops,tables } from '../src/simulation/items.ts'
import { Ground } from '../src/simulation/loot.ts'
import { actor } from '../src/simulation/entities.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { createWalker } from '../src/simulation/navigation.ts'
import { maps } from '../src/simulation/maps.ts'
import { canStand } from '../src/simulation/movement.ts'
import { Progression,maxTotal } from '../src/simulation/progression.ts'
import { jobMaximum,free } from '../src/simulation/jobs.ts'

const start={x:-219,y:13}
function setup(options={},pos=start,plan){
  return createCombat(createWalker(maps.greenleaf_meadow,pos,88,plan),{random:()=>.9,dropRandom:()=>0,...options})
}
function pileAt(g,point=start,random=()=>0){
  const v=actor('mob','greenleaf_slime',point)
  v.hp=0
  g.drop(v,random)
  return [...g.piles.values()].at(-1)
}
test('gold endpoints and independent rolls, including exact probability boundaries',()=>{
  for(const [type,table] of Object.entries(tables)){
    assert.deepEqual(rollDrops(type,()=>0),{gold:table.gold[0],drops:table.rolls.map(([id])=>id)})
    assert.deepEqual(rollDrops(type,()=>.999999),{gold:table.gold[1],drops:table.rolls.filter(([,chance])=>chance===1).map(([id])=>id)})
    for(const [id,chance] of table.rolls){
      let count=0
      const result=rollDrops(type,()=>{count++;return chance})
      assert.equal(count,table.rolls.length+1)
      assert.ok(!result.drops.includes(id))
      assert.ok(rollDrops(type,()=>chance-.000001).drops.includes(id))
    }
  }
})
test('confirmed lethal hit at both caps creates exactly one valid pile',()=>{
  const p=Progression.restore({level:60,total:maxTotal,exp:0},{classId:'warrior',total:jobMaximum,ranks:free})
  const f=setup({progression:p})
  const v=f.slots[1].unit
  v.hp=1
  f.command({kind:'select',id:v.id})
  f.command({kind:'attack'})
  f.update(.4)
  assert.equal(f.ground.piles.size,1)
  assert.ok(canStand(f.ground.piles.get(1).position,maps.greenleaf_meadow))
  const fail=()=>assert.fail('duplicate or unattributed reward')
  p.reward(f.player,v,fail)
  p.reward(v,f.player,fail)
  p.reward(f.player,f.slots[0].unit,fail)
  assert.equal(f.ground.bag.gold,0)
})
test('approach and repeated pickup commands deliver once, expired drops cannot be collected',()=>{
  const f=setup(),g=f.ground
  const p=pileAt(g,{x:-165,y:13})
  assert.equal(g.collect(p,f.player),undefined)
  for(let i=0;i<2;i++)assert.ok(f.command({kind:'pickup',id:p.id}))
  f.update(.5)
  assert.equal(g.bag.gold,5)
  assert.equal(g.bag.slots.length,9)
  assert.equal(g.collect(p,f.player),undefined)
  assert.ok(!f.command({kind:'pickup',id:p.id}))
  const q=pileAt(g)
  g.advance(59.99)
  assert.ok(g.piles.has(q.id))
  g.advance(.01)
  assert.equal(g.piles.size,0)
})
test('stack overflow, wallet safety, individual gear and stable locks through sort',()=>{
  const b=new Inventory()
  assert.equal(b.add('small_sp',1001),1001)
  assert.deepEqual(b.slots.map(s=>s.quantity),[999,2])
  assert.equal(b.add('iron_sword',42),38)
  assert.equal(new Set(b.slots.slice(2).map(s=>s.instance)).size,38)
  assert.equal(b.add('small_sp',1000),997)
  assert.equal(b.add('wolf_fang'),0)
  const sword=b.slots[2]
  b.toggle(sword)
  b.sort()
  assert.ok(b.slots.includes(sword) && sword.locked)
  assert.ok(b.deposit(Number.MAX_SAFE_INTEGER))
  assert.ok(!b.deposit(1) && !b.deposit(-1))
})
test('full bag leaves only rejected drops and never repeats wallet credit',()=>{
  const f=setup(),g=f.ground
  g.bag.add('slime_jelly')
  g.bag.add('iron_sword',39)
  const p=pileAt(g)
  assert.deepEqual(g.collect(p,f.player),{gold:5,items:['slime_jelly'],full:true})
  assert.equal(p.drops.length,8)
  assert.deepEqual(g.collect(p,f.player),{gold:0,items:[],full:true})
  assert.equal(g.bag.gold,5)
  assert.equal(g.bag.slots[0].quantity,2)
})

import { defaults } from '../src/simulation/auto.ts'
import { characterSave,validateSave } from '../src/persistence.ts'
test('manual potions share cooldown, clamp and reject full, dead, stale or locked uses',()=>{
  const b=new Inventory(),hero=actor('hero','player',start)
  b.add('small_hp',2)
  b.add('small_sp')
  const [hp,sp]=b.slots
  assert.ok(!b.use(hp,hero,0))
  hero.hp=120
  hero.sp=91
  b.toggle(hp)
  assert.ok(!b.use(hp,hero,0))
  b.toggle(hp)
  assert.ok(b.use(hp,hero,0))
  assert.equal(hero.hp,220)
  assert.equal(hp.quantity,1)
  assert.ok(!b.use(sp,hero,2999))
  assert.ok(b.use(sp,hero,3000))
  assert.equal(hero.sp,100)
  hero.sp=10
  assert.ok(!b.use(sp,hero,6000))
  assert.ok(b.use(hp,hero,6000))
  assert.equal(hero.hp,300)
  b.add('small_hp')
  hero.hp=0
  assert.ok(!b.use(b.slots[0],hero,9000))
})
test('v5 migration preserves progression and v6 snapshots wallet, locks and gear together',()=>{
  const p=Progression.restore({level:60,total:maxTotal,exp:0},{classId:'warrior',total:390,ranks:free})
  const legacy={version:5,map:'greenleaf_meadow',position:start,zoom:1.4,progression:p.snapshot(),job:p.job.snapshot(),
    attributes:{STR:2,VIT:1,WIS:1,AGI:1,LUK:1,INT:1},characterId:'hero',auto:{...defaults}}
  delete legacy.auto.loot
  const old=validateSave(legacy)
  assert.equal(old.auto.loot,false)
  const bag=Inventory.restore(old.inventory)
  assert.equal(bag.gold,0)
  const g=new Ground(bag)
  g.collect(pileAt(g),actor('hero','player',start))
  bag.toggle(bag.slots[0])
  const saved=characterSave(old,old.auto,p,old.attributes,bag)
  assert.equal(saved.version,7)
  assert.deepEqual(validateSave(saved),saved)
  bag.deposit(5)
  bag.toggle(bag.slots[0])
  assert.equal(saved.inventory.gold,5)
  assert.equal(saved.inventory.slots[0].locked,true)
  assert.equal(saved.characterId,'hero')
  assert.deepEqual(saved.job,legacy.job)
  const reload=new Ground(Inventory.restore(saved.inventory))
  assert.equal(reload.piles.size,0)
  assert.deepEqual(reload.bag.snapshot(),saved.inventory)
  const gear=bag.slots.find(s=>s.instance)
  const bad={...saved,inventory:{gold:-2,slots:[gear,gear,{...gear,quantity:2},{id:'bad'},null]}}
  assert.deepEqual(validateSave(bad).inventory,{gold:0,slots:[gear],readyAt:0})
})
const loot={...defaults,types:['horn_rabbit'],loot:true,radius:5}
test('auto loot obeys radius and stop threshold and reports only accepted items',()=>{
  const f=setup(), g=f.ground
  const outside=pileAt(g,{x:-150,y:13})
  let rolls=0
  pileAt(g,{x:-185,y:13},()=>++rolls===15?.8:0)
  assert.ok(f.auto.start(loot,0))
  f.update(.5)
  assert.equal(g.piles.size,1)
  assert.ok(g.piles.has(outside.id))
  assert.equal(f.auto.report.gold,5)
  assert.equal(f.auto.report.quantities.small_hp,1)
  assert.deepEqual(f.auto.report.rare,['silver_ring'])
  pileAt(g)
  f.player.hp=90
  f.update(.5)
  assert.equal(f.auto.reason,'low')
  assert.equal(g.bag.gold,5)
})
test('blocked auto routes back off, manual intervention cancels approach, full piles stay',()=>{
  let calls=0
  const f=setup({},start,()=>{calls++;return null})
  pileAt(f.ground,{x:-175,y:13})
  f.auto.start(loot,0)
  for(let i=0;i<10;i++)f.update(.5)
  assert.equal(calls,1)
  const h=setup()
  pileAt(h.ground,{x:-170,y:13})
  h.auto.start(loot,0)
  h.update(.05)
  h.update(.5,{x:0,y:1})
  assert.equal(h.auto.running,false)
  assert.equal(h.ground.bag.gold,0)
  const k=setup()
  k.ground.bag.add('iron_sword',40)
  pileAt(k.ground)
  k.auto.start(loot,0)
  for(let i=0;i<4;i++)k.update(.5)
  assert.equal(k.receipts.length,1)
  assert.equal(k.auto.report.gold,5)
  assert.deepEqual(k.auto.report.quantities,{})
  assert.deepEqual(k.auto.report.rare,[])
})
test('auto loot defaults off, manual pickup overrides auto without report credit',()=>{
  const f=setup()
  const pile=pileAt(f.ground)
  f.auto.start(defaults,0)
  f.update(.1)
  assert.equal(f.ground.bag.gold,0)
  f.command({kind:'pickup',id:pile.id})
  f.update(.1)
  assert.equal(f.ground.bag.gold,5)
  assert.equal(f.auto.report.gold,0)
  assert.equal(f.auto.running,false)
})
test('new gold at the same position remains reachable without revisiting rejected gear',()=>{
  const f=setup(),g=f.ground
  g.bag.add('leather_armor',40)
  const first=pileAt(g)
  f.auto.start(loot,0)
  f.update(.4)
  const second=pileAt(g)
  assert.equal(g.near(start,22),second)
  f.update(.5)
  f.update(.5)
  assert.ok(g.piles.has(first.id))
  assert.equal(f.receipts.length,2)
  assert.equal(f.auto.report.gold,10)
})
test('aggro interrupts an automatic pickup route before collection',()=>{
  const f=setup()
  pileAt(f.ground,{x:-175,y:13})
  f.auto.start(loot,0)
  f.update(.05)
  const s=f.slots[1]
  s.unit.target=f.player.id
  s.thinkAt=100
  f.update(.5)
  assert.equal(f.ground.bag.gold,0)
  assert.equal(f.ground.piles.size,1)
})
