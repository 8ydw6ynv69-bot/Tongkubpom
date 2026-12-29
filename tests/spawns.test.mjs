import test from 'node:test'
import assert from 'node:assert/strict'
import { actor, distance } from '../src/simulation/entities.ts'
import { createSpawns, habitat } from '../src/simulation/spawns.ts'
import { canStand } from '../src/simulation/movement.ts'

test('36 unique walkable spawns stay out of the sanctuary while wandering',()=>{
  const a=createSpawns()
  const p=actor('p','player',{x:-320,y:14})
  assert.equal(a.slots.length,36)
  assert.equal(new Set([...a.slots,...createSpawns().slots].map(s=>s.unit.id)).size,72)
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
  const w=a.slots[11]
  p.position=w.zone
  a.update(p,0,1/60)
  const engaged=()=>a.slots.filter(s=>s.unit.target)
  assert.equal(engaged().length,1)
  a.update(p,.5,1/60)
  assert.equal(engaged().length,1)
  a.update(p,1,1/60)
  assert.equal(engaged().length,2)
  assert.ok(engaged().every(s=>s.zone.type==='meadow_wolf'))
  p.position={x:w.home.x-62,y:w.home.y}
  for(let i=0;i<120;i++)a.update(p,1000+i/60,1/60)
  assert.equal(w.unit.state,'attack')
  p.position={x:-320,y:0}
  for(let i=0;i<90;i++)a.update(p,1002+i/60,1/60)
  assert.equal(w.unit.target,null)
  assert.ok(distance(w.home,w.unit.position)<1)
})

test('Greenleaf nearby helpers join gradually and disengage at the sanctuary',()=>{
  const a=createSpawns()
  const p=actor('p','player',{x:-24,y:280})
  p.state='attack'
  p.target=a.slots[0].unit.id
  for(let i=0;i<5;i++){
    a.update(p,i,1/60)
    assert.equal(a.slots.filter(s=>s.unit.target).length,Math.min(i+1,3))
  }
  p.position={x:-320,y:14}
  a.update(p,6,1/60)
  assert.ok(a.slots.every(s=>!s.unit.target))
  assert.equal(createSpawns(0,'whisperwood_forest').slots.length,16)
})
