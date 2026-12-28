import test from 'node:test'
import assert from 'node:assert/strict'
import {Mounts} from '../src/simulation/mounts.ts'
import {Session} from '../src/simulation/session.ts'
import {Inventory} from '../src/simulation/items.ts'
import {defaults} from '../src/simulation/auto.ts'
import {maps} from '../src/simulation/maps.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {validateSave} from '../src/persistence.ts'

const id='emberhare'
function ride(){
  const s=new Session()
  s.mounts.grant(id)
  assert.ok(s.mounts.summon(1,s.inCombat))
  return s
}
test('exchange charges once and enforces ownership, level and combat',()=>{
  const m=new Mounts(),bag=new Inventory()
  assert.ok(!m.summon(1,false))
  assert.ok(!m.exchange(id,bag))
  bag.add('slime_jelly',20)
  assert.ok(m.exchange(id,bag))
  assert.ok(!m.exchange(id,bag))
  assert.equal(bag.available('slime_jelly'),10)
  assert.ok(!m.summon(0,false))
  assert.ok(!m.summon(1,true))
  assert.ok(m.summon(1,false))
  m.summon(1,false)
  assert.equal(m.multiplier,1.35)
  m.dismiss()
  assert.equal(m.multiplier,1)
})
test('joystick and routes share pace and respect thin walls',()=>{
  const world={bounds:{x:0,y:0,width:200,height:100},obstacles:[{x:70,y:0,width:1,height:100}]}
  const w=createWalker(world,{x:10,y:50})
  w.setMultiplier(ride().mounts.multiplier)
  w.update({x:1,y:0},.1)
  assert.ok(Math.abs(w.position.x-21.88)<1e-6)
  assert.ok(w.select({x:60,y:50}))
  w.update({x:0,y:0},.1)
  assert.ok(Math.abs(w.position.x-33.76)<1e-6)
  assert.ok(!w.select({x:100,y:50}))
  for(let i=0;i<10;i++)w.update({x:1,y:0},.1)
  assert.ok(w.position.x<=64)
})
for(const kind of ['attack','cast'])test(kind+' starts on foot before first impact',()=>{
  const session=ride()
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-188,y:68}),{session})
  f.command({kind:'select',id:f.slots[0].unit.id})
  assert.ok(f.command({kind,skill:'quick_slash'}))
  f.update(1/60)
  assert.equal(f.events[0].kind,'swing')
  assert.equal(session.mounts.multiplier,1)
})
test('AUTO long trip, manual override and hostile lockout',()=>{
  const session=ride(),m=session.mounts
  m.dismiss()
  m.travel(false,0,1,false)
  m.travel(true,250,1,false)
  assert.ok(!m.active)
  m.auto=true
  m.travel(true,250,1,false)
  assert.ok(m.active)
  m.dismiss()
  m.travel(true,220,1,false)
  assert.ok(!m.active)
  m.travel(true,50,1,false)
  m.travel(true,220,1,false)
  assert.ok(m.active)
  session.hostile()
  m.travel(true,220,1,session.inCombat)
  assert.ok(!m.active)
})
test('AUTO dismounts, earns kills with pet, and leaving field clears ride',()=>{
  const session=ride()
  session.pets.hatch('mist-1')
  session.mounts.auto=true
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-219,y:13}),{session,random:()=>.9})
  f.auto.start(defaults,session.time)
  for(let i=0;i<600;i++)f.update(1/60)
  assert.ok(f.auto.report.kills>0)
  assert.ok(session.pets.active)
  assert.ok(!session.mounts.active)
  const other=ride()
  createCombat(createWalker(maps.greenleaf_meadow,maps.greenleaf_meadow.spawn),{session:other}).leave()
  assert.ok(!other.mounts.active)
})
test('legacy, malformed, reload and defeat retain only known collection data',()=>{
  const base={version:7,map:'silverhaven',position:maps.silverhaven.spawn,zoom:1}
  assert.equal(validateSave(base).mounts,undefined)
  const s=ride()
  s.mounts.auto=true
  const mounts=s.mounts.snapshot()
  mounts.owned.push(id,'unknown')
  const loaded=validateSave(JSON.parse(JSON.stringify({...base,mounts})))
  const revived=new Session(1,undefined,undefined,undefined,loaded.mounts)
  assert.deepEqual(revived.mounts.snapshot(),s.mounts.snapshot())
  assert.ok(!revived.mounts.active)
})
test('incoming swing dismounts before lethal damage',()=>{
  const session=ride()
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-188,y:68}),{session})
  f.player.hp=1
  f.slots[0].unit.target=f.player.id
  f.update(1/60)
  assert.equal(f.events[0].target,f.player.id)
  assert.ok(!session.mounts.active)
  for(let i=0;i<60;i++)f.update(1/60)
  assert.ok(!f.player.alive)
  assert.ok(!session.mounts.summon(1,session.inCombat))
})
