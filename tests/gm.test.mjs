import test from 'node:test'
import assert from 'node:assert/strict'
import { gmBuild } from '../vite.config.mjs'
import { editSave, giveEquipment, spawnMonster } from '../src/gm/tools.ts'
import { characterSave, validateSave } from '../src/persistence.ts'
import { defaults } from '../src/simulation/auto.ts'
import { Inventory } from '../src/simulation/items.ts'
import { initial } from '../src/simulation/status.ts'
import { Progression } from '../src/simulation/progression.ts'
import { Job } from '../src/simulation/jobs.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { createWalker } from '../src/simulation/navigation.ts'
import { maps } from '../src/simulation/maps.ts'

const fresh=()=>characterSave(validateSave(null),defaults,new Progression())
test('GM requires explicit mode and refuses production and arbitrary previews',()=>{
  const env={VERCEL:'1',VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'gm-test'}
  assert.equal(gmBuild('production',env),false)
  assert.equal(gmBuild('gm',env),true)
  assert.equal(gmBuild('gm',{}),true)
  for(const patch of [{VERCEL_ENV:'production'},{VERCEL_GIT_COMMIT_REF:'main'},{VERCEL_ENV:undefined}])
    assert.throws(()=>gmBuild('gm',{...env,...patch}))
})
test('level edits honor advancement, cap and allocation validation',()=>{
  const s=fresh()
  for(const n of [0,-1,61,NaN,1.2])assert.equal(editSave(s,'base',n),undefined)
  assert.equal(editSave(s,'job',2),undefined)
  const max=editSave(s,'baseExp',999999)
  assert.equal(max.progression.level,60)
  assert.equal(editSave(max,'jobExp',1),undefined)
  assert.equal(editSave(max,'job',3,'warrior'),undefined)
  const job=editSave(editSave(max,'class',1,'warrior'),'job',3)
  assert.equal(job.job.total,140)
  const capped=editSave(job,'jobExp',99999)
  assert.equal(Job.restore(10,capped.job).available,39)
  capped.attributes.STR=28
  const low=editSave(capped,'base',2)
  assert.deepEqual(low.attributes,initial)
  assert.equal(low.job.classId,'beginner')
  assert.equal(low.progression.total,100)
  assert.deepEqual(s,fresh())
})
test('unique kits, capacity, clear and reset scope',()=>{
  const b=new Inventory()
  b.deposit(50)
  for(let i=0;i<3;i++)assert.ok(giveEquipment(b))
  b.add('silver_ring')
  assert.equal(giveEquipment(b),false)
  assert.equal(new Set(b.slots.map(s=>s.instance)).size,37)
  const s={...fresh(),inventory:b.snapshot()}
  assert.equal(editSave(s,'clear').inventory.gold,50)
  assert.equal(editSave(s,'clear').inventory.slots.length,0)
  assert.deepEqual(editSave(s,'reset'),validateSave(null))
})
test('meadow spawn joins combat, damage immunity switches off',()=>{
  let god=true
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-195,y:14}),{invulnerable:()=>god})
  assert.equal(spawnMonster(undefined,'meadow_wolf'),false)
  assert.equal(spawnMonster(f,'constructor'),false)
  assert.ok(spawnMonster(f,'meadow_wolf'))
  assert.equal(f.slots.at(-1).unit.type,'meadow_wolf')
  for(let i=0;i<180;i++)f.update(1/60)
  assert.equal(f.player.hp,f.player.stats.maxHp)
  god=false
  for(let i=0;i<180;i++)f.update(1/60)
  assert.ok(f.player.hp<f.player.stats.maxHp)
})

test('resource refill uses current ceilings without reviving a defeated character',async()=>{
  const {Session}=await import('../src/simulation/session.ts')
  const s=new Session(10,{...initial,VIT:5,WIS:3})
  s.player.hp=4
  s.player.sp=0
  s.restoreResources()
  assert.equal(s.player.hp,400)
  assert.equal(s.player.sp,116)
  s.player.hp=0
  s.restoreResources()
  assert.equal(s.player.hp,0)
})
test('denied test storage never falls back to the normal database',async t=>{
  const {openSettings}=await import('../src/persistence.ts')
  const names=[]
  const previous=globalThis.indexedDB
  t.after(()=>{if(previous)globalThis.indexedDB=previous;else delete globalThis.indexedDB})
  globalThis.indexedDB={open(name){names.push(name);throw Error('denied')}}
  const settings=await openSettings('fantasy-camp-gm')
  assert.equal(await new Promise(resolve=>settings.write(fresh(),resolve)),false)
  assert.deepEqual(names,['fantasy-camp-gm'])
})
test('GM selection is explicit and independent from level controls',()=>{
  const base=editSave(fresh(),'base',15)
  const priest=editSave(base,'class',1,'priest')
  const leveled=editSave(priest,'job',10,'mage')
  assert.equal(leveled.job.classId,'priest')
  assert.deepEqual(editSave(leveled,'base',16,'mage').job,leveled.job)
  assert.deepEqual(editSave(leveled,'class',1,'priest').job,leveled.job)
  assert.equal(editSave(leveled,'class',1,'beginner').job.classId,'beginner')
  assert.equal(Job.restore(1,leveled.job).profile.id,'beginner')
})
