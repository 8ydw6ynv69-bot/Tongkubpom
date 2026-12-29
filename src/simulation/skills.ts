import {careers,type CareerId} from "./classes.ts"
// The runtime admits only the supported subset. Future definitions can add
// delivery and outcome handlers without branching on an actor's class.
export interface SkillDefinition {
  version: 1
  id: string
  level: number
  name: { th: string; en: string }
  description: { th: string; en: string }
  icon: string
  category: 'active' | 'passive'
  delivery: 'melee' | 'projectile' | 'instant'
  damageType: 'physical' | 'magical' | 'healing' | 'buff' | 'debuff' | 'summon'
  target: 'hostile' | 'ally' | 'self' | 'area'
  element?: string
  requirements?: {
    classes?: readonly string[]
    equipment?: readonly string[]
    prerequisites?: readonly {id:string; level:number}[]
  }
  radius?:number
  boost?:'guard'|'power'
  multiplier: number
  cost: number
  cooldown: number
  range: number
  windup: number
  impact: number
  recovery: number
  animation: string
  effect: string
  interruptible: boolean
  combo?: {chain:string; stage:number; window:number}
}

export type Rejection = 'invalid' | 'dead' | 'map' | 'target' | 'hostility' | 'unreachable'
  | 'weapon' | 'locked' | 'unknownSkill' | 'sp' | 'cooldown' | 'busy' | 'expired'
export type Command =
  | { kind:'pickup'; id:number }
  | { kind:'select'; id:string }
  | { kind:'attack' | 'cancel' }
  | { kind:'walk'; point:import('./movement.ts').Point }
  | { kind:'cast'; skill:string }

const id = (v:unknown) => typeof v === 'string' && /^[a-z][a-z0-9_]*$/.test(v)
const positive = (n:number) => Number.isFinite(n) && n > 0
const localized = (t:SkillDefinition['name']) => t && typeof t.en==='string' && t.en.trim() &&
  typeof t.th==='string' && t.th.trim()

export function skillBook(definitions: readonly SkillDefinition[]) {
  const book = new Map<string,SkillDefinition>()
  for (const s of definitions) {
    const c = s?.combo
    if (!s || s.version!==1 || !id(s.id) || book.has(s.id) || !localized(s.name) ||
        !localized(s.description) || !id(s.icon) || !id(s.animation) || !id(s.effect) ||
        s.category!=='active' || !supported(s) ||
        s.element!==undefined || (s.requirements!==undefined &&
          (!s.requirements || Object.keys(s.requirements).some(k=>k!=='equipment') ||
           !Array.isArray(s.requirements.equipment) || !s.requirements.equipment.length ||
           !s.requirements.equipment.every(id))) ||
        !Number.isInteger(s.level) || s.level<1 || !Number.isInteger(s.cost) || s.cost<0 ||
        ![s.multiplier,s.range,s.cooldown,s.windup,s.impact,s.recovery].every(positive) ||
        s.impact<s.windup || s.interruptible!==true ||
        (c!==undefined && (!c || !id(c.chain) || !Number.isInteger(c.stage) || c.stage<1 || !positive(c.window)))) {
      throw new Error('Invalid or unsupported skill definition: '+s?.id)
    }
    book.set(s.id,s)
  }
  const chains = new Map<string,Set<number>>()
  for (const {combo:c} of book.values()) {
    if (!c) continue
    const stages = chains.get(c.chain) ?? new Set<number>()
    if (stages.has(c.stage)) throw new Error('Duplicate combo stage')
    stages.add(c.stage)
    chains.set(c.chain,stages)
  }
  for (const stages of chains.values()) {
    for (let n=1;n<=stages.size;n++) if (!stages.has(n)) throw new Error('Missing combo stage')
  }
  return book as ReadonlyMap<string,SkillDefinition>
}

const melee = {
  version:1, level:1, category:'active', delivery:'melee', damageType:'physical', target:'hostile',
  range:36, interruptible:true,
} as const
const chain = 'novice_blade'
const blades = skillBook([
  {
    ...melee, id:'quick_slash', name:{th:'ฟันฉับไว',en:'Quick Slash'},
    description:{th:'ฟันศัตรูอย่างรวดเร็ว',en:'Strike one foe with a quick cut.'},
    icon:'gold_arc', animation:'sweep', effect:'gold_arc',
    multiplier:1.2, cost:5, cooldown:2, windup:.12, impact:.12, recovery:.18,
    combo:{chain,stage:1,window:3},
  },
  {
    ...melee, level:3, id:'cross_blade', name:{th:'ดาบกากบาท',en:'Cross Blade'},
    description:{th:'ฟันไขว้ สร้างความเสียหายหนึ่งครั้ง',en:'Cross two blades for a single hit.'},
    icon:'azure_cross', animation:'cross', effect:'azure_cross',
    multiplier:1.8, cost:8, cooldown:4, windup:.18, impact:.18, recovery:.22,
    combo:{chain,stage:2,window:3},
  },
  {
    ...melee, level:5, id:'rising_strike', name:{th:'ดาบทะยาน',en:'Rising Strike'},
    description:{th:'ตวัดดาบขึ้นอย่างรุนแรง',en:'Deliver a powerful upward slash.'},
    icon:'rising_flare', animation:'rise', effect:'rising_flare',
    multiplier:2.5, cost:12, cooldown:6, windup:.22, impact:.22, recovery:.35,
    combo:{chain,stage:3,window:3},
  },
])

function supported(s:SkillDefinition){
  if(s.target==='self')return s.delivery==='instant' && !s.combo && s.radius===undefined &&
    (s.damageType==='healing' ? s.boost===undefined : s.damageType==='buff' && (s.boost==='guard'||s.boost==='power'))
  return s.boost===undefined && (s.delivery==='melee'||s.delivery==='projectile') &&
    (s.damageType==='physical'||(s.damageType==='magical' && s.delivery==='projectile')) &&
    (s.target==='area' ? !s.combo && positive(s.radius!) : s.target==='hostile' && s.radius===undefined)
}

type Move=[id:string,th:string,kind:'hit'|'area'|'heal'|'guard'|'power']
const moves:Record<Exclude<CareerId,'beginner'|'warrior'>,[Move,Move,Move]>={
  defender:[['bulwark_blow','ชนโล่','hit'],['bastion','ป้อมปราการ','guard'],['rally','รวมพล','heal']],
  renegade:[['outlaw_cut','ฟันแหวก','hit'],['revolt','ก่อกบฏ','area'],['defiance','ท้าทาย','power']],
  swordmaster:[['flash_cut','ฟันแสง','hit'],['moon_cut','จันทร์เสี้ยว','hit'],['zenith_cut','ดาบสวรรค์','hit']],
  berserker:[['frenzy','คลั่ง','hit'],['blood_rush','เดือดดาล','power'],['maelstrom','พายุคลั่ง','area']],
  fire_wizard:[['fire_lance','หอกไฟ','hit'],['inferno','ทะเลเพลิง','area'],['solar_flare','สุริยะ','hit']],
  ice_wizard:[['ice_shard','เกล็ดน้ำแข็ง','hit'],['ice_shell','เกราะเย็น','guard'],['blizzard','พายุหิมะ','area']],
  apostle:[['radiance','รัศมี','hit'],['miracle','ปาฏิหาริย์','heal'],['benediction','พรพิทักษ์','guard']],
  templar:[['oath_bolt','ศรศักดิ์สิทธิ์','hit'],['sanctuary','เขตคุ้มภัย','guard'],['judgement','พิพากษา','area']],
  assassin:[['shadow_edge','คมเงา','hit'],['knife_rain','ฝนมีด','area'],['twin_fang','เขี้ยวคู่','hit']],
  gambler:[['ace_draw','จั่วเอซ','hit'],['double_down','ทบเดิมพัน','hit'],['royal_flush','ไพ่ราชา','hit']],
  artisan:[['precision_blow','ทุบแม่น','hit'],['temper','ชุบแข็ง','guard'],['masterwork','งานชั้นครู','hit']],
  demolitionist:[['blast_cap','จุดชนวน','area'],['shaped_charge','ระเบิดเจาะ','hit'],['chain_blast','ระเบิดต่อ','area']],
  archer:[['wind_arrow','ศรลม','hit'],['arrow_storm','พายุศร','area'],['eagle_eye','ตาเหยี่ยว','power']],
  gunner:[['snap_shot','ยิงเร็ว','hit'],['overload','อัดกระสุน','power'],['rail_shot','ยิงทะลุ','hit']],
  chef:[['saute','ผัดร้อน','hit'],['banquet','งานเลี้ยง','heal'],['spice_mix','เครื่องเทศ','power']],
  food_fighter:[['pan_spin','กระทะหมุน','area'],['heavy_serving','จานหนัก','hit'],['second_helping','เติมพลัง','heal']],
  knight:[['shield_bash','กระแทก','hit'],['iron_wall','กำแพงเหล็ก','guard'],['royal_sweep','กวาดดาบ','area']],
  mage:[['ember','ลูกไฟ','hit'],['frost_burst','พายุน้ำแข็ง','area'],['meteor','อุกกาบาต','hit']],
  priest:[['smite','แสงพิฆาต','hit'],['mend','รักษา','heal'],['halo','วงแสง','area']],
  clown:[['trick_shot','ปากล','hit'],['encore','อังกอร์','power'],['fan_throw','โปรยอาวุธ','area']],
  craftsman:[['hammer_drop','ทุบค้อน','hit'],['forge_heat','เร่งไฟ','power'],['quake','สะเทือน','area']],
  hunter:[['aimed_shot','ยิงเล็ง','hit'],['volley','ห่ากระสุน','area'],['pierce','ยิงเจาะ','hit']],
  cook:[['pan_slap','ตีกระทะ','hit'],['hot_soup','ซุปร้อน','heal'],['flambe','ผัดไฟ','area']],
}
export function title(id:string){
  return id.split('_').map(word=>word.charAt(0).toUpperCase()+word.slice(1)).join(' ')
}
export function activeIds(id:CareerId){
  return id==='warrior'||id==='beginner' ? [...blades.keys()] : moves[id].map(m=>m[0])
}
const active=[...blades.values()]
for(const profile of careers){
  const {id:job,power}=profile
  if(job==='beginner'||job==='warrior')continue
  moves[job].forEach(([id,th,kind],i)=>{
    const {combo,...template}=[...blades.values()][i]!
    const boost=kind==='guard'||kind==='power'?kind:undefined
    const self=!!boost||kind==='heal'
    const name={th,en:title(id)}
    const advanced='parent' in profile
    const range=id==='twin_fang'?36:profile.range
    const equipment=id==='knife_rain'?['throwing']:id==='twin_fang'?['dual_daggers']:profile.weapons
    const chain=job==='gambler'||job==='swordmaster'
    const strength=boost?(boost==='guard'?.3:.2):self?2:kind==='area'?1.45:template.multiplier
    active.push({...template,id,name,level:1+2*i,range,
      ...(advanced?{requirements:{equipment}}:{}),
      ...(chain?{combo:{chain:job,stage:i+1,window:3}}:{}),
      description:{en:name.en,th:th+({hit:' เป้าหมายเดียว',area:' รอบเป้าหมาย 72 px',heal:' ฟื้น HP',guard:' ลดความเสียหาย 6 วิ',power:' เพิ่มพลังโจมตี 6 วิ'})[kind]},
      delivery:self?'instant':range>50?'projectile':'melee',
      target:self?'self':kind==='area'?'area':'hostile',
      damageType:boost?'buff':self?'healing':power==='matk'?'magical':'physical',
      boost,radius:kind==='area'?72:undefined,
      multiplier:advanced?Math.round(strength*(boost?115:110+5*i))/100:strength,
      cooldown:boost?12:self?7:template.cooldown})
  })
}
export const prototypeSkills=skillBook(active)
