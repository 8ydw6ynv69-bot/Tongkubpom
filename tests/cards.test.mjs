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
  assert.deepEqual(Object.values(tables).map(t=>t.rolls.filter(([id])=>isCard(id))).filter(list=>list.length),[
    [['slime_card',.005]],[['rabbit_card',.003]],[['wolf_card',.002]]])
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

test('new gear rolls sockets once per instance independently of tier',()=>{
  for(const tier of ['Common','Divine']){
    for(const [roll,count] of [[0,0],[.49999,0],[.5,1],[.85,2],[.97,3]]){
      const bag=new Inventory(()=>roll)
      bag.add('silver_ring',2,tier)
      bag.add('silver_ring',1,tier,0,'Normal',0)
      assert.deepEqual(Inventory.restore(bag.snapshot()).slots.map(s=>s.sockets.length),[count,count,0])
    }
  }
})

test('smith removal stages payment, card and worn stats together',()=>{
  const bag=new Inventory(()=>0)
  bag.add('leather_armor',1,'Rare',5,'XG',2)
  const [item]=bag.slots
  item.pity=6
  bag.add('slime_card',2)
  for(const i of [0,1])bag.planInsertion(item,i,bag.slots[1]).commit()
  const session=new Session(10,initial,bag)
  session.equipment(10,'chest',item,false,true)
  const hp=session.stats.maxHp
  const remove=()=>session.planRemoval(item,0,'silverhaven',false)
  bag.deposit(4999)
  assert.equal(remove(),undefined)
  bag.deposit(1)
  assert.equal(session.planRemoval(item,0,'greenleaf_meadow',false),undefined)
  const before=bag.snapshot(),plan=remove()
  assert.deepEqual(bag.snapshot(),before)
  assert.ok(plan.commit())
  assert.equal(plan.commit(),false)
  assert.deepEqual(bag.snapshot(),plan.data)
  assert.deepEqual(item,{...before.equipped.chest,sockets:[null,'slime_card']})
  assert.equal(bag.gold,0)
  assert.equal(bag.slots[0].quantity,1)
  assert.ok(session.stats.maxHp<hp)
})

test('full bag requires stack space and stale removals cannot charge',()=>{
  const bag=new Inventory()
  bag.add('silver_ring',1,'Rare',0,'G',1)
  bag.add('wolf_card')
  const [item,card]=bag.slots
  bag.planInsertion(item,0,card).commit()
  bag.deposit(5000)
  const stale=bag.planRemoval(item,0)
  bag.add('small_sp',39*999)
  assert.equal(stale.commit(),false)
  assert.equal(bag.planRemoval(item,0),undefined)
  assert.equal(bag.gold,5000)
  assert.deepEqual(item.sockets,['wolf_card'])
  const data=bag.snapshot()
  data.slots[1]={id:'wolf_card',quantity:998,locked:false}
  const full=Inventory.restore(data)
  assert.ok(full.planRemoval(full.slots[0],0).commit())
  assert.equal(full.slots[1].quantity,999)
})
