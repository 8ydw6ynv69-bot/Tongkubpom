import test from 'node:test'
import assert from 'node:assert/strict'
import { Inventory } from '../src/simulation/items.ts'
import { baseStats,refinementPlan,wearer } from '../src/simulation/equipment.ts'
import { Session } from '../src/simulation/session.ts'
import { initial } from '../src/simulation/status.ts'

function setup(level,gold=15000,stones=5){
  const bag=new Inventory()
  bag.add('iron_sword',1,'Divine',level)
  bag.add('refinement_stone',stones)
  bag.deposit(gold)
  const item=bag.slots[0]
  bag.toggle(item)
  return {bag,item}
}

test('each target charges once and honors both sides of the exact chance boundary',()=>{
  const rates=[100,100,100,90,80,70,60,50,40,30,25,20,15,10,5]
  const bonus=[0,3,6,9,13,18,24,31,39,48,60,73,87,102,120,150]
  rates.forEach((rate,i)=>{
    for(const success of rate===100?[true]:[true,false]){
      const {bag,item}=setup(i)
      const original=structuredClone(item),revision=bag.revision
      const plan=refinementPlan(item)
      assert.equal(plan.before,15*(100+bonus[i])/100)
      assert.equal(plan.after,15*(100+bonus[i+1])/100)
      const level=success?i+1:i<7?i:i-1
      assert.deepEqual(bag.refine(item,()=>rate/100-(success?.00001:0)),{success,level})
      assert.equal(bag.gold,15000-(i+1)*1000)
      assert.equal(bag.stones,4-Math.floor(i/3))
      assert.equal(bag.revision,revision+1)
      assert.deepEqual(bag.slots[0],{...original,refinement:level,...(success?{}:{pity:2})})
      assert.deepEqual(Inventory.restore(bag.snapshot()).snapshot(),bag.snapshot())
    }
  })
})

test('unfunded, locked material, capped, stale and invalid requests are atomic',()=>{
  for(const {bag,item} of [setup(15),setup(7,7999),setup(7,8000,2),setup(7)]){
    if(bag.gold===15000 && item.refinement===7)bag.toggle(bag.slots[1])
    const before=bag.snapshot(),revision=bag.revision
    assert.equal(bag.refine(item,()=>assert.fail()),undefined)
    assert.deepEqual(bag.snapshot(),before)
    assert.equal(bag.revision,revision)
  }
  const {bag,item}=setup(3)
  bag.add('silver_ring')
  const before=bag.snapshot()
  for(const invalid of [{...item},bag.slots[2],bag.slots[1]])assert.equal(bag.refine(invalid),undefined)
  for(const roll of [NaN,-1,1])assert.equal(bag.refine(item,()=>roll),undefined)
  assert.deepEqual(bag.snapshot(),before)
})

test('worn refinement updates session stats, preserves options and reloads with the same identity',()=>{
  const {bag,item}=setup(14)
  const s=new Session(10,initial,bag)
  s.equipment(10,'mainHand',item,false,true)
  const atk=s.stats.atk
  assert.equal(s.refine(item,'greenleaf_meadow',false),undefined)
  assert.equal(s.refine(item,'silverhaven',true),undefined)
  assert.ok(s.refine(item,'silverhaven',false,()=>0).success)
  assert.equal(s.stats.atk,atk+4.5)
  const restored=Inventory.restore(bag.snapshot(),0,wearer(10,false,initial))
  assert.deepEqual(restored.equipped.mainHand,item)
  assert.deepEqual(new Session(10,initial,restored).stats,s.stats)
})

test('armor scales only base DEF and legacy or invalid levels remain inert',()=>{
  const bag=new Inventory()
  bag.add('leather_armor',1,'Common',15)
  const item=bag.slots[0]
  assert.deepEqual(baseStats(item),{def:12.5,maxHp:30})
  for(const refinement of [undefined,-1,1.5,'15',16]){
    const copy=Inventory.restore({slots:[{...item,refinement}]}).slots[0]
    assert.equal(copy.instance,item.instance)
    assert.equal(baseStats(copy).def,5)
  }
})

test('payment spans stacks and releases empty cells',()=>{
  const {bag,item}=setup(7)
  const data=bag.snapshot()
  data.slots[1].quantity=1
  data.slots.push({...data.slots[1],quantity:2})
  const restored=Inventory.restore(data)
  restored.refine(restored.slots[0],()=>0)
  assert.equal(restored.slots.length,1)
  assert.equal(restored.slots[0].instance,item.instance)
})

test('protected failures cap per instance, survive downgrade and reset on protected success',()=>{
  const {bag,item}=setup(7,200000,60)
  bag.add('protection_scroll',17)
  bag.add('iron_sword',1,'Divine',7)
  const other=bag.slots.at(-1)
  const session=new Session(10,initial,bag)
  for(let i=1;i<=16;i++){
    assert.deepEqual(session.refine(item,'silverhaven',false,()=>.99,true),{success:false,level:7})
    assert.equal(bag.scrolls,17-i)
    assert.equal(item.pity,Math.min(30,i*2))
    assert.equal(refinementPlan(other).pity,0)
  }
  assert.equal(bag.refine(item,()=>.8).level,6)
  const restored=Inventory.restore(bag.snapshot())
  const copy=restored.slots[0]
  assert.deepEqual(copy,item)
  assert.equal(refinementPlan(copy).chance,90)
  assert.ok(restored.refine(copy,()=>.89,true).success)
  assert.equal(restored.scrolls,0)
  assert.equal(refinementPlan(copy).pity,0)
})

test('missing or locked protection and invalid rolls never charge',()=>{
  const {bag,item}=setup(7)
  for(const state of ['missing','locked','invalid']){
    if(state==='locked')bag.add('protection_scroll')
    if(state!=='missing')bag.toggle(bag.slots.at(-1))
    const before=bag.snapshot(),revision=bag.revision
    assert.equal(bag.refine(item,()=>state==='invalid'?NaN:assert.fail(),true),undefined)
    assert.deepEqual(bag.snapshot(),before)
    assert.equal(bag.revision,revision)
  }
})

test('legacy and malformed pity default to zero and final chance cannot exceed 100',()=>{
  const {bag,item}=setup(3)
  for(const pity of [undefined,-2,1,32,'2',30]){
    const data=bag.snapshot()
    data.slots[0].pity=pity
    const copy=Inventory.restore(data).slots[0]
    assert.deepEqual(copy,pity===30?{...item,pity}:item)
    assert.equal(refinementPlan(copy).chance,pity===30?100:90)
  }
})
