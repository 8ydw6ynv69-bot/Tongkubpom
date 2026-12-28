import { wearer } from '../simulation/equipment.ts'
import { initial } from '../simulation/status.ts'
import { validateSave, type Settings } from '../persistence.ts'
import { Progression, requirements, levelCap } from '../simulation/progression.ts'
import { jobCosts, jobMaximum, jobCap } from '../simulation/jobs.ts'
import { items, capacity, Inventory, type ItemId } from '../simulation/items.ts'
import { monsters, type Species } from '../simulation/entities.ts'
import { safeEdge } from '../simulation/maps.ts'
import type { Combat } from '../simulation/combat.ts'

export type Edit = 'base'|'job'|'baseExp'|'jobExp'|'clear'|'reset'
const cost=(table:readonly number[],level:number)=>table.slice(0,level-1).reduce((a,b)=>a+b,0)

// Rehydrate through the same budget, skill and gear checks as an ordinary load.
export function editSave(save:Settings['saved'],edit:Edit,n=1,classId?:string) {
  if(edit==='reset')return validateSave(null)
  if(edit==='clear' && save.inventory)
    return validateSave({...save,inventory:{...save.inventory,slots:[],recovery:[]}})
  if(!Number.isSafeInteger(n) || n<1 || save.version!==7)return
  const p=Progression.restore(save.progression,save.job)
  if(edit==='base' || edit==='baseExp'){
    if(edit==='base' && n>levelCap)return
    const next=edit==='base' ? new Progression() : p
    next.grant(edit==='base' ? cost(requirements,n) : n)
    return validateSave({...save,progression:next.snapshot()})
  }
  if(edit!=='job' && edit!=='jobExp')return
  if(edit==='job' && n>jobCap)return
  if(edit==='job' && (!p.job.advanced || (classId && classId!==p.job.profile.id))){
    const next=Progression.restore(save.progression)
    if(!next.job.advance(next.level,save.map!,classId??'warrior',true,()=>{}))return
    const who=wearer(next.level,next.job.profile.id,save.attributes??initial)
    const bag=Inventory.restore(save.inventory,Date.now(),who)
    bag.issueStarter(who)
    return validateSave({...save,inventory:bag.snapshot(),job:{...next.job.snapshot(),total:cost(jobCosts,n)}})
  }
  if(!p.job.advanced)return
  const total=edit==='job' ? cost(jobCosts,n) : Math.min(jobMaximum,p.job.total+n)
  return validateSave({...save,job:{...p.job.snapshot(),total}})
}

export function giveEquipment(bag:Inventory) {
  const ids=(Object.keys(items) as ItemId[]).filter(id=>items[id].category==='equipment' && !id.startsWith('starter_'))
  if(capacity-bag.slots.length<ids.length)return false
  for(const id of ids)bag.add(id)
  return true
}

export function spawnMonster(fight:Combat|undefined,type:Species) {
  if(!fight || !Object.hasOwn(monsters,type) || fight.slots.length>=32)return false
  const pos=fight.player.position
  const zone={type,x:Math.max(safeEdge+48,pos.x),y:pos.y,radius:64,count:1}
  const slot=fight.spawn(zone,0,fight.time,pos)
  if(!slot)return false
  fight.slots.push(slot)
  return true
}
