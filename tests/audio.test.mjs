import test from 'node:test'
import assert from 'node:assert/strict'
import {preferences,audio} from '../src/audio/audio.ts'
import {weapons,effects,motifs,render,loop,scores,identity,creature} from '../src/audio/voices.ts'
import {roster} from '../src/simulation/bestiary.ts'

const context={createBuffer:(_,size)=>{
  const samples=new Float32Array(size)
  return {getChannelData:()=>samples}
}}
function audible(buffer){
  const samples=buffer.getChannelData(0)
  assert.ok(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<=1))
  assert.ok(samples.some(x=>Math.abs(x)>.01))
  assert.ok(Math.abs(samples[0]-samples.at(-1))<.001)
}
test('settings tolerate damaged storage and clamp channels independently',()=>{
  const defaults=preferences('{')
  const value=preferences('{"bgm":{"volume":111,"mute":true},"ui":{"volume":"1"}}')
  assert.deepEqual(value.bgm,{volume:100,mute:true})
  assert.deepEqual(value.ui,defaults.ui)
  assert.doesNotThrow(()=>audio.play('base'))
})
test('distinct weapon voices and reward PCM',()=>{
  assert.equal(identity('hunter','starter_slingshot'),'hunter')
  assert.equal(identity('beginner','wooden_sword'),'wood')
  assert.equal(identity('beginner'),'punch')
  assert.equal(new Set(Object.values(weapons).map(w=>JSON.stringify(w))).size,11)
  for(const v of [...Object.values(weapons).flat(),...Object.values(effects)])audible(render(context,v))
  for(const notes of Object.values(motifs))audible(render(context,{notes}))
})
test('every roster member has a voice for each reaction',()=>{
  for(const id of Object.values(roster).flat())for(const event of ['idle','attack','damage','death','roar'])
    audible(render(context,creature(id,event)))
})
test('all regions and boss have bounded, audible loops with quiet seams',()=>{
  for(const id of ['silverhaven',...Object.keys(roster),'boss']){
    assert.ok(scores[id])
    audible(loop(context,id,false))
    if(id!=='boss')audible(loop(context,id,true))
  }
})
