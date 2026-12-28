import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {atlas, bareOutfit, hdFrame, hdFoot} from '../src/character/beginner.ts'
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

test('visible gear retains the articulated renderer',()=>{
  assert.ok(bareOutfit({}))
  for(const key of ['mainHand','offHand','chest']) assert.equal(bareOutfit({[key]:{}}),false)
})
