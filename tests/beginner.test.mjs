import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {atlas, punch, beginner, hdFrame, hdFoot} from '../src/character/beginner.ts'
import {directions} from '../src/simulation/facing.ts'

test('HD Beginner cells share a pivot and cover a full pose cycle in each facing',()=>{
  const png=readFileSync('public/characters/'+atlas.meta.image)
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[atlas.meta.size.w,atlas.meta.size.h])
  assert.deepEqual(hdFoot,[128,244])
  for(const facing of directions){
    const row=['S','SW','W','NW','N','NE','E','SE'].indexOf(facing)
    for(let i=0;i<8;i++){
      for(const state of ['idle','walk']){
        const col=state==='idle'?0:1+(i>>1)
        assert.deepEqual(atlas.frames[hdFrame(facing,state,i)].frame,{x:col*256,y:row*256,w:256,h:256})
      }
    }
  }
})

import {hdAction,bodyCell,weaponFor,mirror,attacks} from '../src/character/assets.ts'
import {gear} from '../src/simulation/equipment.ts'

test('equipment selects shared motions and only compatible layers',()=>{
  assert.equal(weaponFor({}).motion,'punch')
  for(const [id,item] of Object.entries(gear)){
    if(!item.weapon)continue
    const held=weaponFor({mainHand:{id}})
    assert.ok(held.motion)
    assert.equal(!!held.visual,item.weapon==='sword')
    if(held.visual)assert.equal(held.visual.scale,item.visual.scale)
  }
  assert.equal(attacks.staff,attacks.wand)
  assert.equal(attacks.hammer,attacks.pan)
  assert.equal(attacks.sword,attacks.dagger)
})

test('HD equipment, action and missing-page fallback stay on the same body',()=>{
  for(const facing of directions){
    const resolve=(action,attack,available=()=>true)=>bodyCell(beginner,facing,'walk',6,action,attack,available)
    const walk=resolve('locomotion','slash')
    assert.equal(walk.frame,facing+'_walk_3')
    assert.ok(['back','front'].includes(walk.grip.depth))
    assert.equal(resolve(1,'slash').frame,facing+'_idle')
    assert.equal(resolve('skill','cast').frame,facing+'_idle')
    assert.equal(resolve(1,'punch',c=>!c.frame.startsWith('punch')).frame,facing+'_idle')
    assert.equal(resolve('locomotion','slash',c=>c.frame.startsWith('punch')).frame,'punch_'+facing+'_0')
    assert.equal(resolve('idle','slash',()=>false),undefined)
  }
})

test('shared weapon clip supports mirrored sockets, per-frame depth and explicit directions',()=>{
  const row=beginner.clips.walk.E
  const mirrored=mirror(row,128)
  assert.deepEqual(mirrored[1].grip,{...row[1].grip,x:256-row[1].grip.x,angle:-row[1].grip.angle})
  mirrored[2].grip.depth='back'
  const pack={clips:{slash:{W:mirrored,E:row}}}
  for(const family of ['sword','dagger']){
    const sample=i=>bodyCell(pack,'W','idle',0,i,attacks[family],()=>true)
    assert.equal(sample(1).flip,true)
    assert.equal(sample(1).grip.depth,'front')
    assert.equal(sample(2).grip.depth,'back')
    assert.notEqual(sample(1).grip.x,sample(2).grip.x)
  }
})

import {defaults} from '../src/simulation/auto.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {maps} from '../src/simulation/maps.ts'

test('HD punch uses baked mirrored rows and falls back to directional idle for skills',()=>{
  const png=readFileSync('public/characters/'+punch.meta.image)
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1024,2048])
  for(const [row,facing] of ['S','SW','W','NW','N','NE','E','SE'].entries()){
    for(let i=0;i<4;i++){
      assert.deepEqual(punch.frames[hdFrame(facing,'walk',7,i)].frame,{x:i*256,y:row*256,w:256,h:256})
    }
    assert.equal(hdFrame(facing,'walk',7,hdAction({alive:true},1,true)),facing+'_idle')
  }
})

for(const auto of [false,true]) test('HD punch cycle '+(auto?'AUTO':'manual'),()=>{
  const f=createCombat(createWalker(maps.greenleaf_meadow,{x:-219,y:13}),{random:()=>.9})
  for(const s of f.slots)s.wanderAt=Infinity
  if(auto) f.auto.start(defaults,0)
  else {
    f.command({kind:'select',id:f.slots[1].unit.id})
    f.command({kind:'attack'})
  }
  const steps=[]
  for(let i=0;i<240;i++){
    const action=hdAction(f.player,f.time,!!f.execution)
    if(action!==steps.at(-1)) steps.push(action)
    if(steps.includes(3) && typeof action==='string') break
    f.update(1/60)
  }
  assert.deepEqual(steps.filter(a=>typeof a==='number'),[0,1,2,3])
  assert.equal(typeof steps.at(-1),'string')
})
