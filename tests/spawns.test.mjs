import test from 'node:test'
import assert from 'node:assert/strict'
import { actor, distance } from '../src/simulation/entities.ts'
import { createSpawns, habitat } from '../src/simulation/spawns.ts'
import { canStand } from '../src/simulation/movement.ts'

test('13 unique walkable spawns stay out of the sanctuary while wandering',()=>{
  const a=createSpawns()
  const p=actor('p','player',{x:-320,y:14})
  assert.equal(a.slots.length,13)
  assert.equal(new Set([...a.slots,...createSpawns().slots].map(s=>s.unit.id)).size,26)
  for(let i=0;i<1000;i++){
    a.update(p,i/30,1/30)
    for(const {unit,zone} of a.slots) {
      assert.ok(canStand(unit.position,habitat))
      assert.ok(distance(unit.position,zone)<=zone.radius)
      assert.equal(unit.target,null)
    }
  }
})
test('only wolves aggro on sight and leash back to their home',()=>{
  const a=createSpawns()
  const p=actor('p','player',{x:0,y:0})
  for (const [index,s] of a.slots.entries()) {
    p.position=s.home
    a.update(p,index,1/60)
    assert.equal(s.unit.target!==null,s.zone.type==='meadow_wolf')
  }
  const w=a.slots.at(-1)
  p.position={x:w.home.x-62,y:w.home.y}
  for(let i=0;i<120;i++)a.update(p,1000+i/60,1/60)
  assert.equal(w.unit.state,'attack')
  p.position={x:-320,y:0}
  for(let i=0;i<90;i++)a.update(p,1002+i/60,1/60)
  assert.equal(w.unit.target,null)
  assert.ok(distance(w.home,w.unit.position)<1)
})
