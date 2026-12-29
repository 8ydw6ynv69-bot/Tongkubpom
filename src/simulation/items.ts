import { recipes,craftCost,type RecipeId } from './crafting.ts'
import type { CareerId } from './classes.ts'
import { cards,isCard,maxSockets,readSockets,type CardId } from './cards.ts'
import { offer,stock,type Product } from './shop.ts'
import { readAffixes,rollAffixes,type Affixes } from './affixes.ts'
import { isRarity,rollRarity,type Rarity } from './rarity.ts'
import { checkLoadout, gear, gradePlan, isGrade, type Grade, maxPity, pityBonus, refinementPlan, validRefinement, positions, type Loadout,type Position,type Wearer,type GearError } from './equipment.ts'
import { armor,profiles } from './bestiary.ts'
import type { Actor,Species } from './entities.ts'

interface Definition {
  name:string
  category:'card'|'material'|'consumable'|'equipment'
  rarity:'Common'|'Uncommon'|'Rare'
  recovery?:{resource:'hp'|'sp',amount:number}
}
export type ItemId = typeof armor[number]| CardId|'grade_stone'|'protection_scroll'|'refinement_stone'|'slime_jelly'|'rabbit_horn'|'wolf_fang'|'small_hp'|'small_sp'|
  'starter_dual_daggers'|'starter_dagger'|'starter_gun'|'starter_staff'|'starter_wand'|'starter_throwing'|'starter_cards'|'starter_hammer'|'starter_slingshot'|'starter_bow'|'starter_pan'|
  'night_bat_wings'|'spirit_fox_tail'|'shadow_ninja_necklace'|'wooden_sword'|'iron_sword'|'leather_armor'|'silver_ring'
export const items:Record<ItemId,Definition>={
  slime_card:{name:cards.slime_card.name,category:'card',rarity:'Rare'},
  rabbit_card:{name:cards.rabbit_card.name,category:'card',rarity:'Rare'},
  wolf_card:{name:cards.wolf_card.name,category:'card',rarity:'Rare'},
  protection_scroll:{name:'Protection Scroll',category:'material',rarity:'Uncommon'},
  grade_stone:{name:'Grade Stone',category:'material',rarity:'Rare'},
  refinement_stone:{name:'Refinement Stone',category:'material',rarity:'Uncommon'},
  slime_jelly:{name:'Slime Jelly',category:'material',rarity:'Common'},
  rabbit_horn:{name:'Rabbit Horn',category:'material',rarity:'Common'},
  wolf_fang:{name:'Wolf Fang',category:'material',rarity:'Common'},
  small_hp:{name:'Small HP Potion',category:'consumable',rarity:'Common',recovery:{resource:'hp',amount:100}},
  small_sp:{name:'Small SP Potion',category:'consumable',rarity:'Common',recovery:{resource:'sp',amount:30}},
  starter_dual_daggers:{name:'Twin Daggers',category:'equipment',rarity:'Common'},
  starter_dagger:{name:'Dealer Dagger',category:'equipment',rarity:'Common'},
  starter_gun:{name:'Field Musket',category:'equipment',rarity:'Common'},
  starter_staff:{name:'Apprentice Staff',category:'equipment',rarity:'Common'},
  starter_wand:{name:'Dawn Wand',category:'equipment',rarity:'Common'},
  starter_throwing:{name:'Throwing Knives',category:'equipment',rarity:'Common'},
  starter_cards:{name:'Trick Cards',category:'equipment',rarity:'Common'},
  starter_hammer:{name:'Forge Hammer',category:'equipment',rarity:'Common'},
  starter_slingshot:{name:'Hunter Slingshot',category:'equipment',rarity:'Common'},
  starter_bow:{name:'Archer Short Bow',category:'equipment',rarity:'Common'},
  starter_pan:{name:'Iron Pan',category:'equipment',rarity:'Common'},
  wooden_sword:{name:'Wooden Sword',category:'equipment',rarity:'Common'},
  iron_sword:{name:'Iron Sword',category:'equipment',rarity:'Common'},
  bark_mail:{name:'Bark Mail',category:'equipment',rarity:'Common'},
  quartz_mail:{name:'Quartz Mail',category:'equipment',rarity:'Common'},
  sun_mail:{name:'Sun Mail',category:'equipment',rarity:'Common'},
  frost_mail:{name:'Frost Mail',category:'equipment',rarity:'Common'},
  dragon_mail:{name:'Dragon Mail',category:'equipment',rarity:'Common'},
  leather_armor:{name:'Leather Armor',category:'equipment',rarity:'Common'},
  night_bat_wings:{name:'Night Bat Wings',category:'equipment',rarity:'Common'},
  spirit_fox_tail:{name:'Spirit Fox Tail',category:'equipment',rarity:'Common'},
  shadow_ninja_necklace:{name:'Shadow Ninja Necklace',category:'equipment',rarity:'Common'},
  silver_ring:{name:'Silver Ring',category:'equipment',rarity:'Common'},
}

type Table={gold:[number,number],rolls:[ItemId,number][]}
const accessoryDrops:Partial<Record<Species,ItemId>>={
  quartz_bat:'night_bat_wings',sun_jackal:'spirit_fox_tail',rime_wolf:'shadow_ninja_necklace',
}
function fieldDrops(id:Species):Table {
  const {tier,level,rank,shape}=profiles[id]
  const rate={normal:.04,elite:.2,rare:.4,boss:1}[rank]
  const material={greenleaf_slime:'slime_jelly',horn_rabbit:'rabbit_horn',meadow_wolf:'wolf_fang'} as const
  return {gold:[level*3,level*5],rolls:[[material[shape],.6],['small_hp',.2],['small_sp',.12],
    [armor[tier]!,rate],['refinement_stone',Math.max(.08,rate)],['grade_stone',rate/2]]}
}
const expanded={} as Record<Species,Table>
for(const id of Object.keys(profiles) as Species[]){
  expanded[id]=fieldDrops(id)
  const accessory=accessoryDrops[id]
  if(accessory)expanded[id].rolls.push([accessory,.01])
}
export const tables:Record<Species,Table>={
  ...expanded,
  greenleaf_slime:{gold:[5,10],rolls:[['slime_jelly',.65],['small_hp',.12],['small_sp',.08],
    ['wooden_sword',.05],['leather_armor',.02],['silver_ring',.005],['refinement_stone',.03],['grade_stone',.01],['slime_card',.005]]},
  horn_rabbit:{gold:[10,20],rolls:[['rabbit_horn',.60],['small_hp',.15],['small_sp',.10],
    ['iron_sword',.03],['leather_armor',.03],['silver_ring',.008],['refinement_stone',.05],['grade_stone',.02],['rabbit_card',.003]]},
  meadow_wolf:{gold:[20,35],rolls:[['wolf_fang',.55],['small_hp',.20],['small_sp',.12],
    ['iron_sword',.05],['leather_armor',.04],['silver_ring',.01],['refinement_stone',.08],['grade_stone',.03],['wolf_card',.002]]},
}
export function rollDrops(type:Species,random:()=>number) {
  const {gold:[min,max],rolls}=tables[type]
  const gold=min+Math.floor(random()*(max-min+1))
  const drops:ItemId[]=[]
  for(const [id,chance] of rolls)if(random()<chance)drops.push(id)
  return {gold,drops}
}

export const removalCost=5000
export function rollSockets(random:()=>number){
  const roll=random()
  return roll<.5?0:roll<.85?1:roll<.97?2:3
}

export const capacity=40, warehouseCapacity=100, stackLimit=999
export interface Slot { id:ItemId, quantity:number, locked:boolean, sockets?:readonly (CardId|null)[], instance?:string, grade?:Grade, rarity?:Rarity, affixes?:Affixes, refinement?:number, pity?:number }
export interface InventorySave {
  gold:number
  readyAt:number
  slots:Slot[]
  hideAccessory?:boolean
  equipped?:Loadout
  recovery?:Slot[]
  warehouse?:Slot[]
}
function instanceId(){return crypto.getRandomValues(new Uint32Array(4)).join('-')}
const validInstance=(id:unknown):id is string=>typeof id==='string' && /^\d{1,10}(-\d{1,10}){3}$/.test(id)

export class Inventory {
  private readonly random:()=>number
  constructor(random=Math.random){this.random=random}
  private content:Slot[]=[]
  private stored:Slot[]=[]
  get warehouse():readonly Readonly<Slot>[] {return this.stored}
  private recovery:Slot[]=[]
  get pending(){return this.recovery.length}
  private recover(){
    while(this.recovery.length && this.content.length<capacity)this.content.push(this.recovery.shift()!)
  }
  hideAccessory=false
  private worn:Loadout=Object.freeze({})
  get equipped():Readonly<Loadout>{return this.worn}

  // Called only on confirmed advancement. Keep a compatible sword in place.
  issueStarter(who:Wearer){
    const previous=this.worn.mainHand
    if(previous && !checkLoadout(this.worn,who)){
      // A Clown may already be wearing the primary Assassin weapon.
      if(who.classId==='assassin' && previous.id==='starter_throwing'){
        const kit=new Inventory(this.random)
        kit.add('starter_dual_daggers',1,'Common')
        this.recovery.push(...kit.content)
        this.recover()
        this.revision++
      }
      return
    }
    const kit=new Inventory(this.random)
    for(const weapon of who.weapons){
      const id=weapon==='sword'?'wooden_sword':`starter_${weapon}` as ItemId
      if(!kit.add(id,1,'Common'))return
    }
    const [mainHand,...extra]=kit.content
    const next={...this.worn,mainHand}
    if(!mainHand || checkLoadout(next,who))return
    if(previous)this.recovery.push(previous)
    this.worn=Object.freeze(next)
    this.recovery.push(...extra)
    this.recover()
    this.revision++
  }

  // Validate the whole candidate before moving either item. A swap reuses the incoming bag cell.
  change(place:Position,item:Slot|null,who:Wearer,busy:boolean,commit=false):GearError|Loadout {
    if(busy)return 'busy'
    if(!Object.hasOwn(positions,place))return 'slot'
    const previous=this.worn[place]
    const index=item ? this.content.indexOf(item) : -1
    if(item ? index<0 || !item.instance : item!==null || !previous)return 'invalid'
    if(!item && this.content.length>=capacity)return 'full'
    const next={...this.worn}
    if(item)next[place]=item
    else delete next[place]
    const error=checkLoadout(next,who)
    if(error)return error
    if(commit){
      if(previous && item)this.content[index]=previous
      else if(previous)this.content.push(previous)
      else this.content.splice(index,1)
      this.worn=Object.freeze(next)
      this.recover()
      this.revision++
    }
    return next
  }
  private wallet=0
  revision=0
  private readyAt=0
  cooldown(now:number){return Math.max(0,this.readyAt-now)}

  use(slot:Slot,player:Actor,now:number) {
    if(!this.content.includes(slot) || slot.locked || !player.alive || player.type!=='player' ||
       !Number.isFinite(now) || now<this.readyAt)return false
    const recovery=items[slot.id].recovery
    if(!recovery)return false
    const {resource,amount}=recovery
    const max=resource==='hp' ? player.stats.maxHp : player.stats.maxSp
    if(player[resource]>=max)return false
    player[resource]=Math.min(max,player[resource]+amount)
    if(--slot.quantity===0)this.content.splice(this.content.indexOf(slot),1)
    this.recover()
    this.readyAt=now+3000
    this.revision++
    return true
  }

  // Isolate a batch of shop and warehouse commands behind one revision check.
  stage(){
    const revision=this.revision
    const draft=new Inventory(this.random)
    const data=this.snapshot()
    draft.content=data.slots
    draft.stored=data.warehouse??[]
    draft.recovery=data.recovery??[]
    draft.hideAccessory=this.hideAccessory
    draft.worn=this.worn
    draft.wallet=this.wallet
    draft.readyAt=this.readyAt
    return {draft,commit:()=>{
      if(this.revision!==revision)return false
      this.content=draft.content
      this.stored=draft.stored
      this.recovery=draft.recovery
      this.wallet=draft.wallet
      this.revision++
      return true
    }}
  }

  snapshot():InventorySave {
    const data:InventorySave={gold:this.wallet,slots:this.content.map(s=>({...s})),readyAt:this.readyAt}
    if(this.hideAccessory)data.hideAccessory=true
    if(Object.keys(this.worn).length)
      data.equipped=Object.fromEntries(Object.entries(this.worn).map(([k,s])=>[k,{...s}]))
    if(this.stored.length)data.warehouse=this.stored.map(s=>({...s}))
    if(this.recovery.length)data.recovery=this.recovery.map(s=>({...s}))
    return data
  }

  static restore(data?:InventorySave,now=Date.now(),who?:Wearer,migrateHunter=false){
    const bag=new Inventory()
    if(!data)return bag
    bag.hideAccessory=data.hideAccessory===true
    if(Number.isSafeInteger(data.gold) && data.gold>=0)bag.wallet=data.gold
    if(Number.isFinite(data.readyAt) && data.readyAt>now)bag.readyAt=Math.min(now+3000,data.readyAt)
    const seen=new Set<string>()
    function read(s:Slot,fromGear=false):Slot|undefined {
      if(!s || typeof s.id!=='string' || !Object.hasOwn(items,s.id))return
      const equip=items[s.id].category==='equipment'
      if(!fromGear && typeof s.locked!=='boolean')return
      const entry:Slot={id:s.id,quantity:s.quantity,locked:s.locked===true}
      // Only on save import, before checking class eligibility. Keep the instance and upgrades.
      if(migrateHunter && who?.classId==='hunter' && entry.id==='starter_bow')entry.id='starter_slingshot'
      if(equip){
        if(!fromGear && (s.quantity!==1 || !validInstance(s.instance)))return
        if(typeof s.instance==='string' && seen.has(s.instance))return
        if(typeof s.instance==='string')seen.add(s.instance)
        entry.sockets=readSockets(s.sockets)
        entry.grade=isGrade(s.grade)?s.grade:'Normal'
        entry.instance=validInstance(s.instance)?s.instance:instanceId()
        if(gear[s.id]?.refine && validRefinement(s.refinement))entry.refinement=s.refinement
        if(gear[s.id]?.refine && pityBonus(s.pity))entry.pity=s.pity
        entry.rarity=isRarity(s.rarity)?s.rarity:'Common'
        const affixes=readAffixes(gear[s.id]!.slots[0]!,entry.rarity,s.affixes)
        if(affixes)entry.affixes=affixes
        entry.quantity=1
      } else if(s.instance!==undefined || !Number.isInteger(s.quantity) || s.quantity<1 || s.quantity>stackLimit)return
      return entry
    }
    // Bag ownership wins duplicate references. Invalid placements go back to the
    // bag, or wait in the save until a cell opens. Never overwrite another slot.
    if(Array.isArray(data.slots))for(const raw of data.slots){
      const entry=read(raw)
      if(entry)bag.recovery.push(entry)
    }
    const worn:Loadout={}
    if(data.equipped && typeof data.equipped==='object'){
      for(const [key,raw] of Object.entries(data.equipped)){
        const entry=read(raw,true)
        if(!entry)continue
        if(who && gear[entry.id] && Object.hasOwn(positions,key) &&
           !checkLoadout({...worn,[key]:entry},who))worn[key as Position]=entry
        else bag.recovery.push(entry)
      }
    }
    if(Array.isArray(data.recovery))for(const raw of data.recovery){
      const entry=read(raw)
      if(entry)bag.recovery.push(entry)
    }
    if(Array.isArray(data.warehouse))for(const raw of data.warehouse){
      const entry=read(raw)
      if(!entry)continue
      if(bag.stored.length<warehouseCapacity)bag.stored.push(entry)
      else bag.recovery.push(entry)
    }
    bag.worn=Object.freeze(worn)
    bag.recover()
    return bag
  }
  get gold(){return this.wallet}
  get slots():readonly Readonly<Slot>[] {return this.content}

  // Stage both containers together. Only publish after the character write succeeds.
  planTransfer(item:Slot,count:number,withdraw:boolean,map:string){
    const index=(withdraw?this.stored:this.content).indexOf(item)
    if(map!=='silverhaven' || index<0 || !Number.isSafeInteger(count) ||
       count<1 || count>item.quantity || Object.values(this.worn).includes(item))return 'invalid'
    const revision=this.revision
    const data=this.snapshot()
    const storage=data.warehouse??=[]
    const source=withdraw?storage:data.slots
    const target=withdraw?data.slots:storage
    let left=count
    if(!item.instance)for(const slot of target){
      if(slot.id!==item.id || slot.locked!==item.locked)continue
      const moved=Math.min(stackLimit-slot.quantity,left)
      slot.quantity+=moved
      left-=moved
      if(!left)break
    }
    if(left){
      if(target.length>=(withdraw?capacity:warehouseCapacity))return 'full'
      target.push({...item,quantity:left})
    }
    if(count===item.quantity)source.splice(index,1)
    else source[index]!.quantity-=count
    if(data.recovery?.length && data.slots.length<capacity)data.slots.push(data.recovery.shift()!)
    return {data,commit:()=>{
      if(this.revision!==revision)return false
      this.content=data.slots
      this.stored=storage
      this.recovery=data.recovery??[]
      this.revision++
      return true
    }}
  }

  planInsertion(item:Slot,index:number,card:Slot){
    const source=this.content.indexOf(card)
    const target=this.content.indexOf(item)
    const worn=Object.entries(this.worn).find(([,slot])=>slot===item)
    if(source<0 || !isCard(card.id) || card.locked || card.quantity<1 ||
       (target<0 && !worn) || !item.instance || item.locked || !Number.isInteger(index) ||
       item.sockets?.[index]!==null)return
    const revision=this.revision
    const data=this.snapshot()
    const next=worn?data.equipped![worn[0] as Position]!:data.slots[target]!
    const sockets=[...item.sockets]
    sockets[index]=card.id
    const filled=readSockets(sockets)
    Object.assign(next,{sockets:filled})
    if(--data.slots[source]!.quantity===0){
      data.slots.splice(source,1)
      if(data.recovery?.length)data.slots.push(data.recovery.shift()!)
    }
    return {data,commit:()=>{
      if(this.revision!==revision)return false
      item.sockets=filled
      if(--card.quantity===0)this.content.splice(source,1)
      this.recover()
      this.revision++
      return true
    }}
  }

  get gradeStones(){
    return this.content.reduce((n,s)=>n+(s.id==='grade_stone' && !s.locked?s.quantity:0),0)
  }

  planGrade(item:Slot){
    const step=gradePlan(item)
    const target=this.content.indexOf(item)
    const worn=Object.entries(this.worn).find(([,slot])=>slot===item)
    if(!step || !item.instance || item.locked || (target<0 && !worn) || this.wallet<step.gold)return
    const revision=this.revision
    const data=this.snapshot()
    const next=worn?data.equipped![worn[0] as Position]!:data.slots[target]!
    Object.assign(next,{grade:step.target})
    data.gold-=step.gold
    let left:number=step.stones
    const payments:{stack:Slot,amount:number}[]=[]
    for(const [i,stack] of this.content.entries()){
      if(stack.id!=='grade_stone' || stack.locked)continue
      const amount=Math.min(left,stack.quantity)
      payments.push({stack,amount})
      data.slots[i]!.quantity-=amount
      left-=amount
      if(!left)break
    }
    if(left)return
    data.slots=data.slots.filter(s=>s.quantity>0)
    while(data.recovery?.length && data.slots.length<capacity)data.slots.push(data.recovery.shift()!)
    return {data,commit:()=>{
      if(this.revision!==revision)return false
      this.wallet-=step.gold
      item.grade=step.target
      for(const {stack,amount} of payments)stack.quantity-=amount
      this.content=this.content.filter(s=>s.quantity>0)
      this.recover()
      this.revision++
      return true
    }}
  }

  planRemoval(item:Slot,index:number){
    const card=item.sockets?.[index]
    const target=this.content.indexOf(item)
    const worn=Object.entries(this.worn).find(([,slot])=>slot===item)
    if(!Number.isInteger(index) || !isCard(card) || !item.sockets || !item.instance ||
       item.locked || (target<0 && !worn) || this.wallet<removalCost || !this.fits(card))return
    const revision=this.revision
    const data=this.snapshot()
    const next=worn?data.equipped![worn[0] as Position]!:data.slots[target]!
    const sockets=readSockets(item.sockets.map((id,i)=>i===index?null:id))
    Object.assign(next,{sockets})
    data.gold-=removalCost
    const stack=data.slots.find(s=>s.id===card && s.quantity<stackLimit)
    if(stack)stack.quantity++
    else data.slots.push({id:card,quantity:1,locked:false})
    return {data,commit:()=>{
      if(this.revision!==revision || !this.add(card))return false
      this.wallet-=removalCost
      item.sockets=sockets
      return true
    }}
  }

  planCraft(id:RecipeId,level:number,career:CareerId,map:string,busy:boolean){
    if(map!=='silverhaven' || busy || typeof id!=='string' || !Object.hasOwn(recipes,id))return 'invalid'
    const recipe=recipes[id]
    if(!Number.isSafeInteger(level) || level<recipe.level)return 'level'
    const gold=craftCost(id,career)
    if(this.wallet<gold)return 'gold'
    // Check the original bag before turnIn can move recovery items into freed cells.
    if(recipe.materials.some(([key,n])=>this.available(key)<n))return 'materials'
    const {draft,commit}=this.stage()
    for(const [key,n] of recipe.materials)if(!draft.turnIn(key,n))return 'materials'
    draft.wallet-=gold
    if(!draft.add(id,1,undefined,0,'Normal',undefined,{unlockedOnly:true}))return 'full'
    return {data:draft.snapshot(),commit}
  }

  available(id:ItemId){
    return this.content.reduce((n,s)=>n+(s.id===id && !s.locked?s.quantity:0),0)
  }

  turnIn(id:ItemId,quantity:number){
    if(items[id]?.category!=='material'||!Number.isSafeInteger(quantity)||quantity<1)return false
    const stacks=this.content.filter(s=>s.id===id&&!s.locked)
    if(stacks.reduce((n,s)=>n+s.quantity,0)<quantity)return false
    for(const stack of stacks){
      const used=Math.min(quantity,stack.quantity)
      stack.quantity-=used
      quantity-=used
      if(!quantity)break
    }
    this.content=this.content.filter(s=>s.quantity>0)
    this.recover()
    this.revision++
    return true
  }

  deposit(amount:number) {
    if(!Number.isSafeInteger(amount) || amount<=0 || !Number.isSafeInteger(this.wallet+amount))return false
    this.wallet+=amount
    this.revision++
    return true
  }

  fits(id:ItemId) {
    return this.content.length<capacity || (items[id].category!=='equipment' &&
      this.content.some(s=>s.id===id && s.quantity<stackLimit))
  }

  // Return the quantity actually accepted, leaving any remainder with the caller.
  add(id:ItemId,amount=1,rarity?:Rarity,refinement=0,grade:Grade='Normal',socketCount?:number,options?:{affixes?:Affixes,lock?:boolean,unlockedOnly?:boolean}) {
    if(socketCount!==undefined && (!Number.isInteger(socketCount) || socketCount<0 || socketCount>maxSockets || (socketCount && !gear[id])))return 0
    if(!isGrade(grade) || (grade!=='Normal' && !gear[id]))return 0
    if(!validRefinement(refinement) || (refinement && !gear[id]?.refine))return 0
    if(rarity!==undefined && !isRarity(rarity))return 0
    if(!Object.hasOwn(items,id) || !Number.isSafeInteger(amount) || amount<=0)return 0
    const equip=items[id].category==='equipment'
    const rolled=options?.affixes && rarity && equip ? readAffixes(gear[id]!.slots[0]!,rarity,options.affixes):undefined
    if(options?.affixes && !rolled)return 0
    let left=amount
    if(!equip)for(const slot of this.content) {
      if(slot.id!==id || (options?.unlockedOnly && slot.locked) || slot.quantity===stackLimit)continue
      const n=Math.min(left,stackLimit-slot.quantity)
      slot.quantity+=n
      if(options?.lock)slot.locked=true
      left-=n
      if(!left)break
    }
    while(left && this.content.length<capacity) {
      const quantity= equip ? 1 : Math.min(left,stackLimit)
      const slot:Slot={id,quantity,locked:!!options?.lock}
      if(equip){
        slot.sockets=readSockets(Array(socketCount??rollSockets(this.random)).fill(null))
        slot.grade=grade
        if(refinement)slot.refinement=refinement
        slot.instance=instanceId()
        slot.rarity=rarity??rollRarity(this.random)
        slot.affixes=rolled??rollAffixes(gear[id]!.slots[0]!,slot.rarity,this.random)
      }
      this.content.push(slot)
      left-=quantity
    }
    if(left!==amount)this.revision++
    return amount-left
  }

  buy(id:Product,quantity:number,map:string,unlockedOnly=false) {
    if(map!=='silverhaven' || typeof id!=='string' || !Object.hasOwn(stock,id) ||
       !Number.isSafeInteger(quantity) || quantity<1)return 'invalid'
    const cost=stock[id]*quantity
    if(!Number.isSafeInteger(cost) || cost>this.wallet)return 'funds'
    // add accepts partial stacks, so reserve room for the whole order first.
    const room=this.content.reduce((n,s)=>n+(s.id===id && !(unlockedOnly && s.locked)?stackLimit-s.quantity:0),
      (capacity-this.content.length)*stackLimit)
    if(quantity>room)return 'full'
    this.add(id,quantity,undefined,0,"Normal",undefined,{unlockedOnly})
    this.wallet-=cost
    return 'ok'
  }

  sell(item:Slot,quantity:number,map:string,confirmed=false) {
    const index=this.content.indexOf(item)
    if(map!=='silverhaven' || index<0 || item.locked || Object.values(this.worn).includes(item) ||
       !Number.isSafeInteger(quantity) || quantity<1 || quantity>item.quantity)return 'invalid'
    const {price,confirm}=offer(item)
    if(!price)return 'invalid'
    if(confirm && confirmed!==true)return 'confirm'
    if(!this.deposit(price*quantity))return 'overflow'
    item.quantity-=quantity
    if(!item.quantity)this.content.splice(index,1)
    this.recover()
    return 'ok'
  }

  get stones(){
    return this.content.reduce((n,s)=>n+(s.id==='refinement_stone' && !s.locked?s.quantity:0),0)
  }

  get scrolls(){
    return this.content.reduce((n,s)=>n+(s.id==='protection_scroll' && !s.locked?s.quantity:0),0)
  }

  refine(item:Slot,random=this.random,protect=false) {
    if(typeof protect!=='boolean')return
    const scroll=protect && this.content.find(s=>s.id==='protection_scroll' && !s.locked)
    if(protect && !scroll)return
    if(!item?.instance || (!this.content.includes(item) && !Object.values(this.worn).includes(item)))return
    const plan=refinementPlan(item)
    if(!plan || this.wallet<plan.gold || this.stones<plan.stones)return
    const roll=random()
    if(!Number.isFinite(roll) || roll<0 || roll>=1)return
    const success=roll<plan.chance/100
    const level=success?plan.target:protect?plan.level:plan.failure

    // Commit once, after ownership, payment and the roll have all been validated.
    if(scroll)scroll.quantity--
    this.wallet-=plan.gold
    let remaining=plan.stones
    for(const stack of this.content){
      if(stack.id!=='refinement_stone' || stack.locked)continue
      const used=Math.min(remaining,stack.quantity)
      stack.quantity-=used
      remaining-=used
      if(!remaining)break
    }
    this.content=this.content.filter(s=>s.quantity>0)
    item.refinement=level
    if(success)delete item.pity
    else item.pity=Math.min(maxPity,plan.pity+2)
    this.recover()
    this.revision++
    return {success,level}
  }

  toggle(slot:Slot) {
    if(!this.content.includes(slot))return
    slot.locked=!slot.locked
    this.revision++
  }

  sort() {
    this.content.sort((a,b)=>items[a.id].category.localeCompare(items[b.id].category)
      || a.id.localeCompare(b.id) || b.quantity-a.quantity)
    this.revision++
  }
}
