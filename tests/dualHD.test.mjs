import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {craftsman,craftsmanSheets} from '../src/character/craftsman.ts'
import {clown,clownSheets} from '../src/character/clown.ts'
import {cook,cookSheets} from '../src/character/cook.ts'
import {hunter,hunterSheets} from '../src/character/hunter.ts'
import {bodyCell,packWeapon,weaponFor,hdAction,supportContact} from '../src/character/assets.ts'
import {releaseProfile,timedRecovery} from '../src/character/casting.ts'
import {directions} from '../src/simulation/facing.ts'
import {activeIds,prototypeSkills} from '../src/simulation/skills.ts'
import {defaults} from '../src/simulation/auto.ts'
import {createCombat} from '../src/simulation/combat.ts'
import {Progression} from '../src/simulation/progression.ts'
import {Session} from '../src/simulation/session.ts'
import {Inventory} from '../src/simulation/items.ts'
import {wearer} from '../src/simulation/equipment.ts'
import {initial} from '../src/simulation/status.ts'
import {createWalker} from '../src/simulation/navigation.ts'
import {maps} from '../src/simulation/maps.ts'

for(const [job,pack,sheets,family,motion] of [
  ['craftsman',craftsman,craftsmanSheets,'hammer','heavy'],
  ['hunter',hunter,hunterSheets,'slingshot','draw'],
  ['clown',clown,clownSheets,'throwing','throw'],
  ['cook',cook,cookSheets,'pan','heavy'],
]){
  const held=weaponFor({mainHand:{id:'starter_'+family}})
  const releasing=!!releaseProfile(job)
  test(job+' has 72 anchored poses, valid separate attachments and same-body fallback',()=>{
    assert.deepEqual(pack.foot,[128,244])
    const pages=new Map(sheets),seen=new Set()
    assert.equal(pages.size,7)
    for(const {meta} of pages.values()){
      const png=readFileSync('public/characters/'+meta.image)
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[meta.size.w,meta.size.h,6])
    }
    const portrait=readFileSync('public/characters/'+job+'-v1/portrait.png')
    assert.deepEqual([portrait.readUInt32BE(16),portrait.readUInt32BE(20)],[512,512])
    for(const d of directions)for(const state of ['idle','walk',motion]){
      const cells=pack.clips[state][d]
      assert.equal(cells.length,state==='idle'?1:4)
      for(const [i,cell] of cells.entries()){
        const action=state===motion?i:'locomotion'
        assert.equal(bodyCell(pack,d,state,2*i,action,held.motion,()=>true),cell)
        assert.equal(cell.frame,(state===motion?'attack':state)+'_'+d+'_0'+i)
        assert.ok(pages.get(cell.sheet).frames[cell.frame])
        seen.add(cell.frame)
        const layer=packWeapon(pack,cell,held)
        if(state===motion && releasing && i===2)assert.ok(cell.release.every(Number.isFinite))
        if(state==='throw' && i>=2)assert.equal(layer,undefined)
        if(!layer && state==='throw' && i>=2)continue
        if(!layer && ['cook','clown'].includes(job) && (
          (job==='clown' && state==='idle' && ['W','E'].includes(d)) ||
          (state==='walk' && d.startsWith('N') && i%2 && !(job==='clown' && d==='N' && i===1))
        ))continue
        assert.ok(layer,cell.frame)
        assert.ok(pages.get(layer.sheet).frames[layer.frame])
        assert.equal(layer.depth,d.startsWith('N')?'back':'front')
        assert.ok(Number.isFinite(layer.angle) && layer.scale>0)
        assert.equal(packWeapon(pack,cell,weaponFor({})),undefined)
        assert.equal(bodyCell(pack,d,'idle',0,1,'punch',()=>true),pack.clips.idle[d][0])
        assert.equal(bodyCell(pack,d,'idle',0,'skill',motion,c=>c===cell),cell)
        if(state==='draw' && i===1){
          const pouch=supportContact(layer)
          assert.ok(Math.hypot(pouch.x-layer.secondary.x,pouch.y-layer.secondary.y)<.01)
          assert.ok(layer.frame.startsWith('slingshot_drawn'))
        }
        if(state==='draw' && i===2)assert.ok(cell.release[1]<layer.y)
      }
    }
    assert.equal(seen.size,72)
  })
  for(const id of activeIds(job))test(id+' follows the skill deadline through recovery',()=>{
    const {impact,recovery}=prototypeSkills.get(id)
    assert.ok(timedRecovery(job))
    const run={start:0,impact,end:impact+recovery}
    const frames=[0,impact*.5,impact,impact+recovery*.65].map(t=>hdAction({alive:true},t,true,run,releasing))
    assert.deepEqual(frames,[0,1,2,3])
  })
  for(const auto of [false,true])test(job+(auto?' AUTO':' manual')+' uses all four attack frames',()=>{
    const progression=new Progression()
    progression.grant(2310)
    assert.equal(progression.level,10)
    assert.ok(progression.job.advance(10,'silverhaven',job,true,()=>{}))
    const bag=new Inventory()
    bag.issueStarter(wearer(10,job,initial))
    const session=new Session(10,initial,bag)
    const fight=createCombat(createWalker(maps.greenleaf_meadow,{x:-219,y:13}),{session,progression,random:()=>.9})
    for(const slot of fight.slots)slot.wanderAt=Infinity
    if(auto)assert.ok(fight.auto.start(defaults,0))
    else {
      fight.command({kind:'select',id:fight.slots[1].unit.id})
      fight.command({kind:'attack'})
    }
    const seen=new Set()
    for(let i=0;i<240;i++){
      fight.update(1/60)
      const a=hdAction(fight.player,fight.time,false,undefined,releasing,job==='cook')
      if(typeof a==='number'){
        const cell=bodyCell(pack,fight.player.facing,'idle',0,a,weaponFor(session.equipped).motion,()=>true)
        seen.add(cell.frame.slice(-2))
      }
    }
    assert.deepEqual([...seen],['00','01','02','03'])
  })
}

test('Cook basic impact pose starts at contact and stays through the first recovery ticks',()=>{
  const player={alive:true,impactAt:.2,readyAt:1,stats:{impact:.2,aspd:1}}
  const frame=t=>hdAction(player,t,false,undefined,false,true)
  assert.equal(frame(.19),1)
  player.impactAt=null
  assert.equal(frame(.2),2)
  assert.equal(frame(.27),3)
})

test('east and west release points reflect once, including the empty knife hand',()=>{
  for(const [pack,motion] of [[clown,'throw'],[hunter,'draw']]){
    for(const prefix of ['','N','S']){
      const [x,y]=pack.clips[motion][prefix+'W'][2].release
      assert.deepEqual(pack.clips[motion][prefix+'E'][2].release,[255-x,y])
    }
  }
})
