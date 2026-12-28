import test from 'node:test'
import assert from 'node:assert/strict'
import {Inventory} from '../src/simulation/items.ts'
import {Session} from '../src/simulation/session.ts'
import {initial} from '../src/simulation/status.ts'

const town='silverhaven'
function move(bag,item,count,withdraw=false){
  const plan=bag.planTransfer(item,count,withdraw,town)
  assert.equal(plan.commit(),true)
  assert.equal(plan.commit(),false)
}
test('partial transfers merge only matching locks and survive reload',()=>{
  const bag=new Inventory()
  bag.add('small_hp',1005)
  move(bag,bag.slots[0],998)
  move(bag,bag.slots[1],3)
  bag.toggle(bag.slots[0])
  move(bag,bag.slots[0],1)
  assert.deepEqual(bag.warehouse.map(s=>s.quantity),[999,2,1])
  const restored=Inventory.restore(bag.snapshot())
  move(restored,restored.warehouse[0],2,true)
  assert.equal(restored.slots[0].quantity,5)
  assert.equal(restored.warehouse[2].locked,true)
})
test('full destinations allow exact merges and reject partial fits atomically',()=>{
  for(const withdraw of [false,true]){
    const stack=quantity=>({id:'small_hp',quantity,locked:false})
    const full=Array(withdraw?40:100).fill(stack(999))
    full[0]=stack(998)
    const bag=Inventory.restore({slots:withdraw?full:[stack(3)],warehouse:withdraw?[stack(3)]:full})
    const item=withdraw?bag.warehouse[0]:bag.slots[0],before=bag.snapshot()
    assert.equal(bag.planTransfer(item,2,withdraw,town),'full')
    assert.deepEqual(bag.snapshot(),before)
    move(bag,item,1,withdraw)
    assert.equal((withdraw?bag.slots:bag.warehouse)[0].quantity,999)
  }
})
test('worn, foreign, stale and invalid transfers fail without mutation',()=>{
  const bag=new Inventory()
  bag.add('iron_sword')
  const item=bag.slots[0]
  for(const n of [0,-1,1.5,NaN,2])assert.equal(bag.planTransfer(item,n,false,town),'invalid')
  assert.equal(bag.planTransfer(item,1,false,'meadow'),'invalid')
  assert.equal(bag.planTransfer({...item},1,false,town),'invalid')
  const plan=bag.planTransfer(item,1,false,town)
  new Session(10,initial,bag).equipment(10,'mainHand',item,false,true)
  assert.equal(bag.equipped.mainHand,item)
  assert.equal(plan.commit(),false)
  assert.equal(bag.planTransfer(item,1,false,town),'invalid')
})
test('gear identity, rolls, locks and pity persist once across containers',()=>{
  const bag=new Inventory()
  bag.add('iron_sword',1,'Rare',4,'XG')
  const item={...bag.slots[0],locked:true,pity:2}
  const loaded=Inventory.restore({slots:[item],warehouse:[item]})
  assert.equal(loaded.warehouse.length,0)
  move(loaded,loaded.slots[0],1)
  const restored=Inventory.restore(loaded.snapshot())
  move(restored,restored.warehouse[0],1,true)
  assert.deepEqual(restored.slots,[item])
})
