import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,jobMaximum,Job,tree} from '../src/simulation/jobs.ts'
import {maxTotal,Progression} from '../src/simulation/progression.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {maps} from '../src/simulation/maps.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {Session} from '../src/simulation/session.ts'
import {initial,derive} from '../src/simulation/status.ts'

function trained(classId){
  const p=new Progression()
  p.grant(maxTotal)
  const q=Progression.restore(p.snapshot(),{classId,total:jobMaximum})
  const job=q.job
  assert.ok(job.train(Object.fromEntries(job.kit.ids.map(id=>[id,1])),false))
  return q
}
function field(id,session=new Session()){
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-188,y:68}),
    {progression:trained(id),session,random:()=>.99})
  for(const s of f.slots)s.wanderAt=Infinity
  return f
}
test('class trees enforce prerequisites, passives, isolation, reload and free reset',()=>{
  for(const c of classes.slice(1)){
    const job=trained(c.id).job
    const {active,ids,free}=job.kit
    assert.equal(active.length,3)
    assert.equal(ids.length,5)
    assert.equal(job.available,5)
    assert.deepEqual(Job.restore(10,job.snapshot()).snapshot(),job.snapshot())
    for(const id of ids.slice(3)){
      const stat=tree[id].stat
      assert.ok(derive(initial,job)[stat]>derive(initial)[stat])
    }
    assert.ok(job.train(null,false))
    assert.ok(!job.train({...free,[active[2]]:1},false))
    assert.ok(job.unlocked(active[0]))
    assert.ok(!job.unlocked(active[1]))
    assert.ok(!job.unlocked(c.id==='mage'?'quick_slash':'ember'))
  }
})
test('all active skills resolve through the same command path, including untargeted support',()=>{
  for(const c of classes.slice(1))for(const skill of trained(c.id).job.kit.active){
    const f=field(c.id)
    f.player.hp=100
    const self=['iron_wall','mend','encore','forge_heat','hot_soup'].includes(skill)
    if(!self)f.command({kind:'select',id:f.slots[0].unit.id})
    assert.ok(f.command({kind:'cast',skill}),skill)
    f.update(.3)
    const hit=f.events.find(e=>e.kind==='impact'&&e.skill===skill)
    assert.ok(hit,skill)
    assert.equal(!!hit.support,self)
    if(hit.support==='HP')assert.equal(f.player.hp,100+hit.amount)
    assert.ok(f.cooldown(skill)>0)
  }
})
test('splash credits each kill once even when primary dies first',()=>{
  const f=field('mage')
  const [a,b]=f.slots
  b.walker=createWalker(maps.greenleaf_meadow,{x:-182,y:52})
  b.unit.position=b.walker.position
  a.unit.hp=b.unit.hp=1
  f.command({kind:'select',id:a.unit.id})
  assert.ok(f.command({kind:'cast',skill:'frost_burst'}))
  f.update(.4)
  assert.equal(f.events.filter(e=>e.kind==='death').length,2)
  assert.equal(f.events.filter(e=>e.kind==='impact').length,2)
})
