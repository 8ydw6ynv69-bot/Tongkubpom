import test from 'node:test'
import assert from 'node:assert/strict'
import { QuestBook,quests } from '../src/simulation/quests.ts'
import { Inventory } from '../src/simulation/items.ts'
import { Progression,maxTotal } from '../src/simulation/progression.ts'
import { maps,fields } from '../src/simulation/maps.ts'
import { createWalker } from '../src/simulation/navigation.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { defaults } from '../src/simulation/auto.ts'
import { validateSave,characterSave } from '../src/persistence.ts'
const town='silverhaven'
test('level, field, acceptance and active kill tracking at cap survive v7 reload',()=>{
  const p=new Progression(),book=new QuestBook(),q=quests[0]
  assert.equal(book.accept(quests.at(-1).id,town,p),false)
  assert.equal(book.accept(q.id,fields[0],p),false)
  p.grant(maxTotal)
  assert.ok(book.accept(q.id,town,p))
  assert.equal(book.accept(q.id,town,p),false)
  book.killed(fields[1],q.target)
  assert.equal(book.status(q),0)
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-219,y:13}),{quests:book,progression:p})
  f.slots[1].unit.hp=1
  assert.ok(f.auto.start(defaults,0))
  f.update(.4)
  const saved=validateSave({...characterSave(validateSave(null),defaults,p),journal:book.snapshot()})
  assert.equal(new QuestBook(saved.journal).status(q),1)
  assert.equal(new QuestBook({version:1,entries:{first_hunt:77}}).status(q),undefined)
})
test('every field supports collection and boss turn-ins, staged claims are single use',()=>{
  const p=new Progression(),book=new QuestBook(),bag=new Inventory()
  p.grant(maxTotal)
  for(const q of quests){
    assert.ok(book.accept(q.id,town,p))
    assert.equal(book.plan(q.id,town,p,bag),undefined)
    for(let i=0;i<q.kills;i++)book.killed(q.field,q.target)
    if(q.material){
      assert.equal(book.plan(q.id,town,p,bag),undefined)
      bag.add(q.material,q.quantity)
    }
    const plan=book.plan(q.id,town,p,bag),duplicate=book.plan(q.id,town,p,bag)
    assert.equal(plan.inventory.gold,bag.gold+q.gold)
    assert.ok(plan.commit())
    assert.equal(duplicate.commit(),false)
    assert.equal(book.collected(q,bag),0)
    assert.equal(new QuestBook(book.snapshot()).plan(q.id,town,p,bag),undefined)
  }
})
test('full bag, discarded write and stale inventory leave rewards untouched',()=>{
  const p=new Progression(),book=new QuestBook(),q=quests[0],bag=new Inventory()
  book.accept(q.id,town,p)
  for(let i=0;i<3;i++)book.killed(q.field,q.target)
  const plan=book.plan(q.id,town,p,bag)
  assert.equal(plan.progression.total,80)
  assert.equal(p.total+bag.gold,0)
  bag.add('wooden_sword',40)
  assert.equal(plan.commit(),false)
  assert.equal(book.plan(q.id,town,p,bag),undefined)
  assert.equal(p.total+bag.gold,0)
  const empty=new Inventory()
  assert.ok(book.plan(q.id,town,p,empty).commit())
  assert.deepEqual([empty.gold,p.total,empty.slots[0].id],[60,80,'small_hp'])
})
test('locked materials cannot pay the guild',()=>{
  const p=new Progression(),book=new QuestBook(),q=quests[1],bag=new Inventory()
  p.grant(500)
  assert.ok(book.accept(q.id,town,p))
  for(let i=0;i<q.kills;i++)book.killed(q.field,q.target)
  bag.add(q.material,2,undefined,0,'Normal',undefined,{lock:true})
  assert.equal(book.plan(q.id,town,p,bag),undefined)
  assert.equal(bag.slots[0].quantity,2)
})
