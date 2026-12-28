import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mage,mageSheets} from '../src/character/mage.ts'
import {bodyCell,packWeapon,weaponFor,spellOrigin,hdAction} from '../src/character/assets.ts'
import {directions} from '../src/character/manifest.ts'
import {prototypeSkills} from '../src/simulation/skills.ts'
import {contact,projectile,vfx} from '../src/view/vfx.ts'

const staff=weaponFor({mainHand:{id:'starter_staff'}})
test('ART-011 pages and portrait match exported dimensions',()=>{
  assert.equal(mageSheets.length,7)
  for(const [,page] of mageSheets){
    const png=readFileSync('public/characters/'+page.meta.image)
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[page.meta.size.w,page.meta.size.h])
  }
  const portrait=readFileSync('public/characters/mage-v1/portrait.png')
  assert.deepEqual([portrait.readUInt32BE(16),portrait.readUInt32BE(20)],[512,512])
})
test('all 72 authored poses have one body, visible staff sockets and no second reflection',()=>{
  const sheets=new Map(mageSheets)
  const seen=new Set()
  assert.deepEqual(mage.foot,[128,244])
  for(const d of directions)for(const motion of ['idle','walk','cast']){
    const cells=mage.clips[motion][d]
    assert.equal(cells.length,motion==='idle'?1:4)
    for(const cell of cells){
      seen.add(cell.frame)
      assert.ok(!cell.flip && sheets.get(cell.sheet).frames[cell.frame])
      assert.equal(cell.sheet.includes('derived'),d.endsWith('E'))
      const layer=packWeapon(mage,cell,staff)
      assert.ok(!layer.mirror && sheets.get(layer.sheet).frames[layer.frame])
      assert.equal(layer.depth,d.startsWith('N')?'back':'front')
      const {x,y}=spellOrigin(layer)
      assert.ok(Math.abs(Math.hypot(x-layer.x,y-layer.y)-58*layer.scale)<2)
      assert.equal(packWeapon(mage,cell,weaponFor({})),undefined)
    }
  }
  assert.equal(seen.size,72)
})
test('orb and tip follow pivot, scale and rotation with absent sockets safe',()=>{
  const layer=packWeapon(mage,mage.clips.cast.E[2],staff)
  assert.ok(spellOrigin(layer).x>layer.x+50)
  const tip=spellOrigin({...layer,orb:undefined})
  assert.ok(tip.x>spellOrigin(layer).x)
  assert.equal(spellOrigin({...layer,orb:undefined,tip:undefined}),undefined)
})
test('Mage fallback stays HD if a casting or idle page is unavailable',()=>{
  for(const d of directions){
    assert.equal(bodyCell(mage,d,'idle',0,2,'cast',c=>!c.sheet.includes('cast')),mage.clips.idle[d][0])
    assert.equal(bodyCell(mage,d,'idle',0,'locomotion','cast',c=>c.sheet.includes('cast')),mage.clips.cast[d][0])
  }
})
for(const id of ['ember','frost_burst','meteor'])test(id+' releases before confirmed impact and recovers on its own clock',()=>{
  const skill=prototypeSkills.get(id)
  const {impact,recovery}=skill
  const run={start:0,impact,end:impact+recovery}
  assert.deepEqual([0,impact*.4,impact*.7,impact,impact+recovery*.6].map(t=>
    hdAction({alive:true},t,true,run,true)),[0,1,2,2,3])
  assert.equal(projectile('mage',undefined,skill),vfx.bolt)
  assert.equal(contact(undefined,skill),vfx.magic)
  assert.equal(contact('staff',{...skill,element:'ice'}).color,projectile('mage','staff',{...skill,element:'ice'}).color)
})
