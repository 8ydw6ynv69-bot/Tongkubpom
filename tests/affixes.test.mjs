import test from 'node:test'
import assert from 'node:assert/strict'
import { ranges,rollAffixes } from '../src/simulation/affixes.ts'
import { rarities } from '../src/simulation/rarity.ts'
import { Inventory } from '../src/simulation/items.ts'
import { wearer } from '../src/simulation/equipment.ts'
import { Session } from '../src/simulation/session.ts'
import { derive,initial } from '../src/simulation/status.ts'

test('every slot and tier reaches both count limits with distinct bounded options',()=>{
  for(const place of ['mainHand','chest','ring1','ring2']){
    for(const [i,tier] of rarities.entries()){
      for(const high of [0,1]){
        const options=rollAffixes(place,tier,()=>high*.999999)
        assert.equal(Object.keys(options).length,Math.min(6,i+high))
        for(const [key,value] of Object.entries(options))assert.equal(value,ranges[key][high])
      }
    }
  }
})

test('legacy and malformed options stay inert across repeated loads',()=>{
  const bag=new Inventory()
  bag.add('silver_ring',1,'Rare')
  const save=bag.snapshot()
  for(const options of [undefined,{STR:2},{ATK:2,STR:1},{HP:51,SP:10},{INT:2.5,STR:2},{CRIT:3,HP:20,LUK:1,SP:10}]){
    save.slots[0].affixes=options
    const restored=Inventory.restore(Inventory.restore(save).snapshot())
    assert.equal(restored.slots[0].affixes,undefined)
    assert.equal(derive(initial,undefined,{ring1:restored.slots[0]}).crit,.056)
  }
})

test('fixed grants persist independently and duplicate instance cannot double stats',()=>{
  let roll=0
  const bag=new Inventory(()=>roll)
  bag.add('silver_ring',1,'Divine')
  roll=.99999
  bag.add('silver_ring',1,'Divine')
  const session=new Session(10,initial,bag)
  for(const place of ['ring1','ring2'])session.equipment(10,place,bag.slots[0],false,true)
  const save=JSON.parse(JSON.stringify(bag.snapshot()))
  const restored=Inventory.restore(save,0,wearer(10,false,initial))
  assert.deepEqual(restored.snapshot(),save)
  const {ring1,ring2}=restored.equipped
  assert.notDeepEqual(ring1.affixes,ring2.affixes)
  assert.deepEqual(derive(initial,undefined,{ring1,ring2:ring1}),derive(initial,undefined,{ring1}))
  const stats=session.stats
  assert.equal(stats.atk,34.3)
  assert.equal(stats.matk,25.8)
  assert.equal(stats.crit,.1105)
  assert.equal(stats.aspd,1.28625)
  assert.equal(stats.maxHp,377)
  assert.equal(stats.maxSp,169)
  assert.deepEqual(stats,derive(initial,undefined,restored.equipped))
  session.player.hp=370
  session.player.sp=160
  for(let i=0;i<3;i++){
    session.equipment(10,'ring2',null,false,true)
    session.equipment(10,'ring2',bag.slots[0],false,true)
    assert.deepEqual([session.player.hp,session.player.sp],[327,109])
    assert.deepEqual(session.stats,stats)
  }
})

test('weapon and armor options add to inherent bonuses',()=>{
  const bag=new Inventory(()=>.99999)
  bag.add('wooden_sword',1,'Divine')
  bag.add('leather_armor',1,'Divine')
  const stats=derive(initial,undefined,{mainHand:bag.slots[0],chest:bag.slots[1]})
  assert.equal(stats.atk,45)
  assert.equal(stats.def,25)
})
