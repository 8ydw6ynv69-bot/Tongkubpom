import test from 'node:test'
import assert from 'node:assert/strict'
import { atmosphere } from '../src/view/atmosphere.ts'

test('snow obeys the viewport, adaptive particle budget and update interval',()=>{
  let visible=true, flakes=0, clears=0
  const graphics={
    setDepth(depth){assert.equal(depth,-800);return this},
    setName(){return this},
    clear(){clears++;flakes=0},
    fillStyle(){return this},
    fillCircle(){flakes++},
  }
  const scene={add:{graphics:()=>graphics},cameras:{main:{worldView:{contains:()=>visible}}}}
  const air=atmosphere(scene,'frostpeak_mountains',[])
  air.update(0,false)
  assert.equal(flakes,32)
  air.update(50,true)
  assert.equal(flakes,16)
  visible=false
  air.update(150,true)
  assert.equal(clears,2)
  air.update(175,true)
  assert.equal(flakes,0)
  assert.equal(clears,3)
})
