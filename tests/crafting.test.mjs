import test from 'node:test'
import assert from 'node:assert/strict'
import { Inventory } from '../src/simulation/items.ts'
import { bonuses } from '../src/simulation/equipment.ts'
import { careers } from '../src/simulation/classes.ts'

function stock(jelly=10,horns=6,gold=360){
  const bag=new Inventory()
  bag.add('slime_jelly',jelly)
  bag.add('rabbit_horn',horns)
  bag.deposit(gold)
  return bag
}
const plan=(bag,level=5,career='beginner',map='silverhaven',busy=false)=>
  bag.planCraft('refinement_stone',level,career,map,busy)

test('all careers can craft, only the Craftsman family pays 10% less',()=>{
  for(const {id} of careers){
    const bag=stock()
    const tx=plan(bag,50,id)
    assert.ok(tx.commit())
    assert.equal(bag.gold,['craftsman','artisan','demolitionist'].includes(id)?198:180)
    assert.equal(bag.stones,1)
    assert.equal(bag.available('slime_jelly'),5)
    assert.equal(bag.available('rabbit_horn'),3)
  }
})

test('invalid, underlevel, field, busy, poor and locked attempts are rejected',()=>{
  const bag=stock()
  assert.equal(bag.planCraft('constructor',5,'beginner','silverhaven',false),'invalid')
  for(const n of [4,5.5,Infinity,NaN])assert.equal(plan(bag,n),'level')
  assert.equal(plan(bag,5,'beginner','meadow'),'invalid')
  assert.equal(plan(bag,5,'beginner','silverhaven',true),'invalid')
  assert.equal(plan(stock(5,3,179)),'gold')
  bag.toggle(bag.slots[1])
  const before=bag.snapshot()
  assert.equal(plan(bag),'materials')
  assert.deepEqual(bag.snapshot(),before)
})

test('capacity follows consumption and excludes locked output stacks',()=>{
  const bag=stock()
  bag.add('refinement_stone')
  bag.add('silver_ring',37)
  assert.equal(plan(bag).data.slots[2].quantity,2)
  bag.toggle(bag.slots[2])
  const before=bag.snapshot()
  assert.equal(plan(bag),'full')
  assert.deepEqual(bag.snapshot(),before)
  const exact=stock(5)
  exact.add('silver_ring',38)
  assert.ok(plan(exact).commit())
  assert.equal(exact.slots.length,40)
  assert.equal(exact.stones,1)
})

test('abandoned, replayed and stale writes never consume twice across split stacks',()=>{
  const bag=stock(1000)
  bag.turnIn('slime_jelly',995)
  const before=bag.snapshot()
  const first=plan(bag),second=plan(bag)
  assert.deepEqual(bag.snapshot(),before)
  assert.ok(second.commit())
  assert.equal(first.commit(),false)
  assert.equal(second.commit(),false)
  assert.equal(bag.available('slime_jelly'),0)
  assert.deepEqual(bag.snapshot(),second.data)
  assert.deepEqual(Inventory.restore(second.data).snapshot(),second.data)
})

test('socketed +15 XG accessory survives warehouse, crafting and duplicate save references',()=>{
  const bag=stock()
  bag.add('night_bat_wings',1,'Rare',15,'XG',2)
  const wings=bag.slots[2]
  bag.add('wolf_card',2)
  for(const i of [0,1])assert.ok(bag.planInsertion(wings,i,bag.slots[3]).commit())
  assert.ok(bag.planTransfer(wings,1,false,'silverhaven').commit())
  assert.ok(plan(bag).commit())
  const data=bag.snapshot()
  data.slots.push({...wings})
  const restored=Inventory.restore(data)
  assert.equal(restored.warehouse.length,0)
  assert.deepEqual(restored.slots.at(-1),wings)
  assert.deepEqual(bonuses({wings,head:wings}),bonuses({wings}))
  assert.equal(bonuses({wings}).flat.crit,(wings.affixes?.CRIT??0)/100+.1)
})
