import test from 'node:test'
import assert from 'node:assert/strict'
import { Inventory,tables } from '../src/simulation/items.ts'
import { Session } from '../src/simulation/session.ts'
import { wearer } from '../src/simulation/equipment.ts'
import { initial } from '../src/simulation/status.ts'
import { isCard } from '../src/simulation/cards.ts'

test('legacy gear, invalid grants and malformed saves cannot add bonuses',()=>{
  const bag=new Inventory()
  for(const n of [-1,1.5,4,NaN,'2'])assert.equal(bag.add('silver_ring',1,'Rare',0,'G',n),0)
  assert.equal(bag.add('wolf_card',1,undefined,0,'Normal',1),0)
  bag.add('silver_ring',3)
  const data=bag.snapshot()
  delete data.slots[0].sockets
  data.slots[1].sockets=['constructor','small_hp',null]
  data.slots[2].sockets=Array(4).fill('wolf_card')
  assert.deepEqual(Inventory.restore(data).slots.map(s=>s.sockets),[[],[null,null,null],[]])
  for(const table of Object.values(tables))assert.ok(table.rolls.every(([id])=>!isCard(id)))
})

test('only one paid insertion commits, rejected or abandoned plans change nothing',()=>{
  const bag=new Inventory()
  bag.add('slime_card',2)
  bag.add('silver_ring',1,'Common',0,'Normal',2)
  const [card,item]=bag.slots
  const before=bag.snapshot()
  const first=bag.planInsertion(item,0,card),second=bag.planInsertion(item,1,card)
  for(const index of [-1,0.1,2,'0'])assert.equal(bag.planInsertion(item,index,card),undefined)
  assert.equal(bag.planInsertion(item,0,{...card}),undefined)
  assert.equal(bag.planInsertion({...item},0,card),undefined)
  assert.deepEqual(bag.snapshot(),before)
  assert.ok(first.commit())
  assert.equal(first.commit(),false)
  assert.equal(second.commit(),false)
  assert.deepEqual(bag.snapshot(),first.data)
  assert.equal(bag.planInsertion(item,0,card),undefined)
  for(const slot of [item,card]){
    bag.toggle(slot)
    assert.equal(bag.planInsertion(item,1,card),undefined)
    bag.toggle(slot)
  }
  assert.equal(card.quantity,1)
})

test('worn bonuses apply once, never heal and survive swaps, warehouse and reload',()=>{
  const bag=new Inventory(()=>0)
  bag.add('leather_armor',1,'Rare',5,'XG',3)
  for(const id of ['slime_card','rabbit_card','wolf_card'])bag.add(id)
  const [item,...cards]=bag.slots
  item.pity=6
  const session=new Session(10,initial,bag)
  session.equipment(10,'chest',item,false,true)
  const base=session.stats
  session.player.hp=99
  assert.equal(session.planInsertion(item,0,cards[0],true),undefined)
  cards.forEach((card,i)=>{
    const plan=session.planInsertion(item,i,card,false)
    assert.ok(plan.commit())
    assert.deepEqual(bag.snapshot(),plan.data)
  })
  assert.equal(bag.slots.length,0)
  assert.equal(session.stats.maxHp,Math.floor(base.maxHp*105/100))
  assert.equal(session.stats.aspd,base.aspd*105/100)
  assert.ok(Math.abs(session.stats.crit-base.crit-.05)<1e-9)
  assert.equal(session.player.hp,99)
  const restored=Inventory.restore(bag.snapshot(),0,wearer(10,false,initial))
  assert.deepEqual(restored.equipped.chest,item)
  session.player.hp=session.stats.maxHp
  session.equipment(10,'chest',null,false,true)
  assert.equal(session.player.hp,300)
  session.equipment(10,'chest',item,false,true)
  assert.equal(session.player.hp,300)
  session.equipment(10,'chest',null,false,true)
  bag.toggle(item)
  assert.ok(bag.planTransfer(item,1,false,'silverhaven').commit())
  assert.deepEqual(Inventory.restore(bag.snapshot()).warehouse,[item])
})
