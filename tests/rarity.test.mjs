import test from 'node:test'
import assert from 'node:assert/strict'
import {rarities,rollRarity} from '../src/simulation/rarity.ts'
import {Inventory} from '../src/simulation/items.ts'
import {Ground} from '../src/simulation/loot.ts'
import {actor} from '../src/simulation/entities.ts'

test('all thousand rarity buckets including exact thresholds',()=>{
  const rolls=Array.from({length:1000},(_,i)=>rollRarity(()=>i/1000))
  assert.deepEqual(rarities.map(r=>rolls.filter(v=>v===r).length),[500,280,140,50,20,9,1])
})
test('legacy equipment becomes Common, grants retain individual tiers and IDs',()=>{
  const b=new Inventory()
  b.add('silver_ring',2,'Divine')
  b.add('silver_ring',1,'Epic')
  b.add('small_hp',1,'Mythic')
  const save=b.snapshot()
  assert.deepEqual(Inventory.restore(save).snapshot(),save)
  delete save.slots[0].rarity
  save.slots[1].rarity='constructor'
  const slots=Inventory.restore(save).slots
  assert.deepEqual(slots.map(s=>s.rarity),['Common','Common','Epic',undefined])
  assert.equal(new Set(slots.slice(0,3).map(s=>s.instance)).size,3)
})
test('drop rolls finish before rarity, pickup retries preserve tiers',()=>{
  const g=new Ground(),pos={x:-185,y:13}
  const v=actor('m','greenleaf_slime',pos),p=actor('p','player',pos)
  v.hp=0
  let calls=0
  g.drop(v,()=>++calls<=7?0:.999)
  assert.equal(calls,16)
  const pile=g.piles.get(1)
  g.bag.add('small_hp',40*999)
  g.collect(pile,p)
  assert.equal(pile.drops.at(-1).rarity,'Divine')
  assert.equal(pile.drops.at(-1).socketCount,3)
  const other=new Ground()
  other.piles.set(1,pile)
  other.collect(pile,p)
  assert.deepEqual(other.bag.slots.filter(s=>s.instance).map(s=>s.rarity),Array(3).fill('Divine'))
  assert.deepEqual(other.bag.slots.filter(s=>s.instance).map(s=>s.sockets.length),[3,3,3])
})
