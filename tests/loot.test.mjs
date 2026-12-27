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
    assert.deepEqual(rollDrops(type,()=>.999999),{gold:table.gold[1],drops:[]})
    for(const [id,chance] of table.rolls){
      let count=0
      const result=rollDrops(type,()=>{count++;return chance})
      assert.equal(count,7)
      assert.ok(!result.drops.includes(id))
      assert.ok(rollDrops(type,()=>chance-.000001).drops.includes(id))
    }
  }
})
test('confirmed lethal hit at both caps creates exactly one valid pile',()=>{
  const p=Progression.restore({level:10,total:maxTotal,exp:0},{classId:'warrior',total:jobMaximum,ranks:free})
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
  assert.equal(g.bag.slots.length,6)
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
  assert.equal(p.drops.length,5)
  assert.deepEqual(g.collect(p,f.player),{gold:0,items:[],full:true})
  assert.equal(g.bag.gold,5)
  assert.equal(g.bag.slots[0].quantity,2)
})
