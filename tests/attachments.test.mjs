import test from 'node:test'
import assert from 'node:assert/strict'
import {mirror,packWeapon,placement,profiles,supportContact,weaponFor} from '../src/character/assets.ts'
import {knight} from '../src/character/knight.ts'

const hands={right:{x:80,y:170},left:{x:110,y:170}}
const weapon={sheet:'test',frame:'fixture',pivot:[10,20],supportPivot:{x:40,y:20},
  x:0,y:0,angle:0,depth:'front'}
const held=id=>weaponFor({mainHand:{id}})
for(const [profile,id,primary] of [['slingshot','starter_slingshot','left'],['bow','starter_bow','left'],['gun','starter_gun','right'],
  ['greatsword','wooden_sword','right']]){
  test(profile+' keeps anatomical contacts through reflection and profile lookup',()=>{
    const pack={weapons:{sword:'greatsword'}}
    const cell={hands,weapon:{...weapon,profile}}
    const [other]=mirror([cell],128)
    const layer=packWeapon(pack,cell,held(id))
    const flipped=packWeapon(pack,other,held(id))
    assert.equal(layer.x,hands[primary].x)
    assert.deepEqual(layer.secondary,hands[primary==='right'?'left':'right'])
    assert.equal(flipped.x,256-layer.x)
    assert.equal(flipped.secondary.x,256-layer.secondary.x)
    assert.equal(supportContact(flipped).x,256-supportContact(layer).x)
    assert.equal(packWeapon(pack,cell,held('starter_wand')),undefined)
    assert.equal(packWeapon(pack,cell,weaponFor({})),undefined)
  })
}

test('rigid offsets, scale, depth and rotation never stretch the painted hands',()=>{
  const part={...weapon,...hands.right,secondary:hands.left}
  const profile={...profiles.sword,offset:[4,2],rotation:Math.PI/2,scale:1.5,depth:'back'}
  const layer=placement(part,profile,2)
  assert.deepEqual([layer.x,layer.y,layer.depth,layer.scale],[84,172,'back',3])
  assert.deepEqual(supportContact(layer),{x:84,y:262})
  assert.deepEqual(layer.secondary,{x:110,y:170})
  const mirrored=placement(mirror([{weapon:part}],128)[0].weapon,profile,2)
  assert.deepEqual(supportContact(mirrored),{x:172,y:262})
})

test('Knight keeps its explicit blade and separate shield at both item scales',()=>{
  for(const row of Object.values(knight.clips.slash))for(const cell of row){
    for(const [id,scale] of [['wooden_sword',.88],['iron_sword',1.1]]){
      assert.equal(packWeapon(knight,cell,held(id)),undefined)
      assert.deepEqual(placement(cell.sword,profiles.sword,held(id).visual.scale),{...cell.sword,scale})
      assert.ok(cell.shield)
    }
  }
})

test('a rigid gun aims toward the support hand without stretching to reach it',()=>{
  const layer=placement({...weapon,...hands.right,secondary:{x:80,y:220}},profiles.gun)
  assert.equal(layer.angle,Math.PI/2)
  assert.deepEqual(supportContact(layer),{x:80,y:200})
  assert.equal(layer.scale,1)
  assert.equal(placement(weapon,profiles.gun).angle,weapon.angle)
})
