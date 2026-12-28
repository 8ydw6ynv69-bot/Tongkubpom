import test from 'node:test'
import assert from 'node:assert/strict'
import { Inventory } from '../src/simulation/items.ts'
import { Session } from '../src/simulation/session.ts'
import { initial,remaining } from '../src/simulation/status.ts'
import { places,gear,checkGear,checkLoadout,wearer } from '../src/simulation/equipment.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { createWalker } from '../src/simulation/navigation.ts'
import { maps } from '../src/simulation/maps.ts'
import { Progression,maxTotal } from '../src/simulation/progression.ts'
import { jobMaximum,free } from '../src/simulation/jobs.ts'
import { defaults } from '../src/simulation/auto.ts'
import { damage } from '../src/simulation/entities.ts'

function setup(level=10){
  const b=new Inventory(()=>0), s=new Session(level,initial,b)
  function add(id){assert.equal(b.add(id),1);return b.slots.at(-1)}
  const move=(place,item,busy=false)=>s.equipment(level,place,item,busy,true)
  return {b,s,add,move}
}
test('ten positions, level, class, weapon, attributes and slot validation',()=>{
  assert.equal(places.length,10)
  const {b,move,add}=setup(1)
  const blade=add('iron_sword')
  assert.equal(move('mainHand',blade),'level')
  assert.equal(move('chest',blade),'slot')
  assert.equal(move('chest',add('leather_armor')),'level')
  assert.equal(move('head',add('small_hp')),'invalid')
  assert.equal(b.slots.length,3)
  const who=wearer(10,false,initial)
  assert.equal(checkGear(gear.iron_sword,'mainHand',{...who,classId:'mage'}),'job')
  assert.equal(checkGear(gear.iron_sword,'mainHand',{...who,weapons:[]}),'weapon')
  assert.equal(checkGear({...gear.iron_sword,requires:{STR:5}},'mainHand',who),'stats')
  assert.equal(checkGear(gear.iron_sword,'mainHand',wearer(5,true,initial)),undefined)
})
test('two-handed main conflicts with off hand, duplicate instances are invalid',()=>{
  const {add}=setup()
  const mainHand=add('iron_sword'),offHand=add('wooden_sword')
  const who=wearer(10,true,initial)
  const ring=add('silver_ring')
  assert.equal(checkLoadout({ring1:ring,ring2:ring},who),'duplicate')
  const old=gear.iron_sword
  try{
    gear.iron_sword={...old,hands:2}
    assert.equal(checkLoadout({mainHand},who),undefined)
    assert.equal(checkLoadout({mainHand,offHand},who),'hands')
    assert.equal(checkGear({...old,hands:2,slots:['offHand']},'offHand',who),'hands')
  } finally {gear.iron_sword=old}
})
test('full inventory swaps in place and failed unequip leaves locked gear untouched',()=>{
  const {b,s,move,add}=setup()
  const wood=add('wooden_sword'), iron=add('iron_sword')
  b.toggle(wood)
  assert.equal(typeof move('mainHand',wood),'object')
  assert.equal(s.stats.atk,35)
  assert.equal(move('mainHand',wood),'invalid')
  b.add('small_hp',999*39)
  assert.equal(move('mainHand',null),'full')
  assert.equal(b.equipped.mainHand,wood)
  assert.equal(typeof move('mainHand',iron),'object')
  assert.equal(b.slots.length,40)
  assert.equal(b.slots[0],wood)
  assert.equal(b.slots[0].locked,true)
  assert.equal(b.equipped.mainHand,iron)
  assert.equal(s.stats.atk,45)
  assert.equal(move('mainHand',wood,true),'busy')
  assert.equal(b.equipped.mainHand,iron)
})
test('separate rings add LUK without consuming points or compounding on recalculation',()=>{
  const {s,b,add,move}=setup()
  const a=add('silver_ring'),c=add('silver_ring')
  move('ring1',a)
  assert.equal(move('ring2',a),'invalid')
  move('ring2',c)
  assert.equal(s.stats.crit,.062)
  assert.equal(s.stats.flee,8)
  assert.equal(remaining(10,s.attributes),27)
  assert.ok(s.allocate(10,{...initial,LUK:2},false))
  assert.equal(s.stats.crit,.065)
  move('ring1',null)
  assert.equal(s.stats.crit,.059)
  assert.deepEqual(b.slots,[a])
})
test('HP and SP clamp without healing, including repeated swaps',()=>{
  const {s,add,move}=setup()
  const p=s.player,coat=add('leather_armor'),old=gear.leather_armor
  try{
    gear.leather_armor={...old,flat:{...old.flat,maxSp:20}}
    p.hp=121;p.sp=50
    move('chest',coat)
    assert.deepEqual([p.hp,p.sp,s.stats.maxHp,s.stats.maxSp,s.stats.def],[121,50,330,120,15])
    p.hp=325;p.sp=110
    move('chest',null)
    move('chest',coat)
    assert.deepEqual([p.hp,p.sp],[300,100])
    s.hostile()
    assert.equal(move('chest',null),'busy')
  }finally{gear.leather_armor=old}
})
test('flat ATK precedes mastery and is applied in both combat modes',()=>{
  for(const auto of [false,true]){
    const {s,b,move,add}=setup()
    const p=Progression.restore({level:10,total:maxTotal,exp:0},{classId:'warrior',total:jobMaximum,ranks:{...free,sword_mastery:5}})
    s.bindJob(p.job)
    move('mainHand',add('iron_sword'))
    const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-219,y:13}),{session:s,progression:p,random:()=>.9})
    assert.equal(f.player.stats.atk,51.75)
    if(auto)f.auto.start(defaults,0)
    else {
      f.command({kind:'select',id:f.slots[1].unit.id})
      f.command({kind:'attack'})
    }
    assert.equal(move('mainHand',null,f.statusLocked),'busy')
    f.update(.4)
    assert.equal(f.events.find(e=>e.kind==='impact').amount,damage(51.75,5))
    assert.equal(b.equipped.mainHand.id,'iron_sword')
  }
})

import { characterSave,validateSave } from '../src/persistence.ts'
const record={version:6,map:'silverhaven',position:maps.silverhaven.spawn,zoom:1.1,
  attributes:{...initial,STR:8},characterId:'hero',auto:{...defaults,skills:['quick_slash']},
  job:{classId:'warrior',total:jobMaximum,ranks:{...free,sword_mastery:5}},
  progression:{level:10,exp:0,total:maxTotal}}
test('v6 begins empty, v7 round trip preserves ownership, locks, class, wallet and progression',()=>{
  const {b,add,move}=setup()
  b.deposit(51)
  const ring=add('silver_ring'), blade=add('iron_sword')
  b.toggle(ring)
  const old=validateSave({...record,inventory:b.snapshot()})
  assert.deepEqual(old,{...record,inventory:b.snapshot()})
  const p=Progression.restore(old.progression,old.job)
  move('ring2',ring)
  move('mainHand',blade)
  const saved=characterSave(old,old.auto,p,old.attributes,b)
  assert.equal(saved.version,7)
  assert.deepEqual(validateSave(saved),saved)
  assert.deepEqual(saved.inventory.slots,[])
  assert.equal(saved.inventory.equipped.ring2.locked,true)
  const restored=Inventory.restore(saved.inventory,Date.now(),wearer(10,true,old.attributes))
  const s=new Session(10,old.attributes,restored)
  s.bindJob(p.job)
  assert.equal(restored.gold,51)
  assert.equal(restored.equipped.mainHand.instance,blade.instance)
  assert.equal(s.stats.atk,76.13)
  assert.equal(s.stats.crit,.056)
  assert.equal(p.job.ranks.sword_mastery,5)
})
test('duplicate and wrong placements recover once, including a full inventory',()=>{
  const {b,add}=setup()
  const ring=add('silver_ring')
  b.add('small_hp',39*999)
  const other=setup()
  const armor=other.add('leather_armor')
  const bad={...record,version:7,inventory:{...b.snapshot(),equipped:{ring1:ring,ring2:ring,boots:armor}}}
  const fixed=validateSave(bad)
  assert.deepEqual(fixed.inventory.slots,b.slots)
  assert.deepEqual(fixed.inventory.recovery,[armor])
  assert.equal(fixed.inventory.equipped,undefined)
  assert.deepEqual(validateSave(fixed),fixed)
  const restored=Inventory.restore(fixed.inventory)
  const s=new Session(10,initial,restored)
  s.equipment(10,'ring1',restored.slots[0],false,true)
  assert.equal(restored.pending,0)
  assert.equal(restored.slots.length,40)
  assert.equal(restored.slots.at(-1).instance,armor.instance)
  assert.equal(restored.equipped.ring1.instance,ring.instance)
})
test('underlevel equipment returns to bag, a stale instance does not create an item',()=>{
  const {add}=setup()
  const blade=add('iron_sword')
  const data=validateSave({...record,version:7,progression:new Progression().snapshot(),
    inventory:{gold:12,slots:[],equipped:{mainHand:blade,head:'missing'}}})
  assert.deepEqual(data.inventory.slots,[blade])
  assert.equal(data.inventory.equipped,undefined)
})
