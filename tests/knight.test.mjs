import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {knight,knightSheets} from '../src/character/knight.ts'
import {bodyCell,weaponFor,hdAction} from '../src/character/assets.ts'
import {directions} from '../src/simulation/facing.ts'

test('ART-002 untrimmed pages, pivots and both hands cover every direction and beat',()=>{
  assert.deepEqual(knight.foot,[128,244])
  const pages=new Map(knightSheets)
  for(const {meta,frames} of pages.values()){
    const png=readFileSync('public/characters/'+meta.image)
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[meta.size.w,meta.size.h,6])
    for(const [i,{frame}] of Object.values(frames).entries()){
      assert.deepEqual(frame,{x:i%8*256,y:Math.floor(i/8)*256,w:256,h:256})
    }
  }
  for(const facing of directions){
    for(const [clip,prefix,count] of [['idle','idle',1],['walk','walk',4],['slash','attack',4]]){
      const row=knight.clips[clip][facing]
      assert.equal(row.length,count)
      for(const [i,cell] of row.entries()){
        assert.equal(cell.frame,prefix+'_'+facing+'_0'+i)
        for(const part of [cell,cell.sword,cell.shield])assert.ok(pages.get(part.sheet).frames[part.frame])
        for(const hand of [cell.sword,cell.shield]){
          assert.ok([hand.x,hand.y,...hand.pivot].every(n=>n>0 && n<256))
          assert.ok(Number.isFinite(hand.angle))
          assert.ok(['front','back'].includes(hand.depth))
        }
      }
    }
  }
})

test('Knight uses both swords, holds idle for unsupported actions and tolerates missing pages',()=>{
  for(const f of directions){
    const resolve=(action,id,ok=()=>true)=>bodyCell(knight,f,'walk',7,action,
      weaponFor(id?{mainHand:{id}}:{}).motion,ok)
    const idle=knight.clips.idle[f][0]
    for(const id of ['wooden_sword','iron_sword']){
      for(let i=0;i<4;i++)assert.equal(resolve(i,id),knight.clips.slash[f][i])
      assert.equal(resolve('locomotion',id),knight.clips.walk[f][3])
      assert.equal(resolve('skill',id),idle)
      assert.equal(resolve(2,id,c=>!c.sheet.endsWith('attack')),idle)
      assert.equal(resolve('locomotion',id,c=>!c.sheet.endsWith('walk')),idle)
      for(const page of ['walk','attack'])assert.ok(resolve('idle',id,c=>c.sheet.endsWith(page)))
      assert.equal(resolve('idle',id,()=>false),undefined)
    }
    assert.equal(resolve(1),idle)
    assert.equal(resolve(1,'starter_staff'),idle)
  }
})

import {defaults} from '../src/simulation/auto.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {Progression,maxTotal} from '../src/simulation/progression.ts'
import {Session} from '../src/simulation/session.ts'
import {Inventory} from '../src/simulation/items.ts'
import {wearer} from '../src/simulation/equipment.ts'
import {initial} from '../src/simulation/status.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {maps} from '../src/simulation/maps.ts'

for(const auto of [false,true])test('Knight starter sword follows '+(auto?'AUTO':'manual')+' impact clock',()=>{
  const progression=new Progression()
  progression.grant(maxTotal)
  assert.ok(progression.job.advance(progression.level,'silverhaven','knight',true,()=>{}))
  const bag=new Inventory()
  bag.issueStarter(wearer(progression.level,'knight',initial))
  const session=new Session(progression.level,initial,bag)
  const fight=createCombat(createWalker(maps.greenleaf_meadow,{x:-219,y:13}),
    {session,progression,random:()=>.9})
  for(const slot of fight.slots)slot.wanderAt=Infinity
  if(auto)assert.ok(fight.auto.start(defaults,0))
  else {
    fight.command({kind:'select',id:fight.slots[1].unit.id})
    fight.command({kind:'attack'})
  }
  const frames=new Set()
  for(let tick=0;tick<240;tick++){
    fight.update(1/60)
    const player=fight.player
    const action=hdAction(player,fight.time,!!fight.execution)
    if(typeof action!=='number'){
      if(frames.size)break
      continue
    }
    const cell=bodyCell(knight,player.facing,'idle',0,action,weaponFor(session.equipped).motion,()=>true)
    assert.equal(cell.sheet,knightSheets[2][0])
    frames.add(cell.frame.slice(-2))
  }
  assert.deepEqual([...frames],['00','01','02','03'])
})
