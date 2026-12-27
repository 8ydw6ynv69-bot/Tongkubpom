import test from 'node:test'
import assert from 'node:assert/strict'
import { skillBook } from '../src/simulation/skills.ts'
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
