import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Appearance, canRender, directions, novice, resolvePart, usableFrame, validManifest } from '../src/character/manifest.ts'
import { facingFor, Pose, standard } from '../src/character/pose.ts'
import { spawn, town } from '../src/simulation/town.ts'
import { createWalker } from '../src/simulation/navigation.ts'
import { validateSave } from '../src/persistence.ts'

test('atlas on disk matches schema, frame bounds and anchors', () => {
  const png = readFileSync('public'+novice.atlas.url)
  assert.equal(png.toString('ascii',1,4),'PNG')
  assert.ok(canRender(novice,png.readUInt32BE(16),png.readUInt32BE(20)))
  for (const part in novice.atlas.parts) assert.ok(usableFrame(novice,part))
  for (const name in novice.parts) for(let i=0;i<5;i++) assert.ok(resolvePart(novice,name,i))
})

test('invalid versions, clip timing, anchors, joints and frames select the fallback', () => {
  for (const corrupt of [
    m => m.version++,
    m => m.parts.base.frames[0]='unknown',
    m => m.parts.coat.joint='missing',
    m => m.atlas.parts.face0[2]=5000,
    m => m.clips.walk.frameMs=0,
    m => m.clips.idle.frames=[],
    m => m.clips.idle.order.S.push('face'),
    m => m.foot=[0,NaN],
    m => delete m.parts.base,
  ]) {
    const m = structuredClone(novice)
    corrupt(m)
    assert.equal(validManifest(m),false)
  }
  assert.equal(canRender(novice,0,0),false)
  assert.equal(canRender(novice,512,512),false)
})

test('missing optional pieces are skipped and explicit fallback art resolves', () => {
  const m = structuredClone(novice)
  delete m.parts.shield
  delete m.atlas.parts.sword
  assert.ok(validManifest(m))
  assert.equal(resolvePart(m,'shield',2),undefined)
  assert.equal(resolvePart(m,'sword',0),undefined)
  m.parts.sword.fallback='glove'
  assert.equal(resolvePart(m,'sword',1),'glove')
})

test('appearance toggles and swaps are independent and reject unknown artwork', () => {
  const a = new Appearance(novice)
  const b = new Appearance(novice)
  a.visible('weapon',false)
  assert.equal(a.frame('sword',0),undefined)
  assert.equal(b.frame('sword',0),'sword')
  assert.equal(a.frame('shield',0),'shield')
  a.visible('weapon',true)
  assert.equal(a.replace('sword','missing'),false)
  assert.equal(a.frame('sword',0),'sword')
  assert.ok(a.replace('sword','shield'))
  assert.equal(a.frame('sword',0),'shield')
  assert.ok(a.replace('sword'))
  assert.equal(a.frame('sword',0),'sword')
})

test('each facing preserves hand identity and correct near/far occlusion', () => {
  for (const clip of Object.values(novice.clips)) {
    for (const d of directions) {
      const order = clip.order[d]
      assert.deepEqual(new Set(order),new Set(Object.keys(novice.parts)))
      assert.equal(order[0],'shade')
      const near = name => order.indexOf(name)>order.indexOf('coat')
      assert.equal(near('sword'),['S','SE','E','NE'].includes(d))
      assert.equal(near('shield'),['S','SW','W','NW'].includes(d))
    }
  }
})

test('all eight headings and stops retain facing without restarting the walk', () => {
  const pose = new Pose(novice)
  pose.advance('S','walk',95,standard)
  for (const [i,d] of directions.entries()) {
    const angle = i*Math.PI/4
    assert.equal(facingFor(Math.sin(angle),Math.cos(angle),'W'),d)
    assert.equal(facingFor(0,0,d),d)
    pose.advance(d,'walk',0,standard)
    assert.equal(pose.frame,1)
    assert.equal(pose.view,Math.min(i,8-i))
  }
})

test('all sockets stay synchronized through turns, transitions and all key poses', () => {
  const pose = new Pose(novice)
  for (const d of directions) for (const state of ['walk','idle']) {
    const frames = new Set()
    for (let i=0;i<120;i++) {
      pose.advance(d,state,18,standard,true)
      frames.add(pose.frame)
      const { blade, guard, handL, handR, foot } = pose.points
      assert.deepEqual([blade.x,blade.y,guard.x,guard.y],[handR.x,handR.y,handL.x,handL.y])
      assert.deepEqual([foot.x,foot.y],[0,0])
      assert.ok(Object.values(pose.points).every(t=>Object.values(t).every(Number.isFinite)))
    }
    assert.equal(frames.size,novice.clips[state].frames.length)
  }
})

test('animation quality does not affect navigation or saved position and zoom', () => {
  for (const hz of [10,30,60]) {
    const pose = new Pose(novice)
    const walker = createWalker(town,spawn)
    const goal = {x:0,y:-115}
    walker.select(goal)
    for (let i=0;i<180;i++) {
      const prev = walker.position
      walker.update({x:0,y:0},1/60)
      const { x,y } = walker.position
      pose.advance(facingFor(x-prev.x,y-prev.y,pose.facing),walker.destination?'walk':'idle',1000/60,{...standard,hz})
    }
    const save = {version:1,zoom:1.6,position:walker.position}
    assert.deepEqual(validateSave(save),{...save,position:goal})
  }
})

test('distinct skill strokes keep the sword on the hand in every direction',()=>{
  const pose=new Pose(novice)
  for (const direction of directions) {
    const angles=new Set()
    for(const motion of ['sweep','cross','rise']) {
      pose.stroke(motion,1,.35)
      pose.advance(direction,'idle',40,standard,true)
      const {handR,blade}=pose.points
      assert.deepEqual([blade.x,blade.y],[handR.x,handR.y])
      assert.ok(Number.isFinite(blade.angle))
      angles.add(blade.angle)
    }
    assert.equal(angles.size,3)
  }
})
