import test from 'node:test'
import assert from 'node:assert/strict'
import { Progression, adjustedExp, maxTotal, requirements } from '../src/simulation/progression.ts'
import { actor } from '../src/simulation/entities.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { createWalker } from '../src/simulation/navigation.ts'
import { maps } from '../src/simulation/maps.ts'
import { defaults } from '../src/simulation/auto.ts'

const start={x:-219,y:13}
function fightAt(progression=new Progression()){
  return createCombat(createWalker(maps.greenleaf_meadow,start),{progression,random:()=>.9})
}
function kill(f,auto=false){
  const victim=f.slots[1].unit
  victim.hp=1
  if(auto)assert.ok(f.auto.start(defaults,f.time))
  else {
    f.command({kind:'select',id:victim.id})
    f.command({kind:'attack'})
  }
  f.update(.4)
  assert.equal(victim.alive,false)
}
test('every level boundary, overflow and cap',()=>{
  const p=new Progression()
  assert.equal(p.level,1)
  assert.equal(p.total,0)
  for(const [i,cost] of requirements.entries()){
    p.grant(cost-1)
    assert.equal(p.level,i+1)
    assert.equal(p.exp,cost-1)
    p.grant(1)
    assert.equal(p.level,i+2)
    assert.equal(p.exp,0)
  }
  assert.equal(p.total,2310)
  const q=new Progression()
  q.grant(410)
  assert.equal(q.level,4)
  assert.equal(q.exp,20)
  assert.equal(q.grant(9999),maxTotal-410)
  assert.equal(q.grant(1),0)
  assert.equal(q.exp,0)
})
test('modifier bounds, rounding and minimum',()=>{
  assert.deepEqual([-20,-19,-11,-10,-6,-5,5,6,10,11].map(d=>adjustedExp(100,d)),
    [10,40,40,75,75,100,100,110,110,120])
  assert.equal(adjustedExp(25,-6),19)
  assert.equal(adjustedExp(1,-20),1)
})
test('one credit per player kill, independent of display events or map generation',()=>{
  const f=fightAt()
  const victim=f.slots[1].unit
  assert.equal(f.progression.reward(f.player,victim),0)
  kill(f)
  assert.equal(f.progression.total,25)
  f.leave()
  const g=fightAt(f.progression)
  assert.equal(g.progression.reward(g.player,victim),0)
  kill(g,true)
  assert.equal(g.progression.total,50)
})
test('monster rewards use pre-kill level and reject unrelated deaths',()=>{
  const p=new Progression()
  const hero=actor('hero','player',start)
  const rabbit=actor('r','horn_rabbit',start)
  const wolf=actor('w','meadow_wolf',start)
  rabbit.hp=wolf.hp=0
  assert.equal(p.reward(wolf,rabbit),0)
  assert.equal(p.reward(hero,wolf),88)
  assert.equal(p.reward(hero,rabbit),45)
  assert.equal(p.exp,33)
})
