import { items,type ItemId } from './items.ts'
import type { Ground,Pile,Receipt } from './loot.ts'
import type { Progression } from './progression.ts'
import { distance, monsters, type Actor, type Species } from './entities.ts'
import { safeEdge } from './maps.ts'
import type { Point } from './movement.ts'
import { prototypeSkills, type Command } from './skills.ts'
import type { Fighter, Slot } from './spawns.ts'

export const defaults = {
  loot:false, mode: "basic" as "basic"|"smart", reserve:20, combo:true, skills:[...prototypeSkills.keys()],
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
export function newReport() {
  return {gold:0,quantities:{} as Partial<Record<ItemId,number>>,rare:[] as ItemId[],
    jobExp:0,jobLevels:0,kills:0, seconds:0, exp:0, startLevel:1, level:1,
    get expPerHour(){return this.seconds ? Math.round(this.exp*3600/this.seconds) : 0},
    get levels(){return this.level-this.startLevel}, reason:'off' as Reason}
}
export function copyConfig({loot=false,mode,reserve,combo,skills,radius,hp,types}:Config):Config {
  return {loot,mode,reserve,combo,skills:[...skills],radius,hp,types:[...types]}
}
export function validConfig(c:Config) {
  return !!c && (c.loot===undefined || typeof c.loot==='boolean') && (c.mode==='basic'||c.mode==='smart') && typeof c.combo==='boolean' &&
    Number.isInteger(c.reserve) && c.reserve>=0 && c.reserve<=100 &&
    Array.isArray(c.skills) && c.skills.length<=prototypeSkills.size &&
    new Set(c.skills).size===c.skills.length && c.skills.every(id=>prototypeSkills.has(id)) &&
    Number.isInteger(c.radius) && c.radius>=5 && c.radius<=50 &&
    Number.isInteger(c.hp) && c.hp>=0 && c.hp<=100 &&
    Array.isArray(c.types) && c.types.length<=defaults.types.length &&
    new Set(c.types).size===c.types.length && c.types.every(t=>defaults.types.includes(t))
}

export function controller(hero:Fighter, slots:Slot[], send:(cmd:Command)=>boolean,
  smart:(config:Config,target:Actor)=>void, progression:Progression, ground:Ground, report=newReport()) {
  const p=hero.unit
  let running=false, anchor:Point=p.position, config=defaults
  let startJob=0,startJobExp=0
  let started=0, next=0, deadline=0, failures=0
  let target:Actor|undefined
  let collecting:Pile|undefined
  const blocked=new WeakMap<Pile,number>()
  const full=new WeakSet<Pile>()
  const threatened=()=>slots.some(s=>s.unit.alive && s.unit.target===p.id)
  function tryLoot(now:number) {
    if(!config.loot || !ground.piles.size || threatened())return false
    let best=Infinity, choice:Pile|undefined
    for(const pile of ground.piles.values()) {
      if(!inside(pile.position) || (blocked.get(pile)??0)>now)continue
      if(full.has(pile) && !pile.drops.some(id=>ground.bag.fits(id)))continue
      const d=distance(p.position,pile.position)
      if(d<best){best=d;choice=pile}
    }
    if(!choice)return false
    if(!send({kind:'pickup',id:choice.id})) {
      blocked.set(choice,now+rules.exclude)
      return false
    }
    collecting=choice
    deadline=now+rules.timeout
    return true
  }
  function collected(pile:Pile,result:Receipt|undefined,now:number) {
    if(!running || collecting!==pile)return
    collecting=undefined
    if(!result){blocked.set(pile,now+rules.exclude);return}
    report.gold+=result.gold
    for(const id of result.items) {
      report.quantities[id]=(report.quantities[id]??0)+1
      if(items[id].rarity==='Rare'){
        report.rare.push(id)
        if(report.rare.length>20)report.rare.shift()
      }
    }
    if(result.full)full.add(pile)
  }
  const skipped=new Map<string,number>()
  const inside=(q:Point)=>q.x>safeEdge && distance(q,anchor)<=config.radius*rules.pixelsPerMeter
  const eligible=(a:Actor)=>a.alive && a.type!=='player' && a.faction!==p.faction &&
    config.types.includes(a.type) && inside(a.position)
  function stop(why:Reason) {
    if (!running) return
    running=false
    collecting=undefined
    report.reason=why
    hero.walker.limit(undefined)
    target=undefined
    send({kind:'cancel'})
  }
  function start(settings:Config,now:number) {
    if(running)return false
    running=true
    if(!validConfig(settings) || !settings.types.length)stop('config')
    else if(!p.alive)stop('dead')
    else if(p.hp*100<=settings.hp*p.stats.maxHp)stop('low')
    else if(p.position.x<=safeEdge)stop('unsafe')
    if(!running)return false
    if(!send({kind:'cancel'})){stop('map');return false}
    config=copyConfig(settings)
    config.skills=config.skills.filter(id=>progression.job.unlocked(id))
    started=now
    startJob=progression.job.level
    startJobExp=progression.job.total
    report.gold=0
    report.quantities={}
    report.rare=[]
    report.jobExp=report.jobLevels=0
    report.kills=report.seconds=report.exp=0
    report.startLevel=report.level=progression.level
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
    if(collecting && (now>=deadline || threatened())) {
      blocked.set(collecting,now+rules.exclude)
      collecting=undefined
      send({kind:'cancel'})
    }
    if(target && (!eligible(target) || target.id!==p.target || now>=deadline)) {
      if(target.alive && eligible(target))return fail(now)
      target=undefined
      send({kind:'cancel'})
    }
  }
  function update(now:number) {
    if(running)report.seconds=now-started
    guard(now)
    if(!running || now<next)return
    next=now+rules.interval
    if(target) {
      if(config.mode==='smart')smart(config,target)
      return
    }
    if(collecting || tryLoot(now))return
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
      else if(config.mode==='smart')smart(config,target)
    } else if(!hero.walker.destination && distance(p.position,anchor)>.1) {
      if(!send({kind:'walk',point:anchor}))fail(now)
    }
  }
  function killed(victim:Actor, credited:number) {
    if(!running || target!==victim || victim.alive)return
    report.kills++
    report.exp+=credited
    report.jobExp=progression.job.total-startJobExp
    report.jobLevels=progression.job.level-startJob
    report.level=progression.level
    failures=0
    target=undefined
  }
  return {start,stop,update,guard,killed,collected,report,
    get floor(){return running ? config.reserve*p.stats.maxSp/100 : 0},
    get running(){return running}, get reason(){return report.reason},
    get state(){return !running?'หยุด':collecting?'เก็บของ':target?p.state==='attack'?'โจมตี':'เข้าหา':hero.walker.destination?'กลับจุดเริ่ม':'ค้นหา'},
  }
}
