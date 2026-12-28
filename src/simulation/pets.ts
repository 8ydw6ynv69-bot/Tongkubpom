import type { Inventory } from './items.ts'

export const foods=['slime_jelly','rabbit_horn','wolf_fang'] as const
type Food=typeof foods[number]
type Species='bud'|'sprig'|'sun'|'moon'
type Path={to:Species,level:number,growth:number,item:Food,count:number}
type SpeciesData={
  title:string,stage:number,rarity:string,color:number,favorite:Food,
  bonus:Partial<Record<'atk'|'def'|'matk',number>>,paths:Path[]
}
export const species:Record<Species,SpeciesData>={
  bud:{title:'ตูมหมอก',stage:1,rarity:'Common',color:0x91dbac,favorite:'slime_jelly',bonus:{def:1},
    paths:[{to:'sprig',level:2,growth:1,item:'slime_jelly',count:2}]},
  sprig:{title:'ยอดหมอก',stage:2,rarity:'Uncommon',color:0x52d5c2,favorite:'rabbit_horn',bonus:{def:2},
    paths:[{to:'sun',level:4,growth:3,item:'rabbit_horn',count:3},
           {to:'moon',level:4,growth:3,item:'wolf_fang',count:3}]},
  sun:{title:'หมอกอรุณ',stage:3,rarity:'Rare',color:0xffb85e,favorite:'rabbit_horn',bonus:{def:2,atk:2},paths:[]},
  moon:{title:'หมอกจันทร์',stage:3,rarity:'Rare',color:0xc2a4ff,favorite:'wolf_fang',bonus:{def:2,matk:2},paths:[]}
}
export const rules={perKill:5,secondsPerPoint:30,hungry:10,maxLevel:20}
export const required=(level:number)=>level*20
type Pet={id:string,name:string,kind:Species,level:number,exp:number,growth:number,hunger:number,elapsed:number}
type Feeding={enabled:boolean,food:Food,threshold:number,reserve:number}
export type PetSave={version:1,eggs:string[],pets:Pet[],active:string|null,auto:Feeding}
export type FeedReport={feeds:number,foodUsed:Partial<Record<Food,number>>}
const valid=(n:number,max:number)=>Number.isSafeInteger(n)&&n>=0&&n<=max
function settings(a:Feeding){
  return a && typeof a.enabled==='boolean' && foods.includes(a.food) &&
    valid(a.threshold,99) && valid(a.reserve,999)
}

// Egg IDs become permanent companion IDs. Never reissue an egg on a partial restore.
export class Pets {
  private data:PetSave={version:1,eggs:['mist-1','mist-2'],pets:[],active:null,
    auto:{enabled:false,food:'slime_jelly',threshold:30,reserve:2}}
  revision=0
  private retry=0
  private changed:()=>void
  constructor(saved?:PetSave,changed=()=>{}){
    this.changed=changed
    if(saved===undefined)return
    const ids=this.data.eggs
    this.data.eggs=[]
    if(saved?.version!==1)return
    if(settings(saved.auto))this.data.auto={...saved.auto}
    for(const id of ids){
      const p=Array.isArray(saved.pets) && saved.pets.find(x=>x?.id===id)
      if(!p){
        if(Array.isArray(saved.eggs)&&saved.eggs.includes(id))this.data.eggs.push(id)
        continue
      }
      if(!Object.hasOwn(species,p.kind)||typeof p.name!=='string'||!valid(p.level,rules.maxLevel)||!p.level||
        !valid(p.exp,required(p.level)-1)||!valid(p.growth,100)||!valid(p.hunger,100)||
        !(p.elapsed>=0&&p.elapsed<rules.secondsPerPoint&&Number.isFinite(p.elapsed)))continue
      this.data.pets.push({...p,name:p.name.slice(0,24)})
      if(saved.active===id)this.data.active=id
    }
  }
  snapshot(){return structuredClone(this.data)}
  get eggs(){return this.data.eggs as readonly string[]}
  get list():readonly Readonly<Pet>[]{return this.data.pets}
  get auto():Readonly<Feeding>{return this.data.auto}
  get active(){return this.data.pets.find(p=>p.id===this.data.active)}
  get bonus(){
    const p=this.active
    return p && p.hunger>rules.hungry ? species[p.kind].bonus : {}
  }
  private update(){
    this.revision++
    this.changed()
    return true
  }
  configure(a:Feeding){
    if(!settings(a))return false
    this.data.auto={...a}
    this.retry=0
    this.revision++
    return true
  }
  hatch(id:string){
    const index=this.data.eggs.indexOf(id)
    if(index<0)return false
    this.data.eggs.splice(index,1)
    this.data.pets.push({id,name:'ละออง '+id.slice(-1),kind:'bud',level:1,exp:0,growth:0,hunger:70,elapsed:0})
    return this.equip(id)
  }
  equip(id:string|null){
    if(id!==null&&!this.list.some(p=>p.id===id))return false
    this.data.active=id
    this.retry=0
    return this.update()
  }
  killed(){
    const p=this.active
    if(!p||p.level>=rules.maxLevel)return
    p.exp+=rules.perKill
    while(p.exp>=required(p.level)){
      p.exp-=required(p.level++)
      if(p.level===rules.maxLevel)p.exp=0
    }
    this.revision++
  }
  feed(bag:Inventory,food:Food,reserve=0){
    const p=this.active
    if(!p||p.hunger===100||!foods.includes(food)||!valid(reserve,999)||
      bag.available(food)<=reserve||!bag.turnIn(food,1))return false
    p.hunger=Math.min(100,p.hunger+(food===species[p.kind].favorite?40:25))
    p.growth=Math.min(100,p.growth+1)
    return this.update()
  }
  evolve(bag:Inventory,id:string,to:string){
    const p=this.active
    if(!p||p.id!==id)return false
    const path=species[p.kind].paths.find(x=>x.to===to)
    if(!path||p.level<path.level||p.growth<path.growth||!bag.turnIn(path.item,path.count))return false
    p.kind=path.to
    return this.update()
  }
  advance(dt:number,bag?:Inventory,report?:FeedReport){
    const p=this.active
    if(!p||!Number.isFinite(dt)||dt<=0)return
    if(p.hunger){
      p.elapsed+=dt
      const loss=Math.floor((p.elapsed+1e-8)/rules.secondsPerPoint)
      if(loss){
        p.elapsed=Math.max(0,p.elapsed-loss*rules.secondsPerPoint)
        p.hunger=Math.max(0,p.hunger-loss)
        this.update()
      }
    }
    const a=this.auto
    if(!report||!bag||!a.enabled||p.hunger>a.threshold)return
    this.retry-=dt
    if(this.retry>0)return
    this.retry=1
    if(this.feed(bag,a.food,a.reserve)){
      report.feeds++
      report.foodUsed[a.food]=(report.foodUsed[a.food]??0)+1
    }
  }
}
