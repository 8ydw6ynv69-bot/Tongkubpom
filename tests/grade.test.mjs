import test from 'node:test'
import assert from 'node:assert/strict'
import {Inventory} from '../src/simulation/items.ts'
import {baseStats,bonuses,refinementPlan,wearer} from '../src/simulation/equipment.ts'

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

import {Session} from '../src/simulation/session.ts'
import {initial} from '../src/simulation/status.ts'

test('smith stages one grade per payment and preserves worn equipment on reload',()=>{
  const bag=new Inventory(()=>0)
  bag.add('leather_armor',1,'Rare',5,'Normal',2)
  const [item]=bag.slots
  item.pity=6
  bag.add('slime_card')
  bag.planInsertion(item,0,bag.slots[1]).commit()
  const session=new Session(10,initial,bag)
  session.equipment(10,'chest',item,false,true)
  const original=structuredClone(item)
  bag.deposit(140000)
  bag.add('grade_stone',85)
  const plan=()=>session.planGrade(item,'silverhaven',false)
  assert.equal(session.planGrade(item,'greenleaf_meadow',false),undefined)
  assert.equal(session.planGrade(item,'silverhaven',true),undefined)
  for(const [grade,gold,stones] of [['G',130000,75],['DG',100000,50],['XG',0,0]]){
    const before=bag.snapshot()
    const step=plan()
    assert.deepEqual(bag.snapshot(),before)
    assert.deepEqual(step.data.equipped.chest,{...original,grade})
    assert.ok(step.commit())
    assert.equal(step.commit(),false)
    assert.deepEqual(bag.snapshot(),step.data)
    assert.equal(bag.gold,gold)
    assert.equal(bag.gradeStones,stones)
  }
  bag.deposit(100000)
  bag.add('grade_stone',50)
  assert.equal(plan(),undefined)
  assert.deepEqual(Inventory.restore(bag.snapshot(),0,wearer(10,false,initial)).equipped.chest,{...original,grade:'XG'})
})

test('bag crafting rejects stale plans, locked gear and insufficient unlocked resources',()=>{
  const bag=new Inventory()
  bag.add('wooden_sword')
  bag.add('grade_stone',999)
  const [item,locked]=bag.slots
  locked.locked=true
  bag.add('grade_stone',9)
  bag.deposit(9999)
  const plan=()=>bag.planGrade(item)
  locked.locked=false
  assert.equal(plan(),undefined)
  locked.locked=true
  bag.deposit(1)
  assert.equal(plan(),undefined)
  locked.quantity=5
  locked.locked=false
  item.locked=true
  assert.equal(plan(),undefined)
  item.locked=false
  const stale=plan()
  bag.deposit(1)
  assert.equal(stale.commit(),false)
  assert.equal(item.grade,'Normal')
  assert.equal(bag.gradeStones,14)
  assert.ok(plan().commit())
  assert.equal(bag.gradeStones,4)
  assert.equal(item.grade,'G')
})
