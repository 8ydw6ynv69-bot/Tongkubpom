import { distance, monsters, type Actor, type Species } from './entities.ts'
import { safeEdge } from './maps.ts'
import type { Point } from './movement.ts'
import type { Command } from './skills.ts'
import type { Fighter, Slot } from './spawns.ts'

export const defaults = {
  radius:15, hp:30, types:Object.keys(monsters) as Species[],
}
export type Config = typeof defaults
export const rules = { pixelsPerMeter:12, interval:.25, timeout:18, exclude:6, failures:3 }
export const reasons = {
  off:'ปิดแล้ว', manual:'ควบคุมเอง', low:'HP ต่ำ', dead:'พ่ายแพ้', map:'เปลี่ยนแผนที่',
  unsafe:'ออกจากเขตปลอดภัยก่อน', config:'ตรวจสอบการตั้งค่า', failed:'เข้าถึงเป้าหมายไม่ได้',
  pause:'หยุดเมื่อพักเกม',
}
export type Reason = keyof typeof reasons
export function validConfig(c:Config) {
  return !!c && Number.isInteger(c.radius) && c.radius>=5 && c.radius<=50 &&
    Number.isInteger(c.hp) && c.hp>=0 && c.hp<=100 &&
    Array.isArray(c.types) && c.types.length>0 && c.types.every(t=>typeof t==='string' && Object.hasOwn(monsters,t))
}

export function controller(hero:Fighter, slots:Slot[], send:(cmd:Command)=>boolean) {
  const p=hero.unit
  let running=false, anchor:Point=p.position, config=defaults
  let reason:Reason='off', next=0, deadline=0, failures=0
  let target:Actor|undefined
  const skipped=new Map<string,number>()
  const inside=(q:Point)=>q.x>safeEdge && distance(q,anchor)<=config.radius*rules.pixelsPerMeter
  const eligible=(a:Actor)=>a.alive && a.type!=='player' && a.faction!==p.faction &&
    config.types.includes(a.type) && inside(a.position)
  function stop(why:Reason) {
    if (!running) return
    running=false
    reason=why
    hero.walker.limit(undefined)
    target=undefined
    send({kind:'cancel'})
  }
  function start(settings:Config,now:number) {
    if(running)return false
    running=true
    if(!validConfig(settings))stop('config')
    else if(!p.alive)stop('dead')
    else if(p.hp*100<=settings.hp*p.stats.maxHp)stop('low')
    else if(p.position.x<=safeEdge)stop('unsafe')
    if(!running)return false
    if(!send({kind:'cancel'})){stop('map');return false}
    config={...settings,types:settings.types.slice()}
    anchor={...p.position}
    hero.walker.limit(inside)
    skipped.clear()
    failures=0
    next=now
    return true
  }
  function fail(now:number) {
    if(target)skipped.set(target.id,now+rules.exclude)
    target=undefined
    send({kind:'cancel'})
    next=now+rules.interval
    if(++failures>=rules.failures)stop('failed')
  }
  function guard(now:number) {
    if(!running)return
    if(!p.alive)return stop('dead')
    if(p.hp*100<=config.hp*p.stats.maxHp)return stop('low')
    if(target && (!eligible(target) || target.id!==p.target || now>=deadline)) {
      if(target.alive && eligible(target))return fail(now)
      target=undefined
      send({kind:'cancel'})
    }
  }
  function update(now:number) {
    guard(now)
    if(!running || now<next)return
    next=now+rules.interval
    if(target)return
    for(const [id,end] of skipped)if(now>=end)skipped.delete(id)
    let best=Infinity
    for(const {unit} of slots) {
      if(!eligible(unit)||skipped.has(unit.id))continue
      const d=distance(unit.position,p.position)
      if(d<best){best=d; target=unit}
    }
    if(target) {
      deadline=now+rules.timeout
      if(!send({kind:'select',id:target.id}) || !send({kind:'attack'}))fail(now)
    } else if(!hero.walker.destination && distance(p.position,anchor)>.1) {
      if(!send({kind:'walk',point:anchor}))fail(now)
    }
  }
  return {start,stop,update,guard,
    get running(){return running}, get reason(){return reason},
    get state(){return !running?'หยุด':target?p.state==='attack'?'โจมตี':'เข้าหา':hero.walker.destination?'กลับจุดเริ่ม':'ค้นหา'},
  }
}
