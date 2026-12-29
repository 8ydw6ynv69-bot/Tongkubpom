import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePack, registry, monsterAssets } from '../src/view/monsterAssets.ts'
import { monsterPose, pose, releasePoint, motionHeight } from '../src/view/monsterPose.ts'
import { actor } from '../src/simulation/entities.ts'

function fixture(id='horn_rabbit',size=256){
  const frames=Object.fromEntries(['a','b','c'].map((name,i)=>[name,{frame:{x:i*size,y:0,w:size,h:size}}]))
  const rows=Object.fromEntries(['S','SE','E','NE','N'].map(d=>[d,{frames:['a','b','c'],release:[160,100]}]))
  const clip={fps:10,rows}
  return {id,size,revision:1,foot:[120,240],scale:.25,shadow:40,motion:'walk',
    pages:[{png:'fixture',atlas:{frames}}],idle:clip,move:clip,attack:{...clip,contact:1},
    death:{fps:4,rows:{S:{frames:['c','b']}},reuse:{SE:'S',E:'S',NE:'S',N:'S',NW:'S',W:'S',SW:'S'}}}
}

test('five originals, asymmetric override, mirrored release and reused death',()=>{
  const pack=fixture()
  pack.attack.rows.NW={frames:['c','a']}
  const v=compilePack(pack)
  assert.equal(v.attack.NW.flip,false)
  assert.equal(v.attack.W.flip,true)
  assert.equal(v.attack.SW.flip,true)
  assert.deepEqual(releasePoint(v,'W',{x:100,y:50}),{x:90,y:15})
  assert.equal(v.death.NE.frames[0].name,'c')
})

test('registration checks IDs, page geometry, contact and complete rows',()=>{
  assert.throws(()=>registry([fixture(),fixture()]))
  assert.throws(()=>compilePack(fixture('unknown')))
  assert.throws(()=>compilePack(fixture('briar_king')))
  assert.equal(compilePack(fixture('briar_king',512)).pages[0].width,1536)
  for(const invalid of [p=>delete p.idle.rows.E,p=>p.attack.contact=3,p=>p.pages[0].atlas.frames.a.frame.w=1,
    p=>delete p.pages[0].atlas.frames.b,p=>p.scale=0]){
    const p=fixture()
    invalid(p)
    assert.throws(()=>compilePack(p))
  }
})

test('contact tracks simulation time, death ends without touching actor or playing on cooldown entry',()=>{
  const v=compilePack(fixture()), clock=monsterPose()
  const u=actor('test','horn_rabbit',{x:4,y:5})
  const image={texture:{},frame:{},setTexture(key,name){this.texture.key=key;this.frame.name=name},
    setOrigin(x){this.ox=x},setFlipX(){return this},setScale(){return this},setPosition(){}}
  const draw=t=>pose(image,v,u,clock,t,t,false,{x:0,y:0})
  u.facing='W'
  u.impactAt=1
  draw(.8)
  assert.equal(image.ox,1-120/256)
  assert.equal(image.frame.name,'a')
  u.impactAt=null
  draw(1)
  assert.equal(image.frame.name,'b')
  draw(1.11)
  assert.equal(image.frame.name,'c')
  assert.equal(u.hp,u.stats.maxHp)
  u.hp=0
  assert.equal(draw(2),false)
  clock.death=2
  assert.equal(draw(2),true)
  assert.equal(draw(2.5),false)
  for(const style of ['fly','walk','hover','crawl','bounce'])assert.ok(Number.isFinite(motionHeight(style,true,1)))
})

const image={naturalWidth:768,naturalHeight:256}
function manager(){
  const live=new Set()
  return {live,exists:k=>live.has(k),addAtlas:k=>live.add(k),remove:k=>live.delete(k)}
}
test('only requested species load, once per battle, then release',async()=>{
  const textures=manager()
  let count=0
  const scope=monsterAssets(textures,registry([fixture(),fixture('moss_blob')]),async()=>{count++;return image})
  await Promise.all(['horn_rabbit','horn_rabbit','briar_king'].map(scope.request))
  assert.equal(count,1)
  assert.equal(scope.ready.size,1)
  assert.equal(textures.live.size,1)
  scope.destroy()
  assert.equal(textures.live.size,0)
})

test('late decode after rapid return cannot replace or remove the new map texture',async()=>{
  const textures=manager(),packs=registry([fixture()])
  const {promise,resolve}=Promise.withResolvers()
  const old=monsterAssets(textures,packs,()=>promise)
  const pending=old.request('horn_rabbit')
  await Promise.resolve()
  old.destroy()
  const next=monsterAssets(textures,packs,async()=>image)
  await next.request('horn_rabbit')
  resolve(image)
  await pending
  assert.equal(old.ready.size,0)
  assert.equal(textures.live.size,1)
  next.destroy()
})

test('missing second page rolls back partial atlas and preserves other species',async()=>{
  const p=fixture()
  p.pages.push({png:'missing',atlas:{frames:{extra:{frame:{x:0,y:0,w:256,h:256}}}}})
  const textures=manager()
  const scope=monsterAssets(textures,registry([p,fixture('moss_blob')]),async url=>{
    if(url==='missing')throw Error()
    return image
  })
  await scope.request(p.id)
  assert.equal(scope.ready.size,0)
  assert.equal(textures.live.size,0)
  await scope.request('moss_blob')
  assert.equal(scope.ready.size,1)
  scope.destroy()
})
