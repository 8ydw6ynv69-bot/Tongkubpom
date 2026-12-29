import test from 'node:test'
import assert from 'node:assert/strict'
import { maps, portals, inPortal, safeEdge } from '../src/simulation/maps.ts'
import { createPlanner } from '../src/simulation/navigation.ts'
import { validateSave, createAutosave } from '../src/persistence.ts'

test('both portals are reachable and land outside the return trigger',()=>{
  for(const map of Object.values(maps)){
    for(const {at,to,landing} of portals(map.id)){
    assert.ok(createPlanner(map)(map.spawn,at))
    assert.ok(inPortal(map.id,at))
    assert.ok(!inPortal(to,landing))
    assert.ok(createPlanner(maps[to])(landing,maps[to].portal.at))
    }
  }
  assert.ok(maps.greenleaf_meadow.spawn.x < safeEdge)
})
test('map-aware saves validate against their own obstacles and coalesce across travel',()=>{
  const point={x:0,y:-60}
  const data={version:2,map:'greenleaf_meadow',position:point,zoom:1.2}
  const initial=validateSave(null)
  assert.deepEqual(validateSave(data),data)
  assert.deepEqual(validateSave({...data,map:'silverhaven'}),{...data,map:'silverhaven',position:initial.position})
  for(const map of ['toString','bad',null,undefined])
    assert.deepEqual(validateSave({...data,map}),initial)
  assert.deepEqual(validateSave({...data,position:maps.greenleaf_meadow.props[0]}),{...data,position:maps.greenleaf_meadow.spawn})
  const writes=[]
  const save=createAutosave(s=>writes.push(s))
  save.changed(initial.position,1,'silverhaven')
  save.changed(point,1.2,'greenleaf_meadow')
  save.flush()
  assert.deepEqual(writes,[data])
})
