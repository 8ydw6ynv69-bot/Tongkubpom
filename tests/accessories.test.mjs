import test from 'node:test'
import assert from 'node:assert/strict'
import {Inventory,rollDrops} from '../src/simulation/items.ts'
import {gear,checkGear,baseStats,wearer,refinementPlan,gradePlan} from '../src/simulation/equipment.ts'
import {Session} from '../src/simulation/session.ts'
import {initial} from '../src/simulation/status.ts'
import {careers} from '../src/simulation/classes.ts'
import {directions} from '../src/simulation/facing.ts'
import {accessory,placementFor} from '../src/character/accessories.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {maps} from '../src/simulation/maps.ts'
import {defaults} from '../src/simulation/auto.ts'

const examples=[
  ['night_bat_wings',20,'quartz_bat',{aspd:.04}],
  ['spirit_fox_tail',30,'sun_jackal',{flee:6,crit:.01}],
  ['shadow_ninja_necklace',40,'rime_wolf',{atk:4,matk:4,aspd:.02}],
]
for(const [id,level,mob,stats] of examples)test(id+' drops, requirements, forge and save',()=>{
  const rule=gear[id]
  assert.ok(rollDrops(mob,()=>0).drops.includes(id))
  assert.ok(!rollDrops(mob,()=>.01).drops.includes(id))
  assert.equal(checkGear(rule,'wings',wearer(level-1,false,initial)),'level')
  for(const c of careers)assert.equal(checkGear(rule,'wings',wearer(level,c.id,initial)),undefined)
  assert.deepEqual(rule.slots,['wings'])
  const b=new Inventory(()=>0)
  b.add(id,1,'Rare')
  const item=b.slots[0]
  assert.deepEqual(baseStats(item),stats)
  assert.equal(Object.keys(item.affixes).length,2)
  b.deposit(400000)
  b.add('grade_stone',100)
  b.add('refinement_stone',100)
  for(let i=1;i<=15;i++){
    assert.ok(refinementPlan(item).after>refinementPlan(item).before)
    b.refine(item,()=>0)
    assert.equal(item.refinement,i)
  }
  assert.equal(refinementPlan(item),undefined)
  for(const grade of ['G','DG','XG']){
    assert.ok(gradePlan(item).after>gradePlan(item).before)
    assert.ok(b.planGrade(item).commit())
    assert.equal(item.grade,grade)
  }
  const s=new Session(level,initial,b)
  assert.equal(s.equipment(level,'necklace',item,false,true),'slot')
  s.equipment(level,'wings',item,false,true)
  b.hideAccessory=true
  const restored=Inventory.restore(b.snapshot(),Date.now(),wearer(level,false,initial))
  assert.deepEqual(restored.equipped,b.equipped)
  assert.ok(restored.hideAccessory)
  assert.equal(accessory(restored.equipped,restored.hideAccessory),undefined)
  assert.deepEqual(new Session(level,initial,restored).stats,s.stats)
})

test('one active bonus, pet, manual attack and AUTO',()=>{
  const bag=new Inventory(()=>0),s=new Session(40,initial,bag)
  s.pets.hatch('mist-1')
  const before=s.stats
  for(const [id,,,stats] of examples){
    bag.add(id,1,'Common')
    s.equipment(40,'wings',bag.slots.find(i=>i.id===id),false,true)
    assert.equal(s.equipped.wings.id,id)
    for(const [key,v] of Object.entries(before))assert.ok(Math.abs(s.stats[key]-v-(stats[key]??0))<1e-8)
  }
  s.equipment(40,'wings',null,false,true)
  assert.deepEqual(s.stats,before)
  assert.equal(bag.slots.length,3)
  s.equipment(40,'wings',bag.slots[0],false,true)
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-219,y:13}),{session:s,random:()=>.9})
  const target=f.slots[0].unit
  assert.ok(f.command({kind:'select',id:target.id}))
  assert.ok(f.command({kind:'attack'}))
  for(let i=0;i<300;i++)f.update(1/60)
  assert.ok(target.hp<target.stats.maxHp)
  f.auto.start(defaults,s.time)
  for(let i=0;i<1200;i++)f.update(1/60)
  assert.ok(f.auto.report.kills>0)
  assert.ok(s.pets.active)
  assert.ok(s.equipped.wings)
})

test('eight local views, mirrored pivots, motion, visibility and depth',()=>{
  for(const style of ['bat','fox','ninja'])for(const dir of directions){
    const v=placementFor(style,dir),animated=placementFor(style,dir,0,1)
    assert.equal(v.visible,style!=='ninja'||!dir.startsWith('N'))
    assert.equal(v.depth,style==='ninja'?v.visible?'surface':'back':dir.startsWith('N')?'surface':'back')
    assert.equal(v.sx<0,dir.includes('W'))
    if(dir.includes('W'))assert.equal(v.x,-placementFor(style,dir.replace('W','E')).x)
    if(style==='bat')assert.ok(animated.sy>v.sy)
    if(style==='fox')assert.notEqual(animated.angle,v.angle)
    if(style==='ninja')assert.deepEqual(animated,v)
  }
})
