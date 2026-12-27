import test from 'node:test'
import assert from 'node:assert/strict'
import { createWalker } from '../src/simulation/navigation.ts'
import { maps } from '../src/simulation/maps.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { distance } from '../src/simulation/entities.ts'
const meadow=maps.greenleaf_meadow
function setup(point=meadow.spawn) {
  const fight=createCombat(createWalker(meadow,point))
  const s=fight.slots[0]
  s.wanderAt=Infinity
  return {fight,s,hero:fight.player}
}
function engage(f,s) {
  assert.ok(f.command({kind:'select',id:s.unit.id}))
  assert.ok(f.command({kind:'attack'}))
}
function run(f,secs,fps=60){
  for(let i=0;i<secs*fps;i++)f.update(1/fps)
}
test('selection, replacement, cancellation and invalid targets do not initiate attacks',()=>{
  const {fight:f,s,hero}=setup()
  assert.equal(f.pick(s.home,23),s.unit)
  assert.equal(f.command({kind:'attack'}),false)
  f.command({kind:'select',id:s.unit.id})
  run(f,1)
  assert.equal(hero.position,meadow.spawn)
  assert.equal(f.events.length,0)
  f.command({kind:'select',id:f.slots[1].unit.id})
  assert.equal(f.selected(),f.slots[1])
  f.command({kind:'cancel'})
  assert.equal(hero.target,null)
  assert.equal(f.command({kind:'select',id:'bogus'}),false)
})
test('approach stops in reach, faces the slime and strikes at identical times across frame rates',()=>{
  const results=[10,30,60,120].map(fps=>{
    const {fight:f,s,hero}=setup()
    engage(f,s)
    run(f,4,fps)
    assert.ok(distance(hero.position,s.home)<=36)
    assert.equal(hero.facing,'E')
    assert.equal(s.unit.target,null)
    assert.ok(f.events.length>=4)
    return f.events.map(e=>[e.kind,e.time])
  })
  for(const r of results) assert.deepEqual(r,results[0])
})
test('rapid input cannot bypass windup or cooldown and movement cancels pending hits',()=>{
  const {fight:f,s,hero}=setup({x:-188,y:68})
  for(let i=0;i<12;i++){engage(f,s); f.update(1/60)}
  assert.equal(f.events.length,1)
  f.update(1/60,{x:-1,y:0})
  assert.equal(hero.target,null)
  engage(f,s)
  run(f,.5)
  assert.equal(f.events.length,1)
  run(f,.25)
  assert.equal(f.events.length,2)
  f.command({kind:'walk',point:meadow.spawn})
  run(f,1)
  assert.equal(f.attacking,false)
  assert.equal(f.events.length,2)
})
