import { roster,type Species } from './bestiary.ts'
import { fields,type Field,type MapId } from './maps.ts'
import type { Inventory,ItemId } from './items.ts'
import { Progression } from './progression.ts'

interface Quest {
  id:string
  field:Field
  level:number
  target:Species
  kills:number
  material?:ItemId
  quantity:number
  exp:number
  gold:number
  item:ItemId
}
export const quests:Quest[]=[
  {id:'first_hunt',field:'greenleaf_meadow',level:1,target:'greenleaf_slime',kills:3,
    quantity:0,exp:80,gold:60,item:'small_hp'},
  ...fields.map((field,i):Quest=>({
    id:'survey_'+field,field,level:i?i*10:3,target:roster[field][1],kills:4,
    material:'rabbit_horn',quantity:2,exp:200+i*650,gold:150+i*300,item:'refinement_stone',
  })),
  ...fields.map((field,i):Quest=>({
    id:'hunt_'+field,field,level:8+i*10,target:roster[field][5],kills:1,
    quantity:0,exp:400+i*900,gold:500+i*500,item:'grade_stone',
  })),
]
quests.sort((a,b)=>a.level-b.level)

export type Journal={version:1,entries:Record<string,number|'claimed'>}
export class QuestBook {
  private entries:Journal['entries']={}
  revision=0
  constructor(saved?:Journal){
    if(saved?.version!==1)return
    for(const q of quests){
      const n=saved.entries?.[q.id]
      if(n==='claimed'||(typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=q.kills))this.entries[q.id]=n
    }
  }
  snapshot():Journal{return {version:1,entries:{...this.entries}}}
  status(q:Quest){return this.entries[q.id]}
  accept(id:string,map:MapId,p:Progression){
    const q=quests.find(q=>q.id===id)
    if(!q||map!=='silverhaven'||p.level<q.level||this.status(q)!==undefined)return false
    this.entries[id]=0
    this.revision++
    return true
  }
  killed(field:Field,type:Species){
    for(const q of quests){
      const n=this.status(q)
      if(q.field===field&&q.target===type&&typeof n==='number'&&n<q.kills){
        this.entries[q.id]=n+1
        this.revision++
      }
    }
  }
  collected(q:Quest,bag:Inventory){
    return bag.slots.reduce((n,s)=>n+(s.id===q.material&&!s.locked?s.quantity:0),0)
  }
  plan(id:string,map:MapId,p:Progression,bag:Inventory){
    const q=quests.find(q=>q.id===id)
    if(!q||map!=='silverhaven'||p.level<q.level||this.status(q)!==q.kills)return
    const stage=bag.stage(),draft=stage.draft
    if(q.material&&!draft.turnIn(q.material,q.quantity))return
    if(!draft.deposit(q.gold)||draft.add(q.item)!==1)return
    const total=p.total,revision=this.revision
    const next=Progression.restore(p.snapshot())
    const gain=next.grant(q.exp)
    const journal=this.snapshot()
    journal.entries[id]='claimed'
    return {journal,inventory:draft.snapshot(),progression:next.snapshot(),gain,commit:()=>{
      if(revision!==this.revision||p.total!==total||!stage.commit())return false
      p.grant(gain)
      this.entries[id]='claimed'
      this.revision++
      return true
    }}
  }
}
