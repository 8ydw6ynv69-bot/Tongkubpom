import test from 'node:test'
import assert from 'node:assert/strict'
import {Inventory} from '../src/simulation/items.ts'
import {baseStats,bonuses,refinementPlan} from '../src/simulation/equipment.ts'

test('grade adds to refinement on base ATK and DEF only',()=>{
  for(const [grade,percent] of Object.entries({Normal:0,G:10,DG:20,XG:35})){
    const mainHand={id:'iron_sword',instance:'a',grade,refinement:5,affixes:{ATK:3}}
    const chest={id:'leather_armor',instance:'b',grade,refinement:5,affixes:{DEF:2}}
    const {flat}=bonuses({mainHand,chest})
    assert.equal(flat.atk,15*(118+percent)/100+3)
    assert.equal(flat.def,5*(118+percent)/100+2)
    assert.equal(flat.maxHp,30)
    assert.equal(refinementPlan(mainHand).after,15*(124+percent)/100)
    assert.deepEqual(baseStats({id:'silver_ring',grade}),{})
  }
})

test('legacy and malformed grades default safely and invalid grants are atomic',()=>{
  const bag=new Inventory()
  bag.add('silver_ring',2)
  const save=bag.snapshot()
  assert.equal(save.slots[0].grade,'Normal')
  delete save.slots[0].grade
  save.slots[1].grade='constructor'
  const restored=Inventory.restore(save)
  assert.deepEqual(restored.slots,bag.slots)
  assert.equal(restored.add('silver_ring',1,'Rare',0,'bad'),0)
  assert.equal(restored.add('small_hp',1,undefined,0,'G'),0)
  assert.deepEqual(restored.slots,bag.slots)
})
