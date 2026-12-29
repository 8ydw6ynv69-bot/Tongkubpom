import type {FeedReport} from "./pets.ts"
import {supplyDefaults,validSupply,accepts,needsTown} from './supply.ts'
import {farmDefaults,validFarm,score} from './farm.ts'
import {reachable} from './spawns.ts'
import { type ItemId } from './items.ts'
import type { Ground,Pile,Receipt } from './loot.ts'
import type { Progression } from './progression.ts'
import { distance, monsters, type Actor, type Species } from './entities.ts'
import { safeEdge } from './maps.ts'
import type { Point } from './movement.ts'
import type {Job} from './jobs.ts'
import { activeIds,prototypeSkills, type Command } from './skills.ts'
import type { Fighter, Slot } from './spawns.ts'

export const defaults = {
  supply:supplyDefaults,farm:farmDefaults,loot:false, mode: "basic" as "basic"|"smart", reserve:20, combo:true, skills:activeIds('beginner'),
  radius:15, hp:30, types:(Object.keys(monsters) as Species[]).filter(t=>t!=='pipiyo' && monsters[t].rank!=='boss'),
}
type Preset=typeof defaults
export interface Profile {name:string,settings:Preset}
export type Config = Preset & {profiles?:Profile[]}
export const states={
  stopped:'หยุด',search:'ค้นหา',approach:'เข้าหา',attack:'โจมตี',collect:'เก็บของ',
  patrol:'เดินตามจุด',return:'กลับจุดเริ่ม',gather:'รวมศัตรู',retry:'หาเส้นทางใหม่',town:'รอกลับเมือง',
}
type State=keyof typeof states
export const rules = { pixelsPerMeter:12, interval:.25, timeout:18, exclude:6, failures:3 }
export const reasons = {
  off:'ปิดแล้ว', manual:'ควบคุมเอง', low:'HP ต่ำ', dead:'พ่ายแพ้', map:'เปลี่ยนแผนที่',
  unsafe:'ออกจากเขตปลอดภัยก่อน', config:'ตรวจสอบการตั้งค่า', failed:'เข้าถึงเป้าหมายไม่ได้',
  town:'กลับเมือง',budget:'เกินงบ',trade:'เงินหรือพื้นที่ไม่พอ',storage:'คลังเต็ม',supplies:'ตรวจสอบยาและพื้นที่',write:'บันทึกไม่สำเร็จ',
  pause:'หยุดเมื่อพักเกม',
}
export type Reason = keyof typeof reasons
export function newReport() {
  return {feeds:0,foodUsed:{} as FeedReport["foodUsed"],deaths:0,spent:0,hpUsed:0,spUsed:0,gold:0,quantities:{} as Partial<Record<ItemId,number>>,rare:[] as ItemId[],
    jobExp:0,jobLevels:0,kills:0, seconds:0, exp:0, startLevel:1, level:1,
    get jobPerHour(){return this.seconds ? Math.round(this.jobExp*3600/this.seconds) : 0},
    get expPerHour(){return this.seconds ? Math.round(this.exp*3600/this.seconds) : 0},
    get levels(){return this.level-this.startLevel}, reason:'off' as Reason}
}
function preset({supply=supplyDefaults,farm=farmDefaults,loot=false,mode,reserve,combo,skills,radius,hp,types}:Preset):Preset {
  return {supply:structuredClone(supply),farm:structuredClone(farm),loot,mode,reserve,combo,skills:[...skills],radius,hp,types:[...types]}
}
export function copyConfig(c:Config):Config{
  const copy:Config=preset(c)
  if(Array.isArray(c.profiles)){
    const profiles:Profile[]=[]
    for(const entry of c.profiles.slice(0,12)){
      const name=typeof entry?.name==='string'?entry.name.trim():''
      if(!name || name.length>32 || profiles.some(p=>p.name===name) || !validConfig(entry.settings))continue
      profiles.push({name,settings:preset(entry.settings)})
    }
    if(profiles.length)copy.profiles=profiles
  }
  return copy
}
export function classPreset(job:Job,source:Config){
  const config=copyConfig(source)
  const {profile,kit}=job
  config.mode='smart'
  config.combo=kit.active.some(id=>prototypeSkills.get(id)?.combo)
  config.skills=kit.active.filter(id=>job.unlocked(id))
  config.farm.conditions=[]
  if(job.first || !config.combo)config.reserve=profile.power==='matk'?10:15
  if(config.combo)return config
  const add=(skill:string,metric:'hp'|'cluster'|'sp',above:boolean,value:number)=>{
    config.farm.conditions.push({skill,metric,above,value})
  }
  for(const id of config.skills){
    const skill=prototypeSkills.get(id)!
    if(skill.damageType==='healing')add(id,'hp',false,profile.id==='cook'?60:profile.id==='apostle'?80:profile.id==='chef'?75:70)
    if(skill.boost==='guard')add(id,'hp',false,profile.id==='defender'?90:80)
    if(skill.boost==='power')add(id,'sp',true,profile.id==='berserker'?25:40)
  }
  for(const id of config.skills)if(prototypeSkills.get(id)?.radius)add(id,'cluster',true,job.first && id===kit.active[0]?1:2)
  for(const id of [...config.skills].reverse())if(prototypeSkills.get(id)?.target==='hostile')add(id,'sp',true,0)
  return config
}

export function validConfig(c:Config) {
  return !!c && (c.supply===undefined || validSupply(c.supply)) && (c.farm===undefined || validFarm(c.farm)) && (c.loot===undefined || typeof c.loot==='boolean') && (c.mode==='basic'||c.mode==='smart') && typeof c.combo==='boolean' &&
    Number.isInteger(c.reserve) && c.reserve>=0 && c.reserve<=100 &&
    Array.isArray(c.skills) && c.skills.length<=prototypeSkills.size &&
    new Set(c.skills).size===c.skills.length && c.skills.every(id=>prototypeSkills.has(id)) &&
    Number.isInteger(c.radius) && c.radius>=5 && c.radius<=50 &&
    Number.isInteger(c.hp) && c.hp>=0 && c.hp<=100 &&
    Array.isArray(c.types) && c.types.length<=Object.keys(monsters).length &&
    new Set(c.types).size===c.types.length && c.types.every(t=>typeof t==='string' && Object.hasOwn(monsters,t))
}

export function controller(hero:Fighter, slots:Slot[], send:(cmd:Command)=>boolean,
  smart:(config:Config,target?:Actor)=>boolean, progression:Progression, ground:Ground, report=newReport(),clock=Date.now) {
  const p=hero.unit
  let anchor:Point=p.position,config=defaults
  let phase:State='stopped'
  const running=()=>phase!=='stopped'
  let lastPosition=p.position,progressAt=0
  let waypoint=0,gatherUntil=0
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
      if((config.farm.area==='still' && !ground.reachable(pile,p)) || !inPatrol(pile.position) || !inside(pile.position) || (blocked.get(pile)??0)>now)continue
      if(!pile.gold && !pile.drops.some(d=>accepts(config.supply,d)))continue
      if(full.has(pile) && !pile.drops.some(d=>accepts(config.supply,d)&&ground.bag.fits(d.id)))continue
      const d=distance(p.position,pile.position)
      if(d<best){best=d;choice=pile}
    }
    if(!choice)return false
    if(!send({kind:'pickup',id:choice.id})) {
      blocked.set(choice,now+rules.exclude)
      return false
    }
    phase='collect'
    collecting=choice
    deadline=now+rules.timeout
    return true
  }
  function collected(pile:Pile,result:Receipt|undefined,now:number) {
    if(!running() || collecting!==pile)return
    collecting=undefined
    phase='search'
    if(!result){blocked.set(pile,now+rules.exclude);return}
    report.gold+=result.gold
    for(const id of result.items) {
      report.quantities[id]=(report.quantities[id]??0)+1
      if(result.rare?.includes(id)){
        report.rare.push(id)
        if(report.rare.length>20)report.rare.shift()
      }
    }
    if(result.full)full.add(pile)
  }
  const skipped=new Map<string,number>()
  const inside=(q:Point)=>q.x>safeEdge && (config.farm.area!=='radius' ||
    distance(q,anchor)<=config.radius*rules.pixelsPerMeter)
  const inPatrol=(q:Point)=>config.farm.area!=='route' ||
    distance(q,config.farm.points[waypoint]!)<=config.radius*rules.pixelsPerMeter
  const eligible=(a:Actor)=>a.alive && a.type!=='player' && a.faction!==p.faction &&
    config.types.includes(a.type) && !config.farm.exclude.includes(a.type) &&
    (config.farm.area!=='still' || reachable(p,a)) && inside(a.position) && inPatrol(a.position)
  function stop(why:Reason) {
    if (!running()) return
    phase='stopped'
    collecting=undefined
    if(why==='dead' && p.hp<=0 && report.reason!=='dead')report.deaths++
    report.reason=why
    hero.walker.limit(undefined)
    target=undefined
    send({kind:'cancel'})
  }
  function start(settings:Config,now:number,resume?:{anchor:Point,waypoint:number}) {
    if(running())return false
    phase='search'
    if(!validConfig(settings) || !settings.types.some(t=>!settings.farm?.exclude.includes(t)) ||
       (settings.farm?.area==='route' && !settings.farm.points.length))stop('config')
    else if(!p.alive)stop('dead')
    else if(p.hp*100<=settings.hp*p.stats.maxHp)stop('low')
    else if(p.position.x<=safeEdge)stop('unsafe')
    if(!running())return false
    if(!send({kind:'cancel'})){stop('map');return false}
    config=copyConfig(settings)
    config.skills=config.skills.filter(id=>progression.job.unlocked(id))
    lastPosition={...p.position}
    progressAt=now
    waypoint=resume?.waypoint??0
    gatherUntil=0
    if(!resume){
      report.reason='off'
      report.deaths=report.spent=report.hpUsed=report.spUsed=report.gold=0
      report.quantities={}
      report.feeds=0
      report.foodUsed={}
      report.rare=[]
      report.jobExp=report.jobLevels=report.kills=report.seconds=report.exp=0
      report.startLevel=report.level=progression.level
    }
    started=now-report.seconds
    startJob=progression.job.level-report.jobLevels
    startJobExp=progression.job.total-report.jobExp
    anchor={...(resume?.anchor??p.position)}
    hero.walker.limit(config.farm.area==='still'?()=>false:inside)
    skipped.clear()
    failures=0
    next=now
    return true
  }
  function fail(now:number) {
    phase='retry'
    if(target)skipped.set(target.id,now+rules.exclude)
    target=undefined
    send({kind:'cancel'})
    next=now+rules.interval
    if(++failures>=rules.failures)stop('failed')
  }
  function guard(now:number) {
    if(!running())return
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
  function recover(){
    const f=config.farm,bag=ground.bag,time=clock()
    if(bag.cooldown(time))return
    for(const resource of ['hp','sp'] as const){
      const hp=resource==='hp'
      if(!(hp?f.useHp:f.useSp) || p[resource]*100>(hp?f.hpAt*p.stats.maxHp:f.spAt*p.stats.maxSp))continue
      const slot=bag.slots.find(s=>!s.locked && s.id==='small_'+resource)
      if(slot && bag.use(slot,p,time)){
        if(hp)report.hpUsed++
        else report.spUsed++
        return
      }
    }
  }
  // Pull only aggressive mobs by entering their normal detection range.
  function gather(now:number){
    const f=config.farm
    if(f.gather<2 || f.area==='still' || p.hp*100<=Math.max(config.hp,60)*p.stats.maxHp)return false
    const engaged=slots.filter(s=>s.unit.alive && s.unit.target===p.id).length
    if(engaged>=f.gather || (gatherUntil && now>=gatherUntil))return false
    const mob=slots.map(s=>s.unit).filter(a=>eligible(a) && !a.target && a.type!=='player' && monsters[a.type].behavior==='aggressive' &&
      !skipped.has(a.id) && distance(a.position,p.position)<=180)
      .sort((a,b)=>score('near',a,p)-score('near',b,p))[0]
    if(!mob)return false
    if(!gatherUntil)gatherUntil=now+3
    if(send({kind:'walk',point:mob.position}))return true
    skipped.set(mob.id,now+rules.exclude)
    return false
  }
  function update(now:number) {
    if(running())report.seconds=now-started
    guard(now)
    if(!running() || now<next)return
    next=now+rules.interval
    recover()
    // A path may be accepted but never advance. Cancel and replan with bounded retries.
    if(!hero.walker.destination || distance(lastPosition,p.position)>2){
      lastPosition={...p.position}
      progressAt=now
    }else if(now-progressAt>=2){
      if(collecting)blocked.set(collecting,now+rules.exclude)
      collecting=undefined
      progressAt=now
      return fail(now)
    }
    if(target) {
      phase=p.state==='attack'?'attack':'approach'
      if(config.mode==='smart')smart(config,target)
      return
    }
    if(!collecting && config.mode==='smart' && smart(config))return
    if(needsTown(ground.bag,config.supply) && !threatened()){
      send({kind:'cancel'})
      collecting=undefined
      phase='town'
      return
    }
    if(collecting || tryLoot(now))return
    phase='search'
    for(const [id,end] of skipped)if(now>=end)skipped.delete(id)
    if(gather(now)){phase='gather';return}
    if(gatherUntil){send({kind:'cancel'});gatherUntil=0}
    let best=Infinity
    for(const {unit} of slots) {
      if(!eligible(unit)||skipped.has(unit.id))continue
      const d=score(config.farm.priority,unit,p)
      if(d<best){best=d; target=unit}
    }
    if(target) {
      phase='approach'
      deadline=now+rules.timeout
      if(!send({kind:'select',id:target.id}) || !send({kind:'attack'}))fail(now)
      else if(config.mode==='smart')smart(config,target)
    } else if(config.farm.area!=='still') {
      phase=config.farm.area==='route'?'patrol':'return'
      if(hero.walker.destination)return
      const {area,points}=config.farm
      if(area==='route' && distance(p.position,points[waypoint]!)<1)waypoint=(waypoint+1)%points.length
      const goal=area==='route'?points[waypoint]!:anchor
      if(distance(p.position,goal)<=.1){phase='search';return}
      if(!send({kind:'walk',point:goal})){
        if(area==='route')waypoint=(waypoint+1)%points.length
        fail(now)
      }
    }
  }
  const counted=new WeakSet<Actor>()
  function killed(victim:Actor, credited:number,secondary=false) {
    if(!running() || (!secondary && target!==victim) || victim.alive || counted.has(victim))return
    counted.add(victim)
    report.kills++
    report.exp+=credited
    report.jobExp=progression.job.total-startJobExp
    report.jobLevels=progression.job.level-startJob
    report.level=progression.level
    failures=0
    if(target===victim)target=undefined
  }
  return {start,eligible,stop,update,guard,killed,collected,report,
    get filter(){return running() && collecting?config.supply:undefined},
    get trip(){return phase==='town' && !threatened()?{anchor,waypoint,config}:undefined},
    get floor(){return running() ? config.reserve*p.stats.maxSp/100 : 0},
    get running(){return running()}, get reason(){return report.reason},
    get phase(){return phase},
    get state(){return states[phase]},
  }
}
