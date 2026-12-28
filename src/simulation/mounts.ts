import type {Inventory} from './items.ts'

export const mounts = {
  emberhare:{name:'กระต่ายเพลิงอรุณ',level:1,bonus:35,item:'slime_jelly',count:10}
} as const
type Id=keyof typeof mounts
export interface MountSave {version:1,owned:Id[],selected?:Id,auto:boolean}

export class Mounts {
  private owned=new Set<Id>()
  private selected?:Id
  private riding=false
  private suppressed=false
  auto=false

  constructor(data?:MountSave){
    if(data?.version!==1 || !Array.isArray(data.owned))return
    for(const id of data.owned)if(typeof id==='string' && Object.hasOwn(mounts,id))this.owned.add(id)
    if(data.selected && this.owned.has(data.selected))this.selected=data.selected
    this.auto=data.auto===true
  }
  snapshot():MountSave{
    return {version:1,owned:[...this.owned],selected:this.selected,auto:this.auto}
  }
  get active(){return this.riding && this.selected ? mounts[this.selected] : undefined}
  get multiplier(){return 1+(this.active?.bonus??0)/100}
  grant(id:Id){
    if(typeof id!=='string'||!Object.hasOwn(mounts,id)||this.owned.has(id))return false
    this.owned.add(id)
    return this.select(id)
  }
  exchange(id:Id,bag:Inventory){
    if(typeof id!=='string'||!Object.hasOwn(mounts,id)||this.owned.has(id))return false
    const {item,count}=mounts[id]
    return bag.turnIn(item,count) && this.grant(id)
  }
  select(id:Id){
    if(!this.owned.has(id))return false
    this.dismiss()
    this.selected=id
    return true
  }
  summon(level:number,busy:boolean){
    if(busy||!this.selected||!(level>=mounts[this.selected].level))return false
    this.riding=true
    return true
  }
  dismiss(){
    if(this.riding)this.suppressed=true
    this.riding=false
  }
  travel(running:boolean,distance:number,level:number,busy:boolean){
    // A manual dismissal lasts through the current long approach.
    if(!running||distance<100)this.suppressed=false
    if(running && this.auto && !this.suppressed && !this.riding && distance>=180)
      this.summon(level,busy)
  }
}
