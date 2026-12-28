import test from 'node:test'
import assert from 'node:assert/strict'
import { fields,maps } from '../src/simulation/maps.ts'
import { monsters } from '../src/simulation/entities.ts'
import { armor,roster } from '../src/simulation/bestiary.ts'
import { tables } from '../src/simulation/items.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { createWalker } from '../src/simulation/navigation.ts'
import { defaults } from '../src/simulation/auto.ts'
import { createSpawns } from '../src/simulation/spawns.ts'

for(const [tier,field] of fields.entries())test(field+' populations, loot and boss targeting',()=>{
  const slots=createSpawns(0,field).slots
  assert.deepEqual([...new Set(slots.map(s=>s.zone.type))],roster[field])
  const bosses=slots.filter(s=>monsters[s.zone.type].rank==='boss')
  assert.equal(bosses.length,1)
  const boss=bosses[0]
  assert.ok(tables[boss.zone.type].rolls.some(([id,p])=>id===armor[tier]&&p===1))
  const f=createCombat(createWalker(maps[field],boss.home),{field})
  assert.ok(f.auto.start(defaults,0))
  assert.equal(f.auto.eligible(f.slots.at(-1).unit),false)
  f.auto.stop('manual')
  assert.ok(f.auto.start({...defaults,types:[boss.zone.type]},0))
  assert.equal(f.auto.eligible(f.slots.at(-1).unit),true)
})
test('boss windup allows leaving the marked radius before impact',()=>{
  for(const evade of [true,false]){
    const home=createSpawns().slots.at(-1).home
    const f=createCombat(createWalker(maps.greenleaf_meadow,home))
    const boss=f.slots.at(-1).unit
    boss.target=f.player.id
    f.update(.1)
    assert.ok(boss.impactAt>1)
    for(let i=0;i<13;i++)f.update(.1,evade?{x:-1,y:0}:{x:0,y:0})
    assert.equal(f.player.hp===300,evade)
  }
})
test('portal travel cannot reset the field boss timer',async()=>{
  const {Session}=await import('../src/simulation/session.ts')
  const session=new Session(),home=createSpawns().slots.at(-1).home
  const fight=()=>createCombat(createWalker(maps.greenleaf_meadow,home),{session})
  const f=fight(),boss=f.slots.at(-1).unit
  boss.hp=1
  f.command({kind:'select',id:boss.id})
  f.command({kind:'attack'})
  f.update(.4)
  assert.equal(boss.alive,false)
  f.leave()
  assert.equal(fight().slots.at(-1).unit.alive,false)
  session.advance(241)
  assert.ok(fight().slots.at(-1).unit.alive)
})
