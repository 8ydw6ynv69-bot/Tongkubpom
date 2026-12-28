import test from 'node:test'
import assert from 'node:assert/strict'
import { Inventory } from '../src/simulation/items.ts'
import { offer } from '../src/simulation/shop.ts'
import { Session } from '../src/simulation/session.ts'
import { initial } from '../src/simulation/status.ts'
const town='silverhaven'

test('catalog, partial sale and save round trip',()=>{
  const bag=new Inventory()
  bag.deposit(10860)
  for(const id of ['small_hp','small_sp','refinement_stone','protection_scroll'])
    assert.equal(bag.buy(id,2,town),'ok')
  assert.equal(bag.gold,0)
  const scroll=bag.slots[3]
  assert.equal(bag.sell(scroll,1,town),'ok')
  assert.equal(bag.gold,2500)
  assert.equal(scroll.quantity,1)
  assert.deepEqual(Inventory.restore(bag.snapshot()).snapshot(),bag.snapshot())
})

test('rejected commands preserve wallet, stacks and revision even with partial room',()=>{
  const bag=new Inventory()
  bag.deposit(500)
  bag.add('small_hp',998)
  bag.add('silver_ring',39)
  const before=bag.snapshot(),revision=bag.revision,hp=bag.slots[0]
  for(const q of [0,-1,NaN,Infinity,1.5,'2',Number.MAX_SAFE_INTEGER]){
    assert.notEqual(bag.buy('small_hp',q,town),'ok')
    assert.notEqual(bag.sell(hp,q,town),'ok')
  }
  assert.equal(bag.buy('iron_sword',1,town),'invalid')
  assert.equal(bag.buy('small_hp',1,'greenleaf_meadow'),'invalid')
  assert.equal(bag.sell(hp,1,'greenleaf_meadow'),'invalid')
  assert.equal(bag.buy('protection_scroll',1,town),'funds')
  assert.equal(bag.buy('small_hp',2,town),'full')
  assert.equal(bag.sell(hp,999,town),'invalid')
  assert.equal(bag.sell({...hp},1,town),'invalid')
  assert.deepEqual(bag.snapshot(),before)
  assert.equal(bag.revision,revision)
  assert.equal(bag.buy('small_hp',1,town),'ok')
  assert.equal(hp.quantity,999)
})

test('rare or refined gear needs confirmation and ownership is checked again',()=>{
  const bag=new Inventory()
  bag.add('iron_sword',1,'Rare')
  bag.add('iron_sword',1,'Common',2)
  const [rare,plus]=bag.slots
  assert.equal(offer(rare).price,240)
  assert.equal(offer(plus).price,110)
  for(const item of bag.slots)assert.equal(bag.sell(item,1,town),'confirm')
  bag.toggle(rare)
  assert.equal(bag.sell(rare,1,town,true),'invalid')
  new Session(10,initial,bag).equipment(10,'mainHand',plus,false,true)
  assert.equal(bag.equipped.mainHand,plus)
  assert.equal(bag.sell(plus,1,town,true),'invalid')
  bag.toggle(rare)
  assert.equal(bag.sell(rare,1,town,true),'ok')
  assert.equal(bag.sell(rare,1,town,true),'invalid')
  assert.equal(bag.gold,240)
})

test('wallet overflow leaves loot untouched',()=>{
  const bag=new Inventory()
  bag.deposit(Number.MAX_SAFE_INTEGER)
  bag.add('wolf_fang')
  const before=bag.snapshot()
  assert.equal(bag.sell(bag.slots[0],1,town),'overflow')
  assert.deepEqual(bag.snapshot(),before)
})
