import test from 'node:test'
import assert from 'node:assert/strict'
import { createWalker } from '../src/simulation/navigation.ts'
import { maps } from '../src/simulation/maps.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { distance } from '../src/simulation/entities.ts'
const meadow=maps.greenleaf_meadow
function setup(point=meadow.spawn) {
  const fight=createCombat(createWalker(meadow,point),{random:()=>.9})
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

test('each impact applies once, a kill clears the target and a fresh ID respawns after an independent delay',()=>{
  const {fight:f,s,hero}=setup({x:-188,y:68})
  engage(f,s)
  const old=s.unit
  run(f,.25)
  assert.equal(old.hp,120)
  f.update(1/60)
  assert.equal(old.hp,91)
  run(f,3.5)
  assert.equal(old.hp,0)
  assert.equal(hero.hp,300)
  assert.equal(old.state,'dead')
  assert.equal(f.events.filter(e=>e.kind==='impact').length,5)
  assert.equal(f.events.filter(e=>e.kind==='death').length,1)
  assert.equal(f.attacking,false)
  assert.equal(f.command({kind:'select',id:old.id}),false)
  while(f.time+1/60<s.respawnAt-1e-9) f.update(1/60)
  assert.equal(s.unit,old)
  f.update(1/60)
  assert.notEqual(s.unit.id,old.id)
  assert.equal(s.unit.hp,120)
  assert.equal(hero.target,null)
  assert.equal(f.slots.length,36)
})

test('rabbits retaliate after impact and their fatal strike prevents all further attacks',()=>{
  const {fight:f,hero}=setup({x:0,y:157})
  const s=f.slots[5]
  s.wanderAt=Infinity
  run(f,1)
  assert.equal(s.unit.target,null)
  engage(f,s)
  run(f,.3)
  assert.equal(s.unit.target,hero.id)
  f.command({kind:'cancel'})
  run(f,.5)
  assert.equal(hero.hp,286)
  run(f,25)
  assert.equal(hero.state,'dead')
  assert.equal(hero.hp,0)
  assert.equal(f.command({kind:'attack'}),false)
  const last=f.events.length
  run(f,3)
  assert.equal(f.events.length,last)
  assert.equal(f.events.at(-1).target,hero.id)
})

test('a fleeing target outside reach dodges the windup, then the hero chases the same target',()=>{
  const {fight:f,s,hero}=setup({x:-188,y:68})
  engage(f,s)
  f.update(.1)
  s.walker.select({x:-112,y:68})
  // Simulate a sudden displacement through the existing navigation controller.
  for(let i=0;i<15;i++)s.walker.update({x:0,y:0},.1)
  s.unit.position=s.walker.position
  f.update(.25)
  assert.equal(s.unit.hp,120)
  run(f,1)
  assert.equal(hero.target,s.unit.id)
  assert.ok(s.unit.hp<120)
})

test('retargeting cancels the first strike and keeps its cooldown',()=>{
  const {fight:f,s}=setup({x:-188,y:68})
  engage(f,s)
  run(f,.1)
  engage(f,f.slots[1])
  run(f,.3)
  assert.equal(s.unit.hp,120)
  assert.equal(f.events.length,1)
  assert.equal(f.selected(),f.slots[1])
})

test('wolf attacks stop at the sanctuary and an old ID cannot cross a map transition',()=>{
  const {fight:f,hero}=setup({x:199,y:5})
  run(f,2)
  assert.ok(hero.hp<300)
  assert.ok(f.events.some(e=>e.kind==='impact' && e.amount===23))
  assert.ok(f.command({kind:'walk',point:meadow.spawn}))
  run(f,9)
  assert.ok(hero.alive)
  assert.deepEqual(hero.position,meadow.spawn)
  const hp=hero.hp
  run(f,3)
  assert.equal(hero.hp,hp)
  assert.ok(f.slots.every(s=>s.unit.target===null))
  const next=setup().fight
  assert.equal(next.command({kind:'select',id:f.slots[0].unit.id}),false)
  assert.equal(next.player.hp,300)
  assert.equal(next.events.length,0)
})

test('both ends of a melee strike must have a clear path, even just across a tree',async()=>{
  const {reachable}=await import('../src/simulation/spawns.ts')
  const {hero,s}=setup({x:-170,y:-96})
  s.unit.position={x:-170,y:-68}
  assert.equal(reachable(hero,s.unit),false)
  hero.position={x:-170,y:-50}
  assert.equal(reachable(hero,s.unit),true)
})

test('invalid input cannot queue movement or consume time',()=>{
  const {fight:f,hero}=setup()
  for(const c of [null,{kind:'walk'},{kind:'walk',point:{x:NaN,y:0}},{kind:'unknown'}])
    assert.equal(f.command(c),false)
  for(const dt of [NaN,Infinity,-1,0])f.update(dt)
  assert.equal(f.time,0)
  assert.equal(hero.position,meadow.spawn)
})

for (const species of ['horn_rabbit','meadow_wolf']) {
  test(species+' cannot finish a pending swing after defeat and respawns on schedule',()=>{
    const location=setup().fight.slots.find(s=>s.unit.type===species).home
    const {fight:f,hero}=setup({x:location.x-17,y:location.y})
    const s=f.slots.find(s=>s.unit.type===species)
    const victim=s.unit
    victim.hp=1
    victim.target=hero.id
    // Keep the test focused on a single opponent.
    for(const other of f.slots) if(other!==s)other.thinkAt=Infinity
    engage(f,s)
    run(f,.5)
    assert.equal(victim.hp,0)
    assert.equal(victim.impactAt,null)
    assert.equal(hero.hp,300)
    const death=f.events.find(e=>e.kind==='death')
    const delay=s.respawnAt-death.time; assert.ok(delay>=3 && delay<=8)
    run(f,delay-.5)
    assert.equal(s.unit,victim)
    run(f,.3)
    assert.notEqual(s.unit,victim)
    assert.equal(s.unit.hp,s.unit.stats.maxHp)
    assert.equal(hero.target,null)
  })
}
