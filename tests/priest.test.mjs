import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {priest,priestSheets} from '../src/character/priest.ts'
import {bodyCell,packWeapon,weaponFor,spellOrigin,hdAction} from '../src/character/assets.ts'
import {castingProfile} from '../src/character/casting.ts'
import {directions} from '../src/character/manifest.ts'
import {prototypeSkills} from '../src/simulation/skills.ts'
import {magicEffects,contact,projectile,vfx} from '../src/view/vfx.ts'

const wand=weaponFor({mainHand:{id:'starter_wand'}})
test('ART-012 runtime pages match declared atlas and portrait sizes',()=>{
  assert.equal(priestSheets.length,7)
  function size(path){
    const png=readFileSync('public/characters/'+path)
    return [png.readUInt32BE(16),png.readUInt32BE(20)]
  }
  for(const [,page] of priestSheets)assert.deepEqual(size(page.meta.image),[page.meta.size.w,page.meta.size.h])
  assert.deepEqual(size('priest-v1/portrait.png'),[512,512])
})
test('Priest uses all 72 cells exactly once with the supplied three wand views',()=>{
  const sheets=new Map(priestSheets),seen=new Set(),views=new Set()
  assert.deepEqual(priest.foot,[128,244])
  for(const d of directions)for(const motion of ['idle','walk','cast']){
    const cells=priest.clips[motion][d]
    assert.equal(cells.length,motion==='idle'?1:4)
    for(const [i,cell] of cells.entries()){
      const action=motion==='cast'?i:'locomotion'
      assert.equal(bodyCell(priest,d,motion==='walk'?'walk':'idle',2*i,action,'cast',()=>true),cell)
      seen.add(cell.frame)
      assert.equal(cell.frame,motion+'_'+d+'_0'+i)
      assert.ok(!cell.flip && sheets.get(cell.sheet).frames[cell.frame])
      assert.equal(cell.sheet.includes('derived'),d.endsWith('E'))
      const layer=packWeapon(priest,cell,wand)
      views.add(layer.frame)
      assert.ok(!layer.mirror && sheets.get(layer.sheet).frames[layer.frame])
      assert.equal(layer.depth,d.startsWith('N')?'back':'front')
      assert.equal(layer.scale,1)
      const {x,y}=spellOrigin(layer)
      assert.ok(Math.abs(Math.hypot(x-layer.x,y-layer.y)-42)<1e-6)
      assert.equal(packWeapon(priest,cell,weaponFor({})),undefined)
      assert.equal(packWeapon(priest,cell,weaponFor({mainHand:{id:'starter_staff'}})),undefined)
    }
  }
  assert.equal(seen.size,72)
  assert.deepEqual([...views].sort(),['wand_edge','wand_face','wand_oblique'])
})
test('Priest release follows the sun center, then tip, then renderer fallback',()=>{
  for(const d of ['E','W']){
    const layer=packWeapon(priest,priest.clips.cast[d][2],wand)
    const sign=d==='E'?1:-1
    assert.deepEqual(spellOrigin({...layer,orb:[]}),spellOrigin({...layer,orb:undefined}))
    assert.ok((spellOrigin(layer).x-layer.x)*sign>41)
    assert.ok((spellOrigin({...layer,orb:undefined}).x-layer.x)*sign>59)
    assert.equal(spellOrigin({...layer,orb:undefined,tip:undefined}),undefined)
    assert.equal(bodyCell(priest,d,'idle',0,2,'cast',c=>!c.sheet.includes('cast')),priest.clips.idle[d][0])
  }
})
for(const id of ['smite','mend','halo'])test(id+' uses shared cast timing and correct holy delivery',()=>{
  const skill=prototypeSkills.get(id)
  const {impact,recovery}=skill
  assert.equal(castingProfile('priest'),castingProfile('mage'))
  const run={start:0,impact,end:impact+recovery}
  assert.deepEqual([0,impact*.4,impact*.7,impact+recovery*.6].map(t=>
    hdAction({alive:true},t,true,run,true)),[0,1,2,3])
  const holy=magicEffects(skill,'priest')
  assert.notEqual(holy.magic,vfx.magic)
  assert.equal(projectile('priest','wand',skill),id==='mend'?undefined:holy.bolt)
  assert.equal(contact('wand',skill,id==='mend'?'HP':undefined,'priest'),id==='mend'?vfx.heal:holy.magic)
})
