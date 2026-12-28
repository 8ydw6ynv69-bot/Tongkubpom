import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {warrior,warriorSheets} from '../src/character/warrior.ts'
import {bodyCell,hdAction,packWeapon,supportContact,weaponFor} from '../src/character/assets.ts'
import {directions} from '../src/simulation/facing.ts'
import {prototypeSkills} from '../src/simulation/skills.ts'

test('ART-010 uses seven bounded pages and all 72 explicit anchored poses once',()=>{
  assert.deepEqual(warrior.foot,[128,244])
  const pages=new Map(warriorSheets),used=new Set()
  assert.equal(pages.size,7)
  for(const {meta,frames} of pages.values()){
    const png=readFileSync('public/characters/'+meta.image)
    const {w,h}=meta.size
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[w,h,6])
    assert.ok(Math.max(w,h)<=1280)
    for(const [i,{frame}] of Object.values(frames).entries()){
      assert.deepEqual(frame,{x:i*256%w,y:Math.floor(i*256/w)*256,w:256,h:256})
    }
  }
  for(const f of directions){
    for(const [clip,name,count] of [['idle','idle',1],['walk','walk',4],['slash','attack',4]]){
      const cells=warrior.clips[clip][f]
      assert.equal(cells.length,count)
      for(const [i,c] of cells.entries()){
        assert.equal(c.frame,name+'_'+f+'_0'+i)
        assert.equal(c.sheet,'warrior-v1-'+(f.endsWith('E')?'derived_':'')+name)
        assert.ok(!c.flip && pages.get(c.sheet).frames[c.frame])
        assert.ok(pages.get(c.weapon.sheet).frames[c.weapon.frame])
        used.add(c.frame)
      }
    }
  }
  assert.equal(used.size,72)
})

test('Warrior keeps rigid grips, depth and item scale through gear changes',()=>{
  const views=new Set()
  for(const clip of Object.values(warrior.clips))for(const f of directions)for(const c of clip[f]){
    assert.equal(packWeapon(warrior,c,weaponFor({})),undefined)
    for(const [id,scale] of [['wooden_sword',.88],['iron_sword',1.1]]){
      const p=packWeapon(warrior,c,weaponFor({mainHand:{id}}))
      views.add(p.frame)
      assert.equal(p.scale,scale)
      assert.equal(p.depth,f.startsWith('N')?'back':'front')
      assert.ok(Number.isFinite(p.angle) && p.x>0 && p.x<256 && p.y>0 && p.y<256)
      const q=supportContact(p)
      assert.ok(Math.abs(Math.hypot(q.x-p.x,q.y-p.y)-19*scale)<1e-6)
      if(p.secondary)assert.ok(Math.hypot(q.x-p.secondary.x,q.y-p.secondary.y)<8)
      else assert.equal(p.angle,c.weapon.angle)
    }
  }
  assert.deepEqual(views,new Set(['greatsword_face','greatsword_oblique','greatsword_edge']))
})

test('Warrior holds HD for unsupported actions and missing motion pages',()=>{
  for(const f of directions){
    const idle=warrior.clips.idle[f][0]
    for(const motion of ['punch','cast','slash']){
      assert.equal(bodyCell(warrior,f,'idle',0,2,motion,c=>!c.sheet.endsWith('attack')),idle)
    }
    assert.equal(bodyCell(warrior,f,'walk',7,'locomotion','slash',()=>true),warrior.clips.walk[f][3])
    assert.equal(bodyCell(warrior,f,'idle',0,'skill','slash',()=>true),idle)
  }
})

for(const id of ['quick_slash','cross_blade','rising_strike'])test(id+' follows execution impact and recovery',()=>{
  const {impact,recovery}=prototypeSkills.get(id)
  const timing={start:0,impact,end:impact+recovery}
  const player={alive:true}
  for(const [i,time] of [0,impact*.6,impact,impact+recovery*.6].entries()){
    const action=hdAction(player,time,true,timing)
    assert.equal(bodyCell(warrior,'SE','idle',0,action,'slash',()=>true),warrior.clips.slash.SE[i])
    assert.equal(hdAction(player,time,true),'skill')
  }
  assert.equal(hdAction({alive:false},impact,true,timing),'idle')
})
