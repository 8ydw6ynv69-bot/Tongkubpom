import test from 'node:test'
import assert from 'node:assert/strict'
import {actor,monsters} from '../src/simulation/entities.ts'
import {roster} from '../src/simulation/bestiary.ts'
import {monsterHeight,playerHeight} from '../src/simulation/monsterScale.ts'
import {compilePack} from '../src/view/monsterAssets.ts'
import {pipiyo} from '../src/view/pipiyo.ts'
import {monsterPose,pose} from '../src/view/monsterPose.ts'
import {audio} from '../src/audio/audio.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {maps} from '../src/simulation/maps.ts'
import {spawnMonster} from '../src/gm/tools.ts'
import {defaults} from '../src/simulation/auto.ts'

test('all 36 field IDs including Pipiyo use standard visible heights',()=>{
  const ids=Object.values(roster).flat()
  assert.equal(new Set(ids).size,36)
  assert.ok(ids.includes('greenleaf_slime') && defaults.types.includes('greenleaf_slime'))
  for(const list of Object.values(roster)){
    const ranges=[[35,45],[50,70],[75,90],[100,130],[80,100],list[5]==='abyss_dragon'?[200,300]:[130,180]]
    list.forEach((id,i)=>{
      const h=100*monsterHeight(id)/playerHeight
      assert.ok(h>=ranges[i][0] && h<=ranges[i][1],id)
    })
  }
  assert.equal(Object.keys(monsters).length,36)
  assert.ok(Math.abs(pipiyo.scale*130/playerHeight-.4)<.001)
})
test('shared renderer mirrors all clips and keeps hit motion out of the simulation',()=>{
  const v=compilePack(pipiyo),clock=monsterPose()
  const u=actor('bird','greenleaf_slime',Object.freeze({x:20,y:30}))
  const image={texture:{},frame:{},setTexture(key,name){this.texture.key=key;this.frame.name=name},
    setFlipX(flip){this.flipX=flip;return this},setOrigin(){},setScale(x,y){this.scale=[x,y];return this},
    setPosition(x,y){this.xy=[x,y]}}
  const draw=t=>pose(image,v,u,clock,t,t,false,{x:3,y:0})
  for(const row of [v.idle,v.move,v.attack,v.hit,v.death]){
    for(const dir of ['W','SW','NW'])assert.ok(row[dir].flip)
    for(const dir of ['E','SE','NE','N','S'])assert.ok(!row[dir].flip)
  }
  u.facing='W'
  draw(0)
  assert.equal(image.frame.name,'idle_0')
  u.state='wander'
  draw(.2)
  assert.match(image.frame.name,/^walk_/)
  u.impactAt=1
  draw(1)
  assert.equal(image.frame.name,'attack_3')
  clock.hit=1
  draw(1.06)
  assert.equal(image.frame.name,'hit_0')
  assert.equal(image.xy[0],23)
  assert.notEqual(image.scale[0],image.scale[1])
  u.hp=0
  clock.death=2
  draw(2.3)
  assert.equal(image.frame.name,'death_1')
  assert.equal(draw(2.5),false)
  assert.deepEqual(u.position,{x:20,y:30})
})
test('GM spawn, scaled picking and opt-in Auto Farm',()=>{
  const fight=createCombat(createWalker(maps.greenleaf_meadow,{x:600,y:14}))
  assert.ok(spawnMonster(fight,'greenleaf_slime'))
  const u=fight.slots.at(-1).unit
  assert.equal(fight.pick(u.position,22),u)
  assert.ok(fight.auto.start({...defaults,types:['greenleaf_slime']},0))
  assert.ok(fight.auto.eligible(u))
})
test('chirps share a cooldown even across different combat events',()=>{
  const instance=new audio.constructor()
  instance.ctx={currentTime:1}
  const cues=[]
  instance.emit=id=>cues.push(id)
  for(const event of ['attack','damage','idle'])instance.monster('greenleaf_slime',event,2)
  instance.ctx.currentTime=1.46
  instance.monster('greenleaf_slime','death',2)
  assert.deepEqual(cues,['chickenattack','chickendeath'])
})

import {validateSave} from '../src/persistence.ts'
test('old prototype filters migrate without duplicating the original slime',()=>{
  const auto=structuredClone(defaults)
  auto.types.push('pipiyo')
  auto.farm.exclude=['pipiyo']
  auto.profiles=[{name:'test',settings:structuredClone(auto)}]
  const save=validateSave({version:2,map:'greenleaf_meadow',position:{x:-320,y:14},zoom:1,auto})
  assert.deepEqual(save.auto.types,defaults.types)
  assert.deepEqual(save.auto.profiles[0].settings.farm.exclude,['greenleaf_slime'])
  assert.ok(!Object.hasOwn(monsters,'pipiyo'))
})
