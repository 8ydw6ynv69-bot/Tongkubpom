import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults, rules} from '../src/simulation/auto.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {maps} from '../src/simulation/maps.ts'
const point={x:-219,y:13}
function setup(config={},start=point,plan){
 const f=createCombat(createWalker(maps.greenleaf_meadow,start,88,plan),{random:()=>.9})
 for(const s of f.slots)s.wanderAt=Infinity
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
import {validateSave} from '../src/persistence.ts'
const smart={mode:'smart',skills:['quick_slash','rising_strike','cross_blade']}
const casts=f=>f.events.filter(e=>e.kind==='swing' && e.skill).map(e=>e.skill)
test('smart priority, combo override, cooldown and basic fallback',()=>{
 const f=setup(smart)
 f.slots[1].unit.hp=500
 run(f,2)
 assert.deepEqual(casts(f),['quick_slash','cross_blade','rising_strike'])
 const g=setup({...smart,combo:false})
 run(g,1.4)
 assert.deepEqual(casts(g).slice(0,2),smart.skills.slice(0,2))
 for(const config of [{...smart,skills:[]},{...smart,reserve:98},{...smart,mode:'basic'}]){
  const h=setup(config)
  run(h,1)
  assert.deepEqual(casts(h),[])
  assert.ok(h.events.some(e=>e.kind==='impact' && e.source===h.player.id))
 }
 const h=setup({...smart,skills:['quick_slash']})
 run(h,1.9)
 assert.deepEqual(casts(h),['quick_slash'])
})
test('count only confirmed kills, retarget and freeze on suspension',()=>{
 const f=setup(smart)
 run(f,.1)
 const first=f.selected().unit
 run(f,1.8)
 assert.equal(first.alive,false)
 f.auto.killed(first)
 assert.equal(f.auto.report.kills,1)
 assert.ok(f.player.target && f.player.target!==first.id)
 f.auto.stop('pause')
 const seconds=f.auto.report.seconds
 run(f,3)
 assert.equal(f.auto.report.seconds,seconds)
 assert.equal(f.auto.report.kills,1)
 assert.equal(f.execution,undefined)
 assert.equal(f.pending,undefined)
 assert.equal(f.player.target,null)
})
test('versioned settings strip runtime flags and ignore malformed fields',()=>{
 const save={version:2,map:'greenleaf_meadow',position:point,zoom:1}
 const auto={...defaults,...smart}
 assert.deepEqual(validateSave({...save,auto:{...auto,running:true}}),{...save,auto})
 for(const invalid of [{radius:51},{reserve:-1},{skills:['unknown']},{types:['player']}])
  assert.deepEqual(validateSave({...save,auto:{...auto,...invalid}}),save)
})
test('return to anchor on invalidation without credit for external deaths',()=>{
 const f=setup({radius:5},{x:-145,y:30})
 run(f,.15)
 assert.notEqual(f.player.position.x,-145)
 for(const s of f.slots){s.unit.hp=0;s.respawnAt=100}
 run(f,1)
 assert.deepEqual(f.player.position,{x:-145,y:30})
 assert.equal(f.auto.report.kills,0)
 assert.equal(f.auto.running,true)
})
test('reserve boundary, interruption during windup and no automatic restart',()=>{
 const f=setup({...smart,reserve:20})
 f.player.sp=25
 run(f,.05)
 assert.ok(f.execution)
 assert.ok(f.player.sp>=20 && f.player.sp<21)
 f.auto.stop('pause')
 run(f,2)
 assert.equal(f.events.some(e=>e.kind==='impact'),false)
 assert.equal(f.auto.running,false)
 assert.equal(f.auto.reason,'pause')
 f.leave()
 assert.equal(f.auto.start(defaults,f.time),false)
})
test('lethal hit stops automation even at zero threshold',()=>{
 const f=setup({hp:0},{x:248,y:-22})
 f.player.hp=1
 run(f,3)
 assert.equal(f.auto.reason,'dead')
 assert.equal(f.auto.running,false)
})
