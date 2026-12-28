import test from 'node:test'
import assert from 'node:assert/strict'
import { derive, initial, remaining, validAllocation } from '../src/simulation/status.ts'
import { Session } from '../src/simulation/session.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { createWalker } from '../src/simulation/navigation.ts'
import { maps } from '../src/simulation/maps.ts'
import { defaults } from '../src/simulation/auto.ts'
import { damage } from '../src/simulation/entities.ts'

test('budget comes from level, exact keys and integer costs',()=>{
  for(let i=1;i<=10;i++)assert.equal(remaining(i,initial),(i-1)*3)
  assert.ok(validAllocation(10,{...initial,STR:28}))
  for(const value of [null,{}, {...initial,DEX:1}, ...[0,1.2,NaN,Infinity,5,'2'].map(STR=>({...initial,STR}))])
    assert.equal(validAllocation(2,value),false)
})
test('all formulas at baseline and with two points per attribute',()=>{
  assert.deepEqual(derive(initial),{atk:30,matk:20,aspd:1.2,hit:100,maxHp:300,def:10,maxSp:100,mdef:10,regen:1,crit:.05,flee:0,healing:0})
  assert.deepEqual(derive({STR:3,AGI:3,INT:3,VIT:3,WIS:3,LUK:3}),
    {atk:36.8,matk:26.8,aspd:1.25,hit:104,maxHp:354,def:12,maxSp:118,mdef:12.4,regen:1.04,crit:.057,flee:5,healing:2})
})
test('apply and full reset never refill resources or allow partial refunds',()=>{
  const s=new Session(), p=s.player
  p.hp=90
  p.sp=10
  const draft={...initial,VIT:4,WIS:4}
  assert.ok(s.allocate(3,draft,false))
  assert.deepEqual([p.hp,p.sp,p.stats.maxHp,p.stats.maxSp],[90,10,375,124])
  draft.VIT=1
  assert.equal(s.allocate(3,draft,false),false)
  assert.equal(s.attributes.VIT,4)
  p.hp=366
  p.sp=119
  assert.ok(s.allocate(3,null,false))
  assert.deepEqual([p.hp,p.sp,remaining(3,s.attributes)],[300,100,6])
  assert.ok(s.allocate(3,{...initial,VIT:4,WIS:4},false))
  assert.deepEqual([p.hp,p.sp],[300,100])
})
test('wisdom scales both regeneration rates and recent hostility locks changes',()=>{
  const s=new Session(5,{...initial,WIS:11})
  s.player.sp=0
  s.hostile()
  assert.equal(s.allocate(5,null,false),false)
  s.advance(6)
  assert.equal(s.player.sp,9.6)
  assert.ok(s.allocate(5,null,false))
})
test('manual and auto use derived attack speed, damage, crit and resource limits',()=>{
  for(const auto of [true,false]){
    const session=new Session(10,{...initial,STR:6,AGI:5,LUK:11,VIT:5,WIS:5})
    const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-219,y:13}),{session,random:()=>.07})
    if(auto) {
      assert.ok(f.auto.start(defaults,0))
      assert.equal(f.auto.floor,26.4)
    } else {
      f.command({kind:'select',id:f.slots[1].unit.id})
      f.command({kind:'attack'})
    }
    assert.ok(f.statusLocked)
    assert.equal(session.allocate(10,null,f.statusLocked),false)
    f.update(.4)
    const hit=f.events.find(e=>e.kind==='impact')
    assert.ok(hit.critical)
    assert.equal(hit.amount,damage(47.2,5,1,1.5))
    assert.equal(f.player.readyAt,1/60+1/1.3)
    assert.equal(f.player.stats.def,14)
    if(auto){
      f.player.hp=120
      f.update(.1)
      assert.equal(f.auto.reason,'low')
    }
  }
})

import { validateSave, characterSave } from '../src/persistence.ts'
import { Progression } from '../src/simulation/progression.ts'
const legacy={version:3,map:'greenleaf_meadow',position:{x:-219,y:13},zoom:1.25,
  progression:{level:4,exp:20,total:410},auto:{...defaults,radius:12}}
test('v3 migration grants retroactive budget exactly once and saves committed stats',()=>{
  const old=validateSave(legacy)
  const p=Progression.restore(old.progression)
  const s=new Session(p.level,old.attributes)
  assert.equal(remaining(p.level,s.attributes),9)
  const draft={...initial,STR:6,VIT:4}
  assert.ok(s.allocate(p.level,draft,false))
  draft.WIS=10
  let saved=characterSave(old,old.auto,p,s.attributes)
  for(let i=0;i<3;i++){
    saved=validateSave(saved)
    assert.deepEqual(saved,{...legacy,version:7,inventory:{gold:0,slots:[],readyAt:0},job:p.job.snapshot(),attributes:{...initial,STR:6,VIT:4}})
    const restored=new Session(saved.progression.level,saved.attributes)
    assert.equal(remaining(p.level,restored.attributes),1)
    assert.equal(restored.player.stats.atk,45)
    assert.equal(restored.player.stats.maxHp,385)
  }
  p.grant(180)
  assert.equal(remaining(p.level,s.attributes),4)
  assert.ok(s.allocate(p.level,null,false))
  assert.equal(remaining(p.level,s.attributes),12)
})
test('invalid v4 allocations preserve level, EXP, settings and map data',()=>{
  for(const attributes of [undefined,{...initial,DEX:1},{...initial,VIT:11},{...initial,LUK:.1},null]){
    const record={...legacy,version:4,attributes}
    assert.deepEqual(validateSave(record),{...record,attributes:initial})
  }
})
test('defense mitigates incoming damage and monster pursuit locks allocation',()=>{
  const session=new Session(10,{...initial,VIT:28})
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:248,y:-22}),{session})
  f.update(.1)
  assert.ok(f.statusLocked)
  for(let i=0;i<6;i++)f.update(.5)
  const hit=f.events.find(e=>e.kind==='impact' && e.target==='player')
  assert.equal(hit.amount,damage(25,37))
})

import { Job, free, jobMaximum } from '../src/simulation/jobs.ts'
import { gear, wearer } from '../src/simulation/equipment.ts'
import { Inventory } from '../src/simulation/items.ts'

test('each point changes only its listed stats, including fractional crit',()=>{
  const changes={
    STR:{atk:33,maxHp:302},
    AGI:{aspd:1.225,hit:102,atk:30.3,crit:.0505,flee:.5},
    INT:{matk:23,healing:1,maxSp:101},
    VIT:{maxHp:325,def:11,mdef:10.2},
    WIS:{maxSp:108,regen:1.02,mdef:11,matk:20.3},
    LUK:{crit:.053,flee:2,atk:30.1,matk:20.1},
  }
  for(const [key,values] of Object.entries(changes))
    assert.deepEqual(derive({...initial,[key]:2}),{...derive(initial),...values})
})

test('level ten caster, tank and agile Warrior preserve the full allocation',()=>{
  const caster=derive({...initial,INT:16,WIS:13})
  assert.deepEqual([caster.matk,caster.healing,caster.maxSp,caster.regen],[68.6,15,211,1.24])
  const tank=derive({...initial,STR:8,VIT:21})
  assert.deepEqual([tank.maxHp,tank.def,tank.mdef],[814,30,14])
  const build={...initial,AGI:21,LUK:8}
  const s=new Session(10,build)
  const job=Job.restore(10,{classId:'warrior',total:jobMaximum,ranks:{...free,sword_mastery:5}})
  assert.equal(s.stats.atk,36.7)
  s.player.hp=14
  s.player.sp=3
  for(let i=0;i<3;i++){
    s.bindJob(job)
    assert.equal(s.stats.atk,44.505)
    assert.deepEqual(s.attributes,build)
    assert.equal(remaining(10,s.attributes),0)
    assert.deepEqual([s.player.hp,s.player.sp],[14,3])
  }
})

test('future weapon profiles replace rates once and select normal attack power',()=>{
  const original=gear.wooden_sword
  try {
    for(const [weapon,atk,matk] of [['throwing',51,41],['dual_daggers',56,41],['cards',44,51]]){
      gear.wooden_sword={...original,weapon}
      const bag=new Inventory(()=>0)
      bag.add('wooden_sword',1,'Common')
      bag.change('mainHand',bag.slots[0],{...wearer(10,false,initial),weapons:[weapon]},false,true)
      const session=new Session(10,{...initial,STR:3,AGI:11,INT:8},bag)
      assert.deepEqual([session.stats.atk,session.stats.matk],[atk,matk])
      const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-219,y:13}),{session,random:()=>.9})
      f.command({kind:'select',id:f.slots[1].unit.id})
      f.command({kind:'attack'})
      f.update(.4)
      assert.equal(f.events.find(e=>e.kind==='impact').amount,damage(weapon==='cards'?matk:atk,5))
    }
  } finally {gear.wooden_sword=original}
})
