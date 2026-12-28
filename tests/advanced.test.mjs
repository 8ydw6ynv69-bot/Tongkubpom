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
