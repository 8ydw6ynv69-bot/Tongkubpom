import { initial } from '../src/simulation/status.ts'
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
  assert.equal(p.total,maxTotal)
  const q=new Progression()
  q.grant(410)
  assert.equal(q.level,4)
  assert.equal(q.exp,20)
  assert.equal(q.grant(maxTotal),maxTotal-410)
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

import { characterSave, validateSave } from '../src/persistence.ts'
test('legacy saves migrate without changing location, zoom or auto settings',()=>{
  for(const record of [
    {version:1,position:maps.silverhaven.spawn,zoom:1.5},
    {version:2,map:'greenleaf_meadow',position:start,zoom:1.2,auto:{...defaults,radius:7}},
  ]){
    const old=validateSave(record)
    const p=Progression.restore(old.progression)
    assert.deepEqual(p.snapshot(),{level:1,exp:0,total:0})
    p.grant(101)
    const saved=characterSave(old,old.auto??defaults,p)
    assert.equal(saved.version,7)
    assert.deepEqual(validateSave(saved),{...record,version:7,inventory:{gold:0,slots:[],readyAt:0},job:p.job.snapshot(),attributes:initial,map:record.map??'silverhaven',
      auto:record.auto??defaults,progression:{level:2,exp:1,total:101}})
    const corrupt=validateSave({...saved,progression:{level:10,exp:0,total:12}})
    assert.deepEqual(corrupt.progression,{level:1,exp:0,total:0})
    assert.deepEqual(corrupt.auto,saved.auto)
  }
})
test('death, travel and reload retain credited EXP without replay',()=>{
  const f=fightAt()
  kill(f)
  f.player.hp=0
  f.leave()
  const saved=characterSave({version:2,map:'silverhaven',position:maps.silverhaven.spawn,zoom:1},defaults,f.progression)
  const g=fightAt(Progression.restore(validateSave(saved).progression))
  g.update(.5)
  assert.equal(g.progression.total,25)
  assert.equal(g.auto.report.exp,0)
  assert.equal(g.auto.running,false)
})
test('auto report credits only accepted EXP, freezes and resets on restart',()=>{
  const f=fightAt()
  f.progression.grant(maxTotal-2)
  kill(f,true)
  f.auto.stop('off')
  const r=f.auto.report
  assert.deepEqual([r.startLevel,r.level,r.levels,r.exp,r.kills],[59,60,1,2,1])
  assert.equal(r.expPerHour,18000)
  f.update(.5)
  assert.equal(r.expPerHour,18000)
  assert.ok(f.auto.start(defaults,f.time))
  assert.deepEqual([r.startLevel,r.level,r.levels,r.exp,r.kills],[60,60,0,0,0])
  const g=fightAt(f.progression)
  kill(g,true)
  assert.equal(g.auto.report.kills,1)
  assert.equal(g.auto.report.expPerHour,0)
  assert.equal(g.progression.total,maxTotal)
})
test('level up leaves stats and resources unchanged compared with a normal kill',()=>{
  const f=fightAt(), g=fightAt()
  f.progression.grant(75)
  for(const h of [f,g]){
    h.player.hp=130
    h.player.sp=17
    kill(h)
  }
  assert.equal(f.progression.level,2)
  assert.equal(f.player.hp,g.player.hp)
  assert.equal(f.player.sp,g.player.sp)
  assert.deepEqual(f.player.stats,g.player.stats)
})
