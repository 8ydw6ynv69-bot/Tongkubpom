import {monsterHeight} from './monsterScale.ts'
import { attackProfile } from './status.ts'
import {choose} from './farm.ts'
import {gear} from './equipment.ts'
import { Ground,type Pile,type Receipt } from './loot.ts'
import { Progression } from './progression.ts'
import { controller, type Config, type newReport } from './auto.ts'
import { distance,damage, monsters, type Actor } from './entities.ts'
import type { Point } from './movement.ts'
import type { createWalker } from './navigation.ts'
import { createSpawns, pursue, reachable, step, stop, type Fighter } from './spawns.ts'
import { Combo } from './combo.ts'
import { Session, criticalHit, criticalRules, epsilon } from './session.ts'
import { prototypeSkills, type Command, type Rejection, type SkillDefinition } from './skills.ts'
export type { Command } from './skills.ts'

export interface CombatEvent {
  kind:'swing' | 'impact' | 'death'
  source:string
  target:string
  time:number
  skill?:string
  support?:string
  critical?:boolean
  amount?:number
  comboStage?:number
}
interface Request {
  closing?:boolean
  skill:SkillDefinition
  target:string
}
interface Execution extends Request {
  start:number
  impact:number
  end:number
  struck:boolean
}
interface Options {
  quests?:import('./quests.ts').QuestBook
  field?:import('./maps.ts').Field
  clock?:()=>number
  invulnerable?:()=>boolean
  ground?:Ground
  dropRandom?:()=>number
  progression?:Progression
  report?:ReturnType<typeof newReport>
  session?: Session
  random?: ()=>number
  skills?: ReadonlyMap<string,SkillDefinition>
}

const tick = 1/60
const idle = { x:0, y:0 }
export const bufferSeconds = .4

export function createCombat(walker: ReturnType<typeof createWalker>, options:Options = {}) {
  const ground=options.ground ?? new Ground()
  const spawnLoot=(victim:Actor)=>{
    if(victim.type!=='player')options.quests?.killed(options.field??'greenleaf_meadow',victim.type)
    ground.drop(victim,options.dropRandom ?? Math.random)
  }
  const receipts:Receipt[]=[]
  let pickup:Pile|undefined
  const session = options.session ?? new Session()
  const progression = options.progression ?? new Progression()
  const random = options.random ?? Math.random
  session.bindJob(progression.job)
  const skills = options.skills ?? prototypeSkills
  const combo = new Combo(skills)
  const spawns = createSpawns(session.time,options.field)
  // A field has one natural spawn of each special species. Preserve its timer across travel.
  const natural=new Set(spawns.slots.filter(s=>monsters[s.zone.type].rank!=='normal'))
  for(const slot of natural){
    const remaining=session.cooldowns.remaining('spawn:'+slot.zone.type,session.time)
    if(remaining){
      slot.unit.hp=0
      stop(slot,'dead')
      slot.respawnAt=session.time+remaining
    }
  }
  const player = session.player
  player.field=options.field??'greenleaf_meadow'
  player.position = walker.position
  const hero: Fighter = {unit:player,walker,planAt:0}
  const events: CombatEvent[] = []
  let now = session.time, remainder = 0, continuing = false, active = true
  let rejection: Rejection | null = null
  let approach: Request | undefined
  let buffered: (Request & {expires:number}) | undefined
  let execution: Execution | undefined

  const boosts={power:{until:0,value:0},guard:{until:0,value:0}}
  function bonus(key:keyof typeof boosts){
    const b=boosts[key]
    return b.until>now ? b.value : 0
  }

  function selected() {
    if (!player.target) return
    for (const s of spawns.slots) if (s.unit.id === player.target && s.unit.alive) return s
  }

  function cancel() {
    pickup=undefined
    combo.reset()
    continuing = false
    approach = buffered = execution = undefined
    stop(hero,player.alive?'idle':'dead')
  }

  function reject(reason: Rejection) {
    rejection = reason
    return false
  }
  function validate(target: Actor | undefined, skill?: SkillDefinition): Rejection | null {
    if (!active) return 'map'
    if (!player.alive) return 'dead'
    if(skill?.target!=='self'){
      if (!target?.alive || target.id!==player.target) return 'target'
      if (target.faction===player.faction) return 'hostility'
    }
    if(progression.job.first && !session.equipped.mainHand)return 'weapon'
    if (skill) {
      const required=skill.requirements?.equipment
      const hand=session.equipped.mainHand
      if(required?.length && (!hand || !required.includes(gear[hand.id]?.weapon??'')))return 'weapon'
      if ((progression.job.advanced || prototypeSkills.has(skill.id)) && !progression.job.unlocked(skill.id)) return 'locked'
      if (session.cooldowns.remaining(skill.id,now)>0) return 'cooldown'
      if (!Number.isFinite(player.sp) || player.sp+epsilon<skill.cost || (auto.running && player.sp-skill.cost<auto.floor)) return 'sp'
    }
    return null
  }

  function equippedSkill(id:string){
    const skill=skills.get(id)
    if(skill && progression.job.profile.id==='assassin' && player.stats.range===36 &&
       (id==='shadow_edge'||progression.job.first?.unlocked(id)) && skill.target!=='self'){
      return {...skill,range:36,delivery:'melee' as const}
    }
    return skill
  }

  function request(skill:SkillDefinition) {
    const target = skill.target==='self' ? player : selected()?.unit
    const error = validate(target,skill)
    if (error || !target) return reject(error ?? 'target')
    if (approach || buffered) return reject('busy')
    const freeAt = Math.max(session.unlockAt,player.impactAt ?? 0,execution?.end ?? 0)
    if (freeAt>now+epsilon) {
      if (freeAt-now>bufferSeconds+epsilon) return reject('busy')
      buffered = {skill,target:target.id,expires:now+bufferSeconds}
      return true
    }
    approach = {skill,target:target.id}
    return prepare(target)
  }

  // A request may travel for several seconds. Commit cost and cooldown only
  // after a second validation, with a clear path to the same target in reach.
  function prepare(target: Actor) {
    if (!approach) return false
    const {skill} = approach
    const error = validate(target,skill)
    // When closing from afar, leave room for a wandering enemy to keep moving
    // during the windup. The actual reach check at impact remains unchanged.
    if (target.state==='wander' || !reachable(player,target,skill.range)) approach.closing = true
    // A mover steps on the start tick too. Round impact up to whole ticks.
    const travel = (Math.ceil(skill.impact/tick)+1)*tick*target.stats.speed
    const margin = approach.closing ? Math.min(skill.range*.2,travel) : 0
    if (error || approach.target!==target.id || (target!==player && !pursue(hero,target,now,skill.range-margin))) {
      combo.reset()
      approach = undefined
      walker.cancel()
      return reject(error ?? 'unreachable')
    }
    if(target===player){pickup=undefined;walker.cancel();player.state='attack'}
    if (player.state!=='attack') return true
    combo.begin(skill,target.id,now)
    player.sp = Math.max(0,player.sp-skill.cost)
    session.cooldowns.start(skill.id,now,skill.cooldown)
    session.hostile()
    execution = {...approach,start:now,impact:now+skill.impact,end:now+skill.impact+skill.recovery,struck:false}
    approach = undefined
    events.push({kind:'swing',source:player.id,target:target.id,time:now,skill:skill.id})
    return true
  }

  function smart(config:Config,target?:Actor):boolean {
    if(approach || buffered || execution || player.impactAt!==null || now<session.unlockAt)return !!execution
    const preferred=config.combo ? combo.current?.next.id : undefined
    function available(id:string) {
      const skill=equippedSkill(id)
      if(!skill || validate(target,skill))return false
      if(skill.damageType==='healing')return player.hp<player.stats.maxHp &&
        (config.farm.conditions.length>0 || player.hp<=player.stats.maxHp*.7)
      if(!target)return false
      return skill.boost ? !bonus(skill.boost) : reachable(player,target,skill.range)
    }
    if(config.farm.conditions.length){
      const count=spawns.slots.filter(({unit})=>unit.alive && distance(unit.position,player.position)<=72).length
      const remaining=Math.max(0,(combo.current?.until??0)-now)
      const cluster=target?1+splash(target,72).length:0
      const id=choose(config.farm.conditions,player,target??player,count,remaining,
        key=>config.skills.includes(key)&&available(key),cluster)
      return !!id && dispatch({kind:'cast',skill:id})
    }
    const id=preferred && config.skills.includes(preferred) && available(preferred)
      ? preferred : config.skills.find(available)
    return !!id && dispatch({kind:'cast',skill:id})
  }
  const auto = controller(hero,spawns.slots,dispatch,smart,progression,ground,options.report,options.clock)
  function command(c: Command) {
    if (active) {
      // Keep the current selection available for a manual skill or attack.
      const id = player.target
      const takeover = auto.running && (c?.kind==='cast'||c?.kind==='attack')
      auto.stop('manual')
      if (takeover && id) dispatch({kind:'select',id})
    }
    return dispatch(c)
  }

  function dispatch(c: Command): boolean {
    rejection = null
    if (!active) return reject('map')
    if (!player.alive) return reject('dead')
    if (!c) return reject('invalid')
    switch (c.kind) {
      case 'cancel': cancel(); return true
      case 'pickup': {
        const pile=ground.piles.get(c.id)
        if(!pile)return reject('invalid')
        cancel()
        if(!ground.reachable(pile,player) && !walker.select(pile.position))return reject('unreachable')
        pickup=pile
        return true
      }
      case 'walk':
        cancel()
        if (!c.point || !Number.isFinite(c.point.x) || !Number.isFinite(c.point.y)) return reject('invalid')
        return walker.select(c.point) || reject('unreachable')
      case 'select': {
        if (player.target===c.id && selected()) return true
        cancel()
        const target = spawns.slots.find(s=>s.unit.alive && s.unit.id===c.id)
        if (!target) return reject('target')
        if (target.unit.faction===player.faction) return reject('hostility')
        player.target = c.id
        return true
      }
      case 'attack': {
        const error = validate(selected()?.unit)
        if (error) return reject(error)
        if (execution || approach || buffered) return reject('busy')
        continuing = true
        return true
      }
      case 'cast': {
        const skill=equippedSkill(c.skill)
        return skill ? request(skill) : reject('unknownSkill')
      }
      default: return reject('invalid')
    }
  }

  function pick(point:Point, radius:number) {
    let best: Actor | undefined
    let nearest=Infinity
    for (const {unit} of spawns.slots) {
      if (!unit.alive || unit.type==='player') continue
      const height=monsterHeight(unit.type)
      const d=Math.hypot(point.x-unit.position.x,point.y-unit.position.y+height/2)
      if (d<=Math.max(radius,height*.56) && d<nearest) {
        best = unit
        nearest = d
      }
    }
    return best
  }

  function hit(a:Actor, b:Actor, skill?:SkillDefinition,secondary=false) {
    const critical = a===player && criticalHit(session.stats.crit,random)
    const multiplier=skill ? progression.job.multiplier(skill.id,skill.multiplier) : 1
    const byWeapon=!skill || progression.job.profile.id==='clown' || progression.job.profile.id==='gambler'
    const magical=a===player && (byWeapon ?
      (attackProfile(session.equipped)?.attack??progression.job.profile.power)==='matk' :
      skill.damageType==='magical')
    const power=(magical ? session.stats.matk : a.stats.atk)*(a===player?1+bonus('power'):1-bonus('guard'))
    const amount = b===player && options.invulnerable?.() ? 0 : damage(power,b.stats.def,multiplier,critical ? criticalRules.multiplier : 1)
    b.hp = Math.min(b.stats.maxHp,Math.max(0,b.hp-amount))
    session.hostile()
    // Capture the final skill stage before a killing blow clears the target.
    const comboStage = skill ? combo.impact(skill,b.id,now) : undefined
    events.push({kind:'impact',source:a.id,target:b.id,time:now,amount,skill:skill?.id,critical,comboStage})
    if (!b.alive) {
      events.push({kind:'death',source:a.id,target:b.id,time:now})
      if (b === player) {
        cancel()
        for (const s of spawns.slots) if (s.unit.alive) stop(s)
      } else {
        if(a===player) {
          session.pets.killed()
          auto.killed(b,progression.reward(a,b,spawnLoot),secondary)
        }
        const slot = spawns.slots.find(s=>s.unit===b)!
        stop(slot,'dead')
        const data=monsters[slot.zone.type]
        const delay=b.field==='greenleaf_meadow' && data.rank==='normal'
          ? 3+Math.random()*5 : data.respawn
        slot.respawnAt = now+delay
        if(natural.has(slot))session.cooldowns.start('spawn:'+slot.zone.type,now,delay)
        if(player.target===b.id)cancel()
      }
    } else if (b.type !== 'player' && monsters[b.type].behavior !== 'passive' && b.state !== 'return') {
      b.target = a.id
    }
  }

  function support(skill:SkillDefinition){
    const value=progression.job.multiplier(skill.id,skill.multiplier)
    const before=player.hp
    let support='HP'
    if(skill.boost){
      boosts[skill.boost]={value,until:now+6}
      support=skill.boost==='guard'?'Guard':'Power'
    }else{
      const heal=Math.round((25+session.stats.matk+session.stats.healing)*value)
      player.hp=Math.min(player.stats.maxHp,player.hp+heal)
    }
    events.push({kind:'impact',source:player.id,target:player.id,time:now,skill:skill.id,support,amount:player.hp-before})
  }

  function splash(target:Actor,radius:number){
    return spawns.slots.map(s=>s.unit).filter(unit=>unit!==target && (!auto.running || auto.eligible(unit)) &&
      distance(unit.position,target.position)<=radius && reachable(player,unit,Infinity))
  }

  function basic(a: Actor, b: Actor) {
    if (!a.alive || !b.alive || a.target!==b.id) return
    if (a.impactAt!==null) {
      if (now+epsilon<a.impactAt) return
      a.impactAt = null
      if (reachable(a,b)) hit(a,b)
      return
    }
    if (now+epsilon<a.readyAt || !reachable(a,b)) return
    a.impactAt = now+a.stats.impact
    a.readyAt = now+1/a.stats.aspd
    if (a===player) session.hostile()
    else session.mounts.dismiss()
    events.push({kind:'swing',source:a.id,target:b.id,time:now})
  }

  function simulate(input: Point) {
    session.advance(tick,auto.running?auto.report:undefined)
    now = session.time
    ground.advance(tick)
    combo.expire(now)
    auto.update(now)
    const target = selected()?.unit
    if (player.target && (!target || validate(target))) cancel()
    if (execution && execution.struck && now+epsilon>=execution.end) execution = undefined
    if (buffered && !execution && player.impactAt===null && now+epsilon>=session.unlockAt) {
      if (now>buffered.expires+epsilon) reject('expired')
      else approach = buffered
      buffered = undefined
    }
    if(approach?.skill.target==='self')prepare(player)
    else if (target && approach) prepare(target)
    const normal = continuing && target && !approach && !execution && now+epsilon>=session.unlockAt
    if (normal && !pursue(hero,target,now)) cancel()
    const goal=walker.destination
    session.mounts.travel(auto.running,goal?Math.hypot(goal.x-player.position.x,goal.y-player.position.y):0,
      progression.level,session.inCombat || !!execution)
    walker.setMultiplier(session.mounts.multiplier)
    if (!execution && player.impactAt===null) step(hero,tick,input)
    spawns.update(player,now,tick)
    auto.guard(now)
    if (execution && !execution.struck && now+epsilon>=execution.impact) {
      execution.struck = true
      session.unlockAt = execution.end
      const {skill}=execution
      if(skill.target==='self')support(skill)
      else if (target && execution.target===target.id && reachable(player,target,skill.range)){
        const others=skill.radius?splash(target,skill.radius):[]
        hit(player,target,skill)
        for(const other of others)hit(player,other,skill,true)
      }else {
        combo.reset()
        reject('unreachable')
      }
    } else if (normal && continuing && target) basic(player,target)
    for (const s of spawns.slots) if (s.unit.target) basic(s.unit,player)
    auto.guard(now)
    if(pickup) {
      const result=ground.collect(pickup,player,auto.filter)
      if(result)receipts.push(result)
      if(result || !ground.piles.has(pickup.id) || !walker.destination){
        auto.collected(pickup,result,now)
        cancel()
      }
    }
  }

  function update(seconds:number,input = idle) {
    if (!active || !player.alive || !Number.isFinite(seconds) || seconds<=0) return
    if(input.x || input.y)auto.stop('manual')
    if ((input.x || input.y) && (player.target || walker.destination || pickup || execution || buffered)) cancel()
    remainder += Math.min(seconds,.5)
    while (player.alive && remainder+epsilon>=tick) {
      simulate(input)
      remainder -= tick
    }
  }

  return { ground,receipts,player, progression, auto, combo, slots:spawns.slots, spawn:spawns.spawn, command, update, selected, pick, events,
    get statusLocked() {
      return !active || auto.running || session.inCombat || continuing || !!(approach || buffered || execution)
        || spawns.slots.some(s=>s.unit.alive && s.unit.target===player.id)
    },
    leave() { session.mounts.dismiss(); auto.stop('map'); if (active) cancel(); active=false },
    cooldown(id:string) { return session.cooldowns.remaining(id,now) },
    get execution() { return execution }, get pending() { return approach ?? buffered },
    get rejection() { return rejection }, get time() { return now }, get attacking() { return continuing } }
}

export type Combat = ReturnType<typeof createCombat>
