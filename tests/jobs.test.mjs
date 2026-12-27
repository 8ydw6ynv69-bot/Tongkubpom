import test from 'node:test'
import assert from 'node:assert/strict'
import { classes,free,jobMaximum,validRanks,effect } from '../src/simulation/jobs.ts'
import { Progression,maxTotal } from '../src/simulation/progression.ts'
import { Session } from '../src/simulation/session.ts'
import { actor,damage } from '../src/simulation/entities.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { createWalker } from '../src/simulation/navigation.ts'
import { maps } from '../src/simulation/maps.ts'
import { defaults } from '../src/simulation/auto.ts'
import { initial } from '../src/simulation/status.ts'

const start={x:-219,y:13}
function warrior(kills=0){
  const p=new Progression()
  p.grant(maxTotal)
  assert.ok(p.job.advance(p.level,'silverhaven','warrior',true,()=>{}))
  for(let i=0;i<kills;i++)p.job.credit('meadow_wolf')
  return p
}
function encounter(p,s=new Session()){
  return createCombat(createWalker(maps.greenleaf_meadow,start),{progression:p,session:s,random:()=>.9})
}
test('only confirmed Warrior at the hall at level 10, once, after stopping auto',()=>{
  const p=new Progression()
  let stopped=0
  const apply=(level=10,map='silverhaven',id='warrior',confirmed=true)=>
    p.job.advance(level,map,id,confirmed,()=>{assert.equal(p.job.level,0);stopped++})
  assert.equal(classes.length,9)
  for(const c of classes)if(c.id!=='warrior')assert.equal(apply(10,'silverhaven',c.id),false)
  assert.ok(!apply(9) && !apply(10,'greenleaf_meadow') && !apply(10,'silverhaven','warrior',false))
  assert.ok(apply() && !apply())
  assert.equal(stopped,1)
  assert.equal(p.job.level,1)
  assert.equal(p.job.available,0)
})
test('only new attributed kills earn Job EXP at Base cap, exact boundaries and cap',()=>{
  const p=new Progression(), hero=actor('h','player',start)
  p.grant(maxTotal)
  function dead(type){
    const v=actor('v',type,start)
    v.hp=0
    return v
  }
  const before=dead('horn_rabbit')
  p.reward(hero,before)
  assert.equal(p.job.total,0)
  p.job.advance(p.level,'silverhaven','warrior',true,()=>{})
  p.reward(hero,before)
  const wolf=dead('meadow_wolf')
  p.reward(before,wolf)
  p.reward(hero,wolf)
  p.reward(hero,wolf)
  assert.equal(p.job.total,45)
  p.reward(hero,dead('greenleaf_slime'))
  assert.deepEqual([p.job.level,p.job.exp,p.job.available],[2,0,1])
  p.reward(hero,dead('horn_rabbit'))
  assert.equal(p.job.exp,25)
  for(let i=0;i<40;i++)p.reward(hero,dead('meadow_wolf'))
  assert.deepEqual([p.total,p.job.total,p.job.level,p.job.exp,p.job.available],[maxTotal,jobMaximum,10,0,9])
})
test('rank costs, gates, prerequisites, cap and percentages',()=>{
  assert.ok(validRanks(1,free))
  assert.ok(!validRanks(1,{...free,quick_slash:2}))
  assert.ok(!validRanks(2,{...free,cross_blade:1}))
  assert.ok(!validRanks(5,{...free,rising_strike:1}))
  assert.ok(!validRanks(10,{...free,quick_slash:6}))
  assert.ok(!validRanks(10,{...free,quick_slash:0}))
  assert.ok(!validRanks(10,{...free,battle_focus:5,sword_mastery:5}))
  assert.ok(validRanks(5,{...free,cross_blade:1,rising_strike:1,battle_focus:2}))
  assert.deepEqual(['quick_slash','cross_blade','rising_strike'].map(k=>effect(k,5)),[180,260,350])
})
test('passives compose with attributes without resource refill, combat blocks reset',()=>{
  const p=warrior(40),s=new Session(10,{...initial,STR:11,AGI:5})
  s.player.hp=40
  s.player.sp=8
  s.bindJob(p.job)
  assert.ok(s.train({...free,sword_mastery:5,battle_focus:4},false))
  assert.deepEqual([s.player.stats.atk,s.player.stats.aspd],[69,1.404])
  assert.ok(!s.train(null,true))
  assert.ok(s.train(null,false))
  assert.deepEqual([p.job.available,s.player.stats.atk,s.player.stats.aspd,s.player.hp,s.player.sp],[9,60,1.3,40,8])
  assert.deepEqual(p.job.ranks,free)
})
test('locked manual and smart casts never spend SP, ranked skills retain costs and timing',()=>{
  const p=warrior(40),s=new Session(),f=encounter(p,s)
  f.command({kind:'select',id:f.slots[1].unit.id})
  assert.equal(f.command({kind:'cast',skill:'cross_blade'}),false)
  assert.equal(f.rejection,'locked')
  f.auto.start({...defaults,mode:'smart',skills:['rising_strike','cross_blade']},0)
  f.update(.4)
  assert.equal(s.player.sp,100)
  assert.ok(f.events.some(e=>e.kind==='impact' && !e.skill))
  assert.ok(!s.train({...free,quick_slash:5},f.statusLocked))
  const g=encounter(p)
  assert.ok(p.job.train({...free,quick_slash:5},false))
  g.command({kind:'select',id:g.slots[1].unit.id})
  assert.ok(g.command({kind:'cast',skill:'quick_slash'}))
  assert.equal(g.player.sp,95)
  assert.equal(g.cooldown('quick_slash'),2)
  g.update(.2)
  assert.equal(g.events.find(e=>e.kind==='impact').amount,damage(30,5,1.8))
})
