import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults, rules} from '../src/simulation/auto.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {maps} from '../src/simulation/maps.ts'
const point={x:-219,y:13}
function setup(config={},start=point,plan){
 const f=createCombat(createWalker(maps.greenleaf_meadow,start,88,plan),{random:()=>.9})
 f.auto.start({...defaults,...config},0)
 return f
}
function run(f,n){for(let i=0;i<n*60;i++)f.update(1/60)}
test('nearest, whitelist and circle limit',()=>{
 const f=setup({radius:5})
 run(f,.1)
 assert.equal(f.player.target,f.slots[1].unit.id)
 const g=setup({types:['horn_rabbit'],radius:5})
 run(g,2)
 assert.equal(g.player.target,null)
 assert.deepEqual(g.player.position,point)
})
test('manual commands and lifecycle always release automation',()=>{
 for(const kind of ['cancel','walk','select','attack','cast','input','map']){
  const f=setup()
  run(f,.1)
  if(kind==='input')f.update(.1,{x:1,y:0})
  else if(kind==='map')f.leave()
  else f.command({kind,point,id:f.slots[1].unit.id,skill:'quick_slash'})
  assert.equal(f.auto.running,false)
 }
})
test('invalid settings, sanctuary and HP safety',()=>{
 assert.equal(setup({types:[]}).auto.reason,'config')
 assert.equal(setup({},maps.greenleaf_meadow.spawn).auto.reason,'unsafe')
 const f=setup()
 f.player.hp=90
 run(f,.1)
 assert.equal(f.auto.reason,'low')
 assert.equal(f.player.target,null)
})
test('reject detours outside radius and back off blocked targets',()=>{
 let calls=0
 const f=setup({radius:5},{x:-145,y:30},()=>{calls++;return [{x:300,y:0}]})
 run(f,20)
 assert.equal(f.auto.reason,'failed')
 assert.equal(calls,rules.failures)
})
