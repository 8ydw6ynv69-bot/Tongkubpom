import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,inPortal} from '../src/simulation/maps.ts'
import {bridges,landmarks,riverCenter} from '../src/simulation/meadow.ts'
import {canStand,move} from '../src/simulation/movement.ts'
import {clearSegment,createPlanner} from '../src/simulation/navigation.ts'
import {createSpawns,reachable} from '../src/simulation/spawns.ts'
import {actor} from '../src/simulation/entities.ts'
const world=maps.greenleaf_meadow
test('walkable area after footprints and exclusions is about three towns',()=>{
  function area(map){
    const b=map.bounds
    let n=0
    for(let y=b.y;y<b.y+b.height;y+=4)for(let x=b.x;x<b.x+b.width;x+=4)
      if(canStand({x,y},map))n++
    return n
  }
  const ratio=area(world)/area(maps.silverhaven)
  assert.ok(ratio>2.9 && ratio<3.1)
})
test('all bridges cross without warp, terrain blocks feet and ranged hits',()=>{
  for(const y of bridges){
    assert.ok(clearSegment({x:440,y},{x:600,y},world))
    for(let x=380;x<610;x++)assert.ok(!inPortal(world.id,{x,y}))
  }
  for(const p of landmarks)assert.ok(!canStand(p,world))
  const x=riverCenter(100)
  const a=actor('a','player',{x:x-62,y:100})
  const b=actor('b','horn_rabbit',{x:x+62,y:100})
  assert.ok(!reachable(a,b,200))
  for(let i=0;i<25;i++)a.position=move(a.position,{x:1,y:0},.1,world)
  assert.ok(a.position.x<x-40)
})
test('all farming areas and boss have a walkable route home',()=>{
  const plan=createPlanner(world)
  const {slots}=createSpawns()
  assert.equal(slots.length,16)
  for(const {home} of slots){
    let from=home
    const path=plan(home,world.spawn)
    assert.ok(path)
    for(const to of path){
      assert.ok(clearSegment(from,to,world))
      from=to
    }
    assert.deepEqual(from,world.spawn)
  }
})
