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
  for(const [weapon,id] of Object.entries({slingshot:'pellet',bow:'arrow',gun:'bullet',throwing:'knife',cards:'card',staff:'bolt',wand:'bolt'}))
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
  effects.show({kind:'swing',time:1},player,target,'hunter','slingshot')
  player.impactAt=1.4
  calls.length=0
  effects.update(1.2,player,false,false)
  assert.deepEqual(calls,[['clear']])
  const release=1+.4*.58
  effects.update(release,player,false,false,{x:11,y:-24},{x:1,y:2})
  assert.deepEqual(calls.find(c=>c[0]==='translateCanvas'),['translateCanvas',12,0])
  calls.length=0
  target.position.x=100
  effects.update((release+1.4)/2,player,false,false,{x:50,y:5})
  assert.ok(Math.abs(calls.find(c=>c[0]==='translateCanvas')[1]-56)<1e-6)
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

test('Mage charge follows the hand then freezes the launch point until impact',()=>{
  for(const low of [false,true]){
    const {effects,calls,player,target}=fixture(low)
    effects.show({kind:'swing',skill:'ember',time:0},player,target,'mage','staff')
    const draw=(time,x)=>{
      calls.length=0
      effects.update(time,player,false,true,{x,y:-32})
      return calls.filter(c=>c[0]==='translateCanvas').at(-1)
    }
    assert.deepEqual(draw(.04,10),['translateCanvas',10,-10])
    assert.equal(calls.filter(c=>c[0]==='fillCircle').length,low?2:6)
    const release=.12*.58
    assert.deepEqual(draw(release,20),['translateCanvas',20,-10])
    const [,x,y]=draw((release+.12)/2,40)
    assert.ok(Math.abs(x-50)<1e-6 && Math.abs(y+5)<1e-6)
    assert.equal(draw(.13,0),undefined)
    assert.equal(target.hp,100)
  }
})

test('unarmed skill falls back to chest and interrupted preparation cancels pending flight',()=>{
  const {effects,calls,player,target}=fixture()
  effects.show({kind:'swing',skill:'meteor',time:0},player,target,'mage')
  effects.update(.06,player,false,true)
  assert.deepEqual(calls.filter(c=>c[0]==='translateCanvas').at(-1),['translateCanvas',0,0])
  calls.length=0
  effects.update(.08,player,false,false)
  effects.update(.15,player,false,false)
  assert.deepEqual(calls,[['clear'],['clear']])
})

test('Mend charges at the rendered wand without a projectile or speculative healing',()=>{
  const {effects,calls,player}=fixture()
  const skill=prototypeSkills.get('mend')
  effects.show({kind:'swing',time:0,skill:'mend'},player,player,'priest','wand')
  effects.update(skill.impact*.3,player,false,true,{x:17,y:-38})
  assert.deepEqual(calls.filter(c=>c[0]==='translateCanvas'),[['translateCanvas',0,22],['translateCanvas',17,-16]])
  assert.ok(!calls.some(c=>c[0]==='fillRect'))
  calls.length=0
  effects.update(skill.impact*.8,player,false,true)
  assert.ok(calls.filter(c=>c[0]==='save').length<=1)
  calls.length=0
  effects.update(skill.impact*.9,player,false,false)
  assert.deepEqual(calls,[['clear']])
})

test('confirmed support follows the recipient and stays bounded at both quality levels',()=>{
  for(const low of [false,true])for(const support of ['HP','Guard','Power']){
    const {effects,calls,player,target}=fixture(low)
    for(let i=0;i<1000;i++)effects.show({kind:'impact',time:0,support,amount:support==='HP'?12:0},player,target,'priest','wand')
    target.position.x=97
    effects.update(.1,player,false,false)
    const slots=low?6:16
    assert.deepEqual(calls.filter(c=>c[0]==='translateCanvas'),Array(slots).fill(['translateCanvas',97,support==='Guard'?0:17]))
    const symbol=support==='HP'?'fillRect':support==='Guard'?'strokeTriangle':'strokeEllipse'
    assert.ok(calls.some(c=>c[0]===symbol))
    assert.equal(calls.filter(c=>c[0]==='fillCircle').length,!low&&support==='HP'?slots*6:0)
    calls.length=0
    effects.update(1,player,false,false)
    assert.deepEqual(calls,[['clear']])
  }
})

for(const [job,weapon,ids] of [
  ['hunter','slingshot',['aimed_shot','volley','pierce']],
  ['clown','throwing',['trick_shot','fan_throw']],
])test(job+' skills use the release socket and cancel cleanly before release',()=>{
  for(const id of ids){
    const {effects,calls,player,target}=fixture()
    const {impact}=prototypeSkills.get(id)
    const swing={kind:'swing',time:0,skill:id}
    effects.show(swing,player,target,job,weapon)
    effects.update(impact*.4,player,false,false)
    calls.length=0
    effects.update(impact*.7,player,false,true)
    assert.deepEqual(calls,[['clear']])
    effects.show({...swing,time:1},player,target,job,weapon)
    effects.update(1+impact*.58,player,false,true,{x:-8,y:-25})
    assert.ok(calls.some(([op,x,y])=>op==='translateCanvas' && x===-8 && y===-3))
  }
})
