import test from 'node:test'
import assert from 'node:assert/strict'
import {Session} from '../src/simulation/session.ts'
import {Inventory} from '../src/simulation/items.ts'
import {Pets,rules} from '../src/simulation/pets.ts'
import {defaults} from '../src/simulation/auto.ts'
import {maps} from '../src/simulation/maps.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {validateSave,characterSave} from '../src/persistence.ts'
import {Progression} from '../src/simulation/progression.ts'

function setup(){
  const bag=new Inventory()
  const session=new Session(1,undefined,bag)
  const pets=session.pets
  assert.ok(pets.hatch('mist-1'))
  return {pets,session,bag}
}

test('unique hatches, switch, unequip and hunger restore the same base stats',()=>{
  const {pets,session,bag}=setup()
  assert.equal(pets.hatch('mist-1'),false)
  assert.ok(pets.hatch('mist-2'))
  assert.equal(session.stats.def,11)
  pets.equip('mist-1')
  session.advance(70*rules.secondsPerPoint)
  assert.equal(pets.active.hunger,0)
  assert.equal(session.player.stats.def,10)
  assert.equal(pets.list[1].hunger,70)
  bag.add('slime_jelly',2)
  bag.slots[0].locked=true
  assert.equal(pets.feed(bag,'slime_jelly'),false)
  bag.slots[0].locked=false
  assert.ok(pets.feed(bag,'slime_jelly'))
  assert.equal(session.stats.def,11)
  assert.equal(pets.active.hunger,40)
  pets.equip(null)
  assert.equal(session.stats.def,10)
  assert.equal(bag.available('slime_jelly'),1)
})

for(const [to,item,stat] of [['sun','rabbit_horn','atk'],['moon','wolf_fang','matk']]){
  test('branch '+to+' checks level, growth, materials and stale confirmation',()=>{
    const {pets,bag,session}=setup()
    const {id,name}=pets.active
    bag.add('slime_jelly',3)
    assert.equal(pets.evolve(bag,id,'sprig'),false)
    for(let i=0;i<4;i++)pets.killed()
    assert.equal(pets.evolve(bag,id,'sprig'),false)
    assert.ok(pets.feed(bag,'slime_jelly'))
    assert.equal(pets.feed(bag,'slime_jelly'),false)
    assert.ok(pets.evolve(bag,id,'sprig'))
    assert.equal(session.stats.def,12)
    for(let i=0;i<20;i++)pets.killed()
    assert.equal(pets.active.level,4)
    bag.add(item,4)
    for(let i=0;i<2;i++){
      session.advance(300)
      assert.ok(pets.feed(bag,item))
    }
    assert.equal(pets.evolve(bag,id,to),false)
    assert.equal(bag.available(item),2)
    bag.add(item,4)
    const base=session.stats[stat]
    assert.ok(pets.evolve(bag,id,to))
    assert.equal(pets.evolve(bag,id,to),false)
    assert.equal(session.stats[stat],base+2)
    assert.equal(bag.available(item),3)
    const restored=new Pets(pets.snapshot())
    assert.deepEqual(restored.active,{...pets.active,id,name,kind:to})
  })
}

test('live AUTO consumes preferred surplus once and credits real kills',()=>{
  const {pets,bag,session}=setup()
  bag.add('rabbit_horn',3)
  pets.configure({enabled:true,threshold:99,reserve:2,food:'rabbit_horn'})
  session.advance(1)
  assert.equal(bag.available('rabbit_horn'),3)
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-219,y:13}),{session,random:()=>.9})
  f.auto.start(defaults,session.time)
  for(let i=0;i<600;i++)f.update(1/60)
  assert.equal(f.auto.report.feeds,1)
  assert.deepEqual(f.auto.report.foodUsed,{rabbit_horn:1})
  assert.equal(bag.available('rabbit_horn'),2)
  assert.ok(f.auto.report.kills>0)
  assert.ok(pets.active.level>1||pets.active.exp>0)
  f.leave()
  assert.equal(session.stats.def,11)
})

test('v7 migration, reload and defeat preserve identity, inventory and elapsed play only',()=>{
  const old=validateSave({version:7,map:'silverhaven',position:maps.silverhaven.spawn,zoom:1})
  const bag=new Inventory()
  bag.add('slime_jelly',2)
  const s=new Session(1,undefined,bag,old.pets)
  s.pets.hatch('mist-2')
  s.pets.feed(bag,'slime_jelly')
  s.advance(9)
  s.pets.configure({enabled:true,threshold:12,reserve:1,food:'wolf_fang'})
  const save=characterSave({...old,pets:s.pets.snapshot()},defaults,new Progression(),undefined,bag)
  save.pets.eggs.push('mist-2')
  save.pets.pets.push(save.pets.pets[0])
  const loaded=validateSave(JSON.parse(JSON.stringify(save)))
  const next=new Session(1,undefined,Inventory.restore(loaded.inventory),loaded.pets)
  assert.deepEqual(next.pets.snapshot(),s.pets.snapshot())
  assert.equal(loaded.inventory.slots[0].quantity,1)
  next.player.hp=0
  next.advance(5000)
  const revived=new Session(1,undefined,bag,next.pets.snapshot())
  assert.deepEqual(revived.pets.snapshot(),s.pets.snapshot())
  assert.equal(revived.stats.def,11)
})
