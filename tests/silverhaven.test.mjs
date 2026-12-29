import test from 'node:test'
import assert from 'node:assert/strict'
import collision from '../src/silverhaven/collision.json' with {type:'json'}
import layout from '../src/silverhaven/layout.json' with {type:'json'}
import frames from '../src/silverhaven/frames.json' with {type:'json'}
import { town, spawn, worldPoint } from '../src/simulation/town.ts'
import { canStand, move } from '../src/simulation/movement.ts'
import { clearSegment, createWalker } from '../src/simulation/navigation.ts'
import { maps, inPortal, portals } from '../src/simulation/maps.ts'
import { validateSave } from '../src/persistence.ts'

test('Silverhaven matches every ART-021F foot sample and supplied frame',()=>{
  for (const [j,row] of collision.grid.rows.entries()) {
    for (let i=0;i<row.length;i++) {
      assert.equal(canStand(worldPoint(i*10,j*10),maps.silverhaven),row[i]==='1',i+','+j)
    }
  }
  for (const {key,kind} of town.props) {
    assert.ok(frames[key] && kind,key)
  }
})

test('four closed approaches are reachable without triggering the meadow portal',()=>{
  assert.equal(portals('silverhaven').length,1)
  assert.equal(layout.exits.length,4)
  for (const {direction,approach:[x,y]} of layout.exits) {
    const walker=createWalker(maps.silverhaven,spawn)
    const goal=worldPoint(x,y)
    assert.ok(walker.select(goal),direction)
    for(let i=0;walker.destination && i<150;i++){
      walker.update({x:0,y:0},.1)
      assert.ok(!inPortal('silverhaven',walker.position),direction)
    }
    assert.deepEqual(walker.position,goal,direction)
    const input={x:Math.sign(x-640),y:x===640?Math.sign(y-440):0}
    let end=goal
    for(let i=0;i<25;i++)end=move(end,input,.1,town)
    assert.ok(canStand(end,town) && Math.hypot(end.x-goal.x,end.y-goal.y)<=5)
  }
})

test('tap paths cannot graze the fountain or cut across a corridor corner',()=>{
  assert.equal(clearSegment(worldPoint(510,491),worldPoint(770,491),town),false)
  assert.equal(clearSegment(worldPoint(70,440),worldPoint(160,230),town),false)
  for (const point of [{x:-127,y:15},{x:127,y:15},{x:-72,y:82},{x:76,y:82},{x:0,y:142},
    maps.silverhaven.portal.at,maps.greenleaf_meadow.portal.landing]) {
    assert.ok(createWalker(town,spawn).select(point))
  }
})

test('legacy character inside the new inn keeps inventory and progression on recovery',()=>{
  const data={version:7,map:'silverhaven',characterId:'test',zoom:1.4,position:spawn,
    inventory:{gold:91,slots:[]},progression:{level:1,exp:20,total:20}}
  const expected=validateSave(data)
  assert.equal(expected.progression.total,20)
  assert.equal(expected.inventory.gold,91)
  const position={x:-300,y:-210}
  assert.equal(canStand(position,town),false)
  assert.deepEqual(validateSave({...data,position}),expected)
})
