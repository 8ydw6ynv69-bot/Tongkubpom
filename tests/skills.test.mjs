import { tenths } from '../src/view/skillHud.ts'
import { Session, criticalHit } from '../src/simulation/session.ts'
import { damage } from '../src/simulation/entities.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { prototypeSkills, skillBook } from '../src/simulation/skills.ts'
import { createCombat } from '../src/simulation/combat.ts'
import { createWalker } from '../src/simulation/navigation.ts'
import { maps } from '../src/simulation/maps.ts'

const fixture = {
  version:1, id:'sample', level:1, name:{th:'ทดสอบ',en:'Test'}, description:{th:'ฟัน',en:'Strike'},
  category:'active', delivery:'melee', damageType:'physical', target:'hostile',
  icon:'blade', animation:'strike', effect:'arc', multiplier:1.2, range:36,
  cost:5, cooldown:2, windup:.12, impact:.12, recovery:.18, interruptible:true,
}

test('validate skill data before play and reject unsupported mechanics',()=>{
  assert.equal(skillBook([fixture]).get('sample'),fixture)
  assert.throws(()=>skillBook([fixture,fixture]))
  for(const bad of [{version:2},{icon:''},{name:{th:'x'}},{multiplier:Infinity},{impact:.01},
    {category:'passive'},{cost:-1},{range:NaN},{cooldown:0},{combo:{chain:'x',stage:0,window:3}},
    {damageType:'magical'},{target:'area'},{requirements:{classes:['novice']}}])
    assert.throws(()=>skillBook([{...fixture,...bad}]))
})

test('invalid combat commands provide typed rejection feedback without starting attacks',()=>{
  const map=maps.greenleaf_meadow
  const f=createCombat(createWalker(map,map.spawn))
  for(const [cmd,reason] of [[{kind:'attack'},'target'],[{kind:'cast',skill:'bogus'},'unknownSkill'],
    [{kind:'walk',point:{x:Infinity,y:0}},'invalid']]){
    assert.equal(f.command(cmd),false)
    assert.equal(f.rejection,reason)
    assert.equal(f.attacking,false)
  }
})

const field=maps.greenleaf_meadow
const near={x:-188,y:68}
const cast=(f,skill='sample')=>f.command({kind:'cast',skill})
function setup(point=near,options={}) {
  const f=createCombat(createWalker(field,point),{skills:skillBook([fixture]),random:()=>.99,...options})
  const slot=f.slots[0]
  slot.wanderAt=Infinity
  f.command({kind:'select',id:slot.unit.id})
  return f
}
function advance(f,time,hz=60) {
  for(let i=0;i<Math.round(time*hz);i++) f.update(1/hz)
}
const hits=f=>f.events.filter(e=>e.kind==='impact' && e.source==='player')

test('travel before a cast costs nothing, interrupting a windup keeps the committed cost',()=>{
  const f=setup(field.spawn)
  assert.ok(cast(f))
  advance(f,.3)
  assert.equal(f.player.sp,100)
  f.update(.05,{x:-1,y:0})
  assert.equal(f.pending,undefined)
  assert.equal(f.cooldown('sample'),0)
  f.command({kind:'select',id:f.slots[0].unit.id})
  cast(f)
  for(let i=0;i<240 && !f.execution;i++)f.update(1/60)
  assert.equal(f.player.sp,95)
  assert.equal(f.cooldown('sample'),2)
  assert.equal(cast(f),false)
  assert.equal(f.rejection,'cooldown')
  f.command({kind:'walk',point:field.spawn})
  advance(f,.5)
  assert.equal(hits(f).length,0)
  assert.ok(f.player.sp<96 && f.cooldown('sample')>1)
})

test('independent critical rolls, safe stats, single rounding and one impact',()=>{
  assert.equal(damage(30,5,1.2,1.5),51)
  assert.equal(damage(NaN,-30,Infinity),1)
  assert.equal(damage(30,NaN),30)
  assert.ok(criticalHit(2,()=>.99))
  assert.ok(!criticalHit(-1,()=>0))
  assert.ok(!criticalHit(.05,()=>.05))
  let rolls=0
  const f=setup(near,{random:()=>[0,.9][rolls++]})
  cast(f)
  advance(f,.1)
  assert.equal(hits(f).length,0)
  advance(f,.3)
  assert.equal(hits(f)[0].skill,'sample')
  assert.equal(hits(f)[0].amount,51)
  assert.equal(hits(f)[0].critical,true)
  f.command({kind:'attack'})
  advance(f,.5)
  assert.equal(hits(f)[1].critical,false)
  assert.equal(rolls,2)
})

test('SP and cooldowns follow the session across maps, inactive visits reject input',()=>{
  const session=new Session()
  const f=setup(near,{session})
  f.player.hp=212
  f.player.sp=4
  assert.equal(cast(f),false)
  assert.equal(f.rejection,'sp')
  f.player.sp=5
  assert.ok(cast(f))
  assert.equal(f.player.sp,0)
  f.leave()
  assert.equal(cast(f),false)
  assert.equal(f.rejection,'map')
  session.advance(1)
  const next=setup(near,{session})
  assert.equal(next.player.sp,1)
  assert.equal(next.player.hp,212)
  assert.equal(next.cooldown('sample'),1)
  advance(next,5)
  assert.ok(Math.abs(next.player.sp-8)<1e-6)
  advance(next,35)
  assert.equal(next.player.sp,100)
  assert.equal(next.cooldown('sample'),0)
})

test('a single queued skill waits for the normal hit, then normal intent resumes',()=>{
  const f=setup()
  f.command({kind:'attack'})
  advance(f,.1)
  assert.ok(cast(f))
  assert.equal(cast(f),false)
  assert.equal(f.rejection,'busy')
  assert.equal(f.player.sp,100)
  advance(f,1.1)
  assert.deepEqual(hits(f).map(e=>e.skill),[undefined,'sample',undefined])
  assert.ok(f.attacking)
})

const bladeFight=(options={})=>setup(near,{skills:prototypeSkills,...options})
for(const [id,cost,duration,normal,crit] of [
  ['quick_slash',5,2,34,51],['cross_blade',8,4,51,77],['rising_strike',12,6,71,107]
]) {
  test(id+' works independently with one hit, exact cost, critical result and cooldown',()=>{
    for(const [random,amount] of [[()=>.75,normal],[()=>0,crit]]) {
      const f=bladeFight({random})
      assert.ok(cast(f,id))
      assert.equal(f.player.sp,100-cost)
      assert.equal(f.cooldown(id),duration)
      const data=prototypeSkills.get(id)
      advance(f,data.windup-.016)
      assert.equal(hits(f).length,0)
      advance(f,.8)
      assert.equal(hits(f).length,1)
      assert.equal(hits(f)[0].skill,id)
      assert.equal(hits(f)[0].amount,amount)
      assert.equal(cast(f,id),false)
      assert.equal(f.rejection,'cooldown')
    }
  })
}
test('a cast cannot strike a target that moved away or was replaced',()=>{
  const f=bladeFight()
  cast(f,'rising_strike')
  f.slots[0].unit.position={x:40,y:0}
  advance(f,.6)
  assert.equal(hits(f).length,0)
  assert.equal(f.rejection,'unreachable')
  f.slots[0].unit.position=f.slots[0].home
  cast(f,'quick_slash')
  f.command({kind:'select',id:f.slots[1].unit.id})
  advance(f,.5)
  assert.equal(hits(f).length,0)
  assert.ok(f.cooldown('quick_slash')>0)
})

const quick='quick_slash', cross='cross_blade', rise='rising_strike'
test('chain stage is counted once per hit and survives a lethal finisher at every frame rate',()=>{
  for(const hz of [10,30,60,120]){
    const f=bladeFight()
    for(const skill of [quick,cross,rise]){
      assert.ok(cast(f,skill))
      advance(f,.6,hz)
    }
    assert.deepEqual(hits(f).map(e=>e.comboStage),[1,2,3])
    assert.deepEqual(hits(f).map(e=>e.amount),[34,51,71])
    assert.equal(f.slots[0].unit.hp,0)
    assert.equal(f.combo.current,undefined)
    assert.equal(f.player.target,null)
    assert.equal(f.events.filter(e=>e.kind==='death').length,1)
  }
})
test('execution on the deadline reserves the next stage until impact, late execution does not',()=>{
  for (const extra of [0,1]) {
    const f=bladeFight()
    cast(f,quick)
    advance(f,(8+180+extra)/60)
    assert.ok(cast(f,cross))
    assert.equal(!!f.combo.current?.reserved,!extra)
    advance(f,.3)
    assert.equal(hits(f)[1].comboStage,extra?0:2)
    if(!extra)assert.ok(f.combo.current.until>f.time+2.8)
  }
})
test('a normal hit between stages never counts toward the combo',()=>{
  const f=bladeFight()
  cast(f,quick)
  advance(f,.4)
  f.command({kind:'attack'})
  advance(f,.35)
  assert.equal(f.combo.current.stage,1)
  cast(f,cross)
  advance(f,.25)
  assert.deepEqual(hits(f).map(e=>e.comboStage),[1,undefined,2])
  assert.equal(f.combo.current.next.id,rise)
})
test('retargeting, interruption, wrong skill, missed impact and leaving all clear the chain',()=>{
  for (const why of ['replace','cancel','wrong','miss','map','ground','manual']){
    const f=bladeFight()
    cast(f,quick)
    advance(f,.4)
    assert.equal(f.combo.current.next.id,cross)
    assert.ok(cast(f,why==='wrong'?rise:cross))
    if(why==='replace') f.command({kind:'select',id:f.slots[1].unit.id})
    if(why==='cancel') f.command({kind:'cancel'})
    if(why==='miss')f.slots[0].unit.position={x:60,y:0}
    if(why==='map')f.leave()
    if(why==='ground')f.command({kind:'walk',point:field.spawn})
    if(why==='manual')f.update(1/60,{x:-1,y:0})
    advance(f,.4)
    assert.equal(f.combo.current,undefined,why)
    assert.equal(hits(f).length,why==='wrong'?2:1)
  }
})
test('chain definitions require contiguous unique stages',()=>{
  const [a,b,c]=prototypeSkills.values()
  assert.throws(()=>skillBook([a,c]))
  assert.throws(()=>skillBook([a,b,{...c,combo:b.combo}]))
})

test('approach allows a walking slime to keep moving throughout the windup',()=>{
  const f=setup(field.spawn,{skills:prototypeSkills})
  cast(f,quick)
  for(let i=0;!f.execution && i<240;i++)f.update(1/60)
  assert.ok(f.execution)
  const s=f.slots[0]
  s.walker.select({x:-140,y:77})
  advance(f,.2)
  assert.equal(hits(f).length,1)
})

test('a buffer never reserves a continuation before execution or bypasses validation',()=>{
  const f=bladeFight()
  cast(f,quick)
  advance(f,.15)
  assert.ok(cast(f,cross))
  assert.equal(f.combo.current.reserved,false)
  assert.equal(cast(f,rise),false)
  f.player.sp=1
  advance(f,.3)
  assert.equal(f.rejection,'sp')
  assert.equal(f.cooldown(cross),0)
  assert.equal(f.pending,undefined)
  assert.equal(f.combo.current,undefined)
  assert.equal(hits(f).length,1)
})

test('an approach begun before expiry must reach melee range before the deadline',()=>{
  const f=bladeFight()
  cast(f,quick)
  advance(f,3)
  const slot=f.slots[0]
  // Move the target along a legal route, leaving insufficient time to close.
  slot.walker.select({x:-103,y:51})
  for(let i=0;i<30;i++)slot.walker.update({x:0,y:0},.1)
  slot.unit.position=slot.walker.position
  assert.ok(cast(f,cross))
  assert.equal(f.cooldown(cross),0)
  advance(f,1.5)
  assert.equal(hits(f)[1].comboStage,0)
})

test('a manual move clears buffered and recovery actions without rolling damage back',()=>{
  const f=bladeFight()
  cast(f,quick)
  advance(f,.15)
  cast(f,cross)
  f.update(1/60,{x:1,y:0})
  assert.equal(f.pending,undefined)
  assert.equal(f.cooldown(cross),0)
  assert.equal(f.player.target,null)
  assert.equal(f.slots[0].unit.hp,86)
  advance(f,.8)
  assert.equal(hits(f).length,1)
})

test('critical chance is applied independently to basic player attacks only',()=>{
  let count=0
  const f=setup({x:0,y:157},{random:()=>{count++;return .02}})
  f.command({kind:'select',id:f.slots[5].unit.id})
  f.command({kind:'attack'})
  advance(f,1.4)
  assert.equal(count,2)
  assert.ok(hits(f).every(e=>e.critical && e.amount===42))
  assert.equal(f.player.hp,286)
  assert.equal(f.events.find(e=>e.kind==='impact'&&e.target==='player').critical,false)
})

test('a lethal incoming hit cancels casts, buffer and chain and prevents further spending',()=>{
  const f=setup({x:0,y:157},{skills:prototypeSkills})
  const rabbit=f.slots[5].unit
  f.command({kind:'select',id:rabbit.id})
  f.player.hp=1
  cast(f,quick)
  advance(f,.35)
  assert.ok(f.combo.current)
  cast(f,cross)
  assert.ok(cast(f,rise))
  advance(f,1)
  assert.equal(f.player.hp,0)
  assert.equal(f.pending,undefined)
  assert.equal(f.execution,undefined)
  assert.equal(f.combo.current,undefined)
  assert.equal(f.cooldown(rise),0)
  assert.equal(cast(f,rise),false)
  assert.equal(f.rejection,'dead')
  assert.equal(new Session().player.sp,100)
})

test('a queued lethal basic swing clears the requested follow-up without an SP charge',()=>{
  const f=bladeFight()
  f.slots[0].unit.hp=10
  f.command({kind:'attack'})
  advance(f,.1)
  cast(f,quick)
  advance(f,.8)
  assert.equal(f.player.sp,100)
  assert.equal(f.cooldown(quick),0)
  assert.equal(f.pending,undefined)
  assert.equal(f.player.target,null)
})

test('skill and regeneration timing stay aligned at different simulation update rates',()=>{
  const samples=[10,30,60,120].map(rate=>{
    const f=bladeFight()
    cast(f,rise)
    advance(f,6,rate)
    return [hits(f)[0].time,f.cooldown(rise),Math.round(f.player.sp*1000)]
  })
  for(const s of samples)assert.deepEqual(s,samples[0])
})

test('HUD countdown handles exact boundaries without a phantom tenth',()=>{
  assert.equal(tenths(3.000000000000001),30)
  assert.equal(tenths(2.901),30)
  assert.equal(tenths(.01),1)
  assert.equal(tenths(0),0)
  assert.equal(tenths(-.01),0)
})

test('a slime retreating directly away from the first approach stays in reach through the impact tick',()=>{
  const f=setup({x:-210.8,y:70.96},{skills:prototypeSkills})
  const s=f.slots[0]
  cast(f,quick)
  for(let i=0;i<20&&!f.execution;i++)f.update(1/60)
  assert.ok(f.execution)
  s.walker.select({x:-140,y:70.96})
  advance(f,.2)
  assert.equal(hits(f).length,1)
})
