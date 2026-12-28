import test from 'node:test'
import assert from 'node:assert/strict'
import {Job,jobMaximum,advancedMaximum} from '../src/simulation/jobs.ts'
import {paths} from '../src/simulation/classes.ts'

test('permanent second jobs require matching parent, town, Base 50 and confirmation',()=>{
  assert.equal(paths.length,16)
  for(const path of paths){
    const job=Job.restore(50,{classId:path.parent,total:jobMaximum-1})
    const key=job.kit.active[0]
    assert.ok(job.train({...job.ranks,[key]:4},false))
    const before=job.snapshot()
    let stops=0
    const choose=(level=50,map='silverhaven',id=path.id,yes=true)=>job.advance(level,map,id,yes,()=>stops++)
    assert.ok(!choose(49) && !choose(50,'greenleaf_meadow') && !choose(50,undefined,undefined,false))
    assert.ok(!choose(50,undefined,paths.find(p=>p.parent!==path.parent).id))
    assert.deepEqual(job.snapshot(),before)
    assert.ok(choose() && !choose())
    assert.equal(stops,1)
    assert.equal(job.level,1)
    assert.equal(job.available,0)
    assert.equal(job.total,0)
    assert.equal(job.multiplier(key,1),job.first.multiplier(key,1))
    const saved=job.snapshot()
    assert.deepEqual(Job.restore(49,saved).snapshot(),before)
    saved.second.total=advancedMaximum-1
    const loaded=Job.restore(50,saved)
    assert.equal(loaded.level,49)
    loaded.credit('meadow_wolf')
    assert.equal(loaded.level,50)
    assert.equal(loaded.required,0)
    assert.equal(loaded.available,49)
    assert.deepEqual(loaded.first.snapshot(),before)
    assert.deepEqual(Job.restore(50,loaded.snapshot()).snapshot(),loaded.snapshot())
  }
})

import {Progression,maxTotal} from '../src/simulation/progression.ts'
import {prototypeSkills} from '../src/simulation/skills.ts'
import {Inventory} from '../src/simulation/items.ts'
import {wearer} from '../src/simulation/equipment.ts'
import {initial,derive} from '../src/simulation/status.ts'
import {Session} from '../src/simulation/session.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {maps} from '../src/simulation/maps.ts'

function trained(path){
  const p=new Progression()
  p.grant(maxTotal)
  const q=Progression.restore(p.snapshot(),{classId:path.parent,total:jobMaximum,second:{classId:path.id,total:advancedMaximum}})
  const job=q.job
  assert.equal(job.profile.id,path.id)
  assert.ok(job.train(Object.fromEntries(job.kit.ids.map(id=>[id,1])),false))
  return q
}
function field(path,weapon=path.weapons[0],attributes=initial){
  const progression=trained(path)
  const bag=new Inventory(()=>0)
  const who=wearer(60,path.id,attributes)
  bag.issueStarter(who)
  if(weapon==='dual_daggers')assert.equal(typeof bag.change('mainHand',bag.slots[0],who,false,true),'object')
  const session=new Session(60,attributes,bag)
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-188,y:68}),{session,progression,random:()=>.99})
  for(const s of f.slots)s.wanderAt=Infinity
  f.command({kind:'select',id:f.slots[0].unit.id})
  return f
}
test('all 48 weapon-gated actives resolve and 32 passives survive reload independently',()=>{
  const keys=new Set()
  for(const path of paths){
    const job=trained(path).job
    assert.equal(job.available,45)
    assert.deepEqual(Job.restore(60,job.snapshot()).snapshot(),job.snapshot())
    for(const id of job.kit.ids)keys.add(id)
    for(const skill of job.kit.active){
      const move=prototypeSkills.get(skill)
      const f=field(path,move.requirements.equipment[0])
      f.player.hp=100
      assert.ok(f.command({kind:'cast',skill}),skill)
      f.update(.4)
      assert.ok(f.events.some(e=>e.kind==='impact' && e.skill===skill),skill)
    }
    const before=derive(initial,job)
    const first=job.first.snapshot()
    assert.ok(job.train(null,false))
    assert.deepEqual(job.first.snapshot(),first)
    const after=derive(initial,job)
    assert.equal(Object.keys(before).filter(k=>before[k]>after[k]).length,2)
  }
  assert.equal(keys.size,80)
})
test('Assassin switches physical reach, coefficients and attack access',()=>{
  const path=paths.find(p=>p.id==='assassin')
  for(const dual of [false,true]){
    const f=field(path,dual?'dual_daggers':'throwing',{...initial,AGI:11})
    assert.equal(f.player.stats.range,dual?36:145)
    assert.equal(f.player.stats.atk,Math.round((30+(dual?24+15:10+24))*104)/100)
    assert.ok(!f.command({kind:'cast',skill:dual?'knife_rain':'twin_fang'}))
    assert.ok(f.command({kind:'cast',skill:'shadow_edge'}))
    f.update(.05)
    assert.equal(f.execution.skill.range,f.player.stats.range)
  }
})
test('Gambler dagger basics and standalone finisher scale with INT and AGI, ignoring STR',()=>{
  const path=paths.find(p=>p.id==='gambler')
  for(const command of [{kind:'attack'},{kind:'cast',skill:'royal_flush'}]){
    function hit(attributes){
      const f=field(path,'dagger',{...initial,...attributes})
      assert.equal(f.player.stats.range,165)
      assert.ok(f.command(command))
      f.update(.45)
      return f.events.find(e=>e.kind==='impact' && e.source===f.player.id).amount
    }
    assert.equal(hit({}),hit({STR:20}))
    assert.ok(hit({INT:20})>hit({AGI:20}) && hit({AGI:20})>hit({}))
  }
})
test('card chain accepts all three stages on one target',()=>{
  const f=field(paths.find(p=>p.id==='gambler'))
  const target=f.slots[0].unit
  target.hp=target.stats.maxHp=5000
  for(const skill of f.progression.job.kit.active){
    assert.ok(f.command({kind:'cast',skill}))
    f.update(.5)
  }
  assert.deepEqual(f.events.filter(e=>e.skill && e.kind==='impact').map(e=>e.comboStage),[1,2,3])
})
