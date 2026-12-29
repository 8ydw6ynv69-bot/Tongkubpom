import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,jobMaximum,Job,tree} from '../src/simulation/jobs.ts'
import {maxTotal,Progression} from '../src/simulation/progression.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {maps} from '../src/simulation/maps.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {Session} from '../src/simulation/session.ts'
import {initial,derive} from '../src/simulation/status.ts'

function trained(classId){
  const p=new Progression()
  p.grant(maxTotal)
  const q=Progression.restore(p.snapshot(),{classId,total:jobMaximum})
  const job=q.job
  assert.ok(job.train(Object.fromEntries(job.kit.ids.map(id=>[id,1])),false))
  return q
}
function field(id,session=new Session()){
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-188,y:68}),
    {progression:trained(id),session,random:()=>.99})
  for(const s of f.slots)s.wanderAt=Infinity
  return f
}
test('class trees enforce prerequisites, passives, isolation, reload and free reset',()=>{
  for(const c of classes.slice(1)){
    const job=trained(c.id).job
    const {active,ids,free}=job.kit
    assert.equal(active.length,3)
    assert.equal(ids.length,5)
    assert.equal(job.available,35)
    assert.deepEqual(Job.restore(10,job.snapshot()).snapshot(),job.snapshot())
    for(const id of ids.slice(3)){
      const stat=tree[id].stat
      assert.ok(derive(initial,job)[stat]>derive(initial)[stat])
    }
    assert.ok(job.train(null,false))
    assert.ok(!job.train({...free,[active[2]]:1},false))
    assert.ok(job.unlocked(active[0]))
    assert.ok(!job.unlocked(active[1]))
    assert.ok(!job.unlocked(c.id==='mage'?'quick_slash':'ember'))
  }
})
test('all active skills resolve through the same command path, including untargeted support',()=>{
  for(const c of classes.slice(1))for(const skill of trained(c.id).job.kit.active){
    const f=field(c.id)
    f.player.hp=100
    const self=['iron_wall','mend','encore','forge_heat','hot_soup'].includes(skill)
    if(!self)f.command({kind:'select',id:f.slots[0].unit.id})
    assert.ok(f.command({kind:'cast',skill}),skill)
    f.update(.3)
    const hit=f.events.find(e=>e.kind==='impact'&&e.skill===skill)
    assert.ok(hit,skill)
    assert.equal(!!hit.support,self)
    if(hit.support==='HP')assert.equal(f.player.hp,100+hit.amount)
    assert.ok(f.cooldown(skill)>0)
  }
})
test('splash credits each kill once even when primary dies first',()=>{
  const f=field('mage')
  const [a,b]=f.slots
  b.walker=createWalker(maps.greenleaf_meadow,{x:-182,y:52})
  b.unit.position=b.walker.position
  a.unit.hp=b.unit.hp=1
  f.command({kind:'select',id:a.unit.id})
  assert.ok(f.command({kind:'cast',skill:'frost_burst'}))
  f.update(.4)
  assert.equal(f.events.filter(e=>e.kind==='death').length,2)
  assert.equal(f.events.filter(e=>e.kind==='impact').length,2)
})

import {Inventory,capacity} from '../src/simulation/items.ts'
import {wearer,checkLoadout,gear} from '../src/simulation/equipment.ts'
import {defaults,classPreset,validConfig} from '../src/simulation/auto.ts'
import {editSave} from '../src/gm/tools.ts'
import {validateSave,characterSave} from '../src/persistence.ts'

test('all starter weapons survive v7, enforce eligibility and support solo kills with learned presets',()=>{
  for(const c of classes.slice(1)){
    const p=trained(c.id)
    const b=new Inventory()
    b.issueStarter(wearer(10,c.id,initial))
    const saved=validateSave(characterSave(validateSave(null),defaults,p,initial,b))
    assert.deepEqual(saved.inventory,b.snapshot())
    assert.equal(gear[b.equipped.mainHand.id].weapon,c.weapons[0])
    assert.ok(checkLoadout(b.equipped,wearer(10,c.id==='mage'?'priest':'mage',initial)))
    const cfg=classPreset(p.job,defaults)
    assert.ok(validConfig(cfg))
    assert.deepEqual(cfg.skills,p.job.kit.active)
    const f=field(c.id,new Session(10,initial,b))
    assert.ok(f.auto.start(cfg,0))
    for(let i=0;i<40&&!f.auto.report.kills;i++)f.update(.25)
    assert.ok(f.auto.report.kills,c.name)
    assert.ok(f.events.some(e=>cfg.skills.includes(e.skill)),c.name)
  }
})
test('full bags recover the intact old sword and alternate cards on Clown change',()=>{
  const b=new Inventory()
  b.add('iron_sword',1,'Rare',4,'DG',2,{lock:true})
  b.change('mainHand',b.slots[0],wearer(10,false,initial),false,true)
  const old=b.equipped.mainHand
  b.add('silver_ring',capacity)
  const who=wearer(10,'clown',initial)
  b.issueStarter(who)
  assert.equal(b.pending,2)
  assert.equal(b.equipped.mainHand.id,'starter_throwing')
  const reloaded=Inventory.restore(b.snapshot(),Date.now(),who)
  assert.deepEqual(reloaded.snapshot().recovery[0],old)
  assert.equal(reloaded.snapshot().recovery[1].id,'starter_cards')
})
test('GM switches classes in town, resets incompatible ranks and equips the new weapon',()=>{
  const mage=characterSave(validateSave(null),defaults,trained('mage'))
  const hunter=editSave(editSave(mage,'class',1,'hunter'),'job',7,'mage')
  assert.equal(hunter.job.ranks.aimed_shot,1)
  assert.equal(hunter.inventory.equipped.mainHand.id,'starter_slingshot')
  assert.equal(Job.restore(10,hunter.job).level,7)
  assert.equal(editSave(mage,'class',1,'invalid'),undefined)
  assert.equal(editSave({...mage,map:'greenleaf_meadow'},'class',1,'hunter').job.classId,'hunter')
})
test('AUTO heals without a target, respects reserve and counts two splash kills once each',()=>{
  for(const reserve of [10,100]){
    const f=field('priest')
    f.player.hp=150
    const cfg=classPreset(f.progression.job,defaults)
    cfg.reserve=reserve
    assert.ok(f.auto.start(cfg,0))
    f.update(.3)
    assert.equal(f.player.hp>150,reserve===10)
  }
  const f=field('mage')
  const [a,b]=f.slots
  b.walker=createWalker(maps.greenleaf_meadow,{x:-182,y:52})
  b.unit.position=b.walker.position
  a.unit.hp=b.unit.hp=1
  f.auto.start(classPreset(f.progression.job,defaults),0)
  f.update(.4)
  assert.equal(f.auto.report.kills,2)
  assert.ok(f.events.some(e=>e.skill==='frost_burst'))
})

test('Clown cards use MATK for both throws and basic attacks at distance',()=>{
  const b=new Inventory(()=>.9)
  const who=wearer(10,'clown',{...initial,INT:10,AGI:5})
  b.issueStarter(who)
  b.change('mainHand',b.slots[0],who,false,true)
  for(const cast of [true,false]){
    const s=new Session(10,who.attributes,b)
    const f=field('clown',s)
    const target=f.slots[1].unit
    const start={...f.player.position}
    f.command({kind:'select',id:target.id})
    f.command(cast?{kind:'cast',skill:'trick_shot'}:{kind:'attack'})
    f.update(.45)
    assert.deepEqual(f.player.position,start)
    assert.equal(f.events.find(e=>e.kind==='impact').amount,Math.round(s.stats.matk*(cast?1.2:1)*100/105))
  }
})
test('power boosts expire and Guard reduces incoming damage',()=>{
  const f=field('craftsman')
  f.command({kind:'cast',skill:'forge_heat'})
  f.update(.5)
  f.command({kind:'select',id:f.slots[0].unit.id})
  for(let i=0;i<2;i++){
    f.command({kind:'cast',skill:'hammer_drop'})
    f.update(.5)
    for(let j=0;j<12;j++)f.update(.5)
  }
  const hits=f.events.filter(e=>e.kind==='impact'&&e.skill==='hammer_drop')
  assert.ok(hits[0].amount>hits[1].amount)
  const k=field('knight')
  k.command({kind:'cast',skill:'iron_wall'})
  k.update(.5)
  k.slots[0].unit.target='player'
  k.update(.5)
  assert.equal(k.events.find(e=>e.kind==='impact'&&e.target==='player'&&!e.support).amount,5)
})

test('v7 Hunter migration preserves upgraded instances in all containers, once',()=>{
  const p=trained('hunter')
  const b=new Inventory(()=>.6)
  b.issueStarter(wearer(50,'hunter',initial))
  const save=characterSave(validateSave(null),defaults,p,initial,b)
  delete save.hunterWeapon
  const old={...save.inventory.equipped.mainHand,id:'starter_bow',locked:true,grade:'XG',
    refinement:15,pity:2,sockets:['wolf_card',null,'rabbit_card']}
  const copy=i=>({...old,instance:i+'-0-0-0'})
  save.inventory.equipped.mainHand=old
  save.inventory.slots=Array.from({length:capacity},(_,i)=>copy(i))
  save.inventory.recovery=[copy(capacity)]
  save.inventory.warehouse=[copy(capacity+1)]
  const restored=validateSave(save)
  assert.equal(old.id,'starter_bow')
  assert.deepEqual(restored,JSON.parse(JSON.stringify({...save,hunterWeapon:2}).replaceAll('starter_bow','starter_slingshot')))
  assert.deepEqual(validateSave(restored),restored)
  restored.inventory.warehouse.push(copy(capacity+2))
  assert.deepEqual(validateSave(restored),restored)
})

test('Hunter promotions recover the slingshot and keep Archer bows and Gunner guns across reload',()=>{
  for(const [path,id] of [['archer','starter_bow'],['gunner','starter_gun']]){
    const b=new Inventory()
    b.issueStarter(wearer(50,'hunter',initial))
    const sling=b.equipped.mainHand
    const p=trained('hunter')
    assert.ok(p.job.advance(50,'silverhaven',path,true,()=>{}))
    const owner=wearer(50,path,initial)
    b.issueStarter(owner)
    assert.ok(checkLoadout({mainHand:sling},owner))
    assert.ok(checkLoadout(b.equipped,wearer(50,'hunter',initial)))
    const saved=characterSave(validateSave(null),defaults,p,initial,b)
    assert.equal(saved.inventory.equipped.mainHand.id,id)
    assert.deepEqual(saved.inventory.slots,[sling])
    assert.deepEqual(validateSave(saved),saved)
  }
})
