import test from 'node:test'
import assert from 'node:assert/strict'
import {contact,projectile,vfx} from '../src/view/vfx.ts'
import {combatEffects} from '../src/view/effects.ts'
import {prototypeSkills} from '../src/simulation/skills.ts'

test('weapon and support profiles override inherited sword templates',()=>{
  assert.equal(contact(),vfx.punch)
  assert.equal(contact('sword'),vfx.slash)
  assert.equal(contact('sword',prototypeSkills.get('cross_blade')),vfx.cross)
  assert.equal(contact('sword',prototypeSkills.get('rising_strike')),vfx.rise)
  for(const weapon of ['hammer','pan'])assert.equal(contact(weapon),vfx.heavy)
  assert.equal(contact('cards',prototypeSkills.get('trick_shot')),vfx.magic)
  assert.equal(contact('staff',prototypeSkills.get('ember')),vfx.magic)
  for(const [tag,p] of [['HP',vfx.heal],['Power',vfx.buff],['Guard',vfx.guard]])
    assert.equal(contact('sword',undefined,tag),p)
})

test('ranged attacks use the equipped weapon and respect self and melee skills',()=>{
  for(const [weapon,id] of Object.entries({bow:'arrow',gun:'bullet',throwing:'knife',cards:'card',staff:'bolt',wand:'bolt'}))
    assert.equal(projectile('',weapon),vfx[id])
  assert.equal(projectile('gambler','dagger'),vfx.card)
  assert.equal(projectile('priest','wand',prototypeSkills.get('mend')),undefined)
  assert.equal(projectile('assassin','dual_daggers',prototypeSkills.get('twin_fang')),undefined)
})

function fixture(low=false){
  const calls=[]
  function object(){
    return new Proxy({}, {get(obj,key,receiver){if(key in obj)return obj[key];return (...args)=>{calls.push([key,...args]);return receiver}}})
  }
  const effects=combatEffects({textures:{exists:()=>true},add:{image:object,graphics:object}},low)
  const player={type:'player',alive:true,position:{x:0,y:22},stats:{impact:.4}}
  const target={type:'slime',alive:true,position:{x:80,y:17},hp:100}
  return {effects,calls,player,target}
}

test('flight follows the original actor until the attack deadline without applying hits',()=>{
  const {effects,calls,player,target}=fixture()
  effects.show({kind:'swing',time:1},player,target,'hunter','bow')
  target.position.x=100
  effects.update(1.2,player,false,false)
  assert.ok(Math.abs(calls.find(c=>c[0]==='translateCanvas')[1]-50)<1e-6)
  calls.length=0
  effects.update(1.41,player,false,false)
  assert.deepEqual(calls,[['clear']])
  assert.equal(target.hp,100)
  assert.deepEqual(player.position,{x:0,y:22})
})

test('critical overlays and particles stay bounded, expire and release scene objects',()=>{
  for(const low of [false,true]){
    const {effects,calls,player,target}=fixture(low)
    const count=key=>calls.filter(c=>c[0]===key).length
    const hit={kind:'impact',time:0,amount:1,critical:true}
    effects.show(hit,player,target,'beginner')
    effects.update(.05,player,false,false)
    assert.equal(count('save'),2)
    assert.equal(count('fillTriangle'),low?8:17)
    calls.length=0
    for(let i=0;i<5000;i++)effects.show(hit,player,target,'beginner')
    effects.update(.1,player,false,false)
    assert.equal(count('save'),low?6:16)
    assert.equal(count('restore'),count('save'))
    calls.length=0
    effects.update(1,player,false,false)
    assert.equal(count('save'),0)
    effects.destroy()
    assert.equal(count('destroy'),5)
  }
})

test('cross strikes turn with the target, stagger and hide after recovery',()=>{
  const {effects,calls,player,target}=fixture()
  target.position={x:0,y:60}
  effects.show({kind:'impact',skill:'cross_blade',amount:20,time:1},player,target,'warrior','sword')
  const rotations=()=>calls.filter(c=>c[0]==='setRotation')
  effects.update(1,player,false,false)
  assert.equal(rotations().length,1)
  assert.equal(rotations()[0][1],Math.PI/2+vfx.cross.direction)
  calls.length=0
  effects.update(1.08,player,false,false)
  assert.equal(rotations().length,2)
  calls.length=0
  effects.update(1.4,player,false,false)
  assert.equal(rotations().length,0)
})

test('interrupted casting clears the ring and support only appears on confirmed events',()=>{
  const {effects,calls,player}=fixture()
  const event={kind:'swing',skill:'mend',time:1}
  effects.show(event,player,player,'priest','wand')
  effects.update(1.03,player,false,true)
  assert.equal(calls.filter(c=>c[0]==='strokeEllipse').length,1)
  calls.length=0
  effects.update(1.05,player,false,false)
  assert.deepEqual(calls,[['clear']])
  effects.show({...event,kind:'impact',support:'HP',amount:0},player,player,'priest','wand')
  effects.update(1.15,player,false,false)
  assert.equal(calls.filter(c=>c[0]==='fillRect').length,2)
})
