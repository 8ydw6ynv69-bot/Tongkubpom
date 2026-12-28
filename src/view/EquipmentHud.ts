import { cards,isCard,type CardId } from '../simulation/cards.ts'
import { tiers } from '../simulation/rarity.ts'
import { baseStats,gear,places,positions,rejection,type Position,type Loadout } from '../simulation/equipment.ts'
import { derive,type Derived } from '../simulation/status.ts'
import { items,type Slot,type Inventory,type InventorySave } from '../simulation/items.ts'
import type { Session } from '../simulation/session.ts'
import type { Progression } from '../simulation/progression.ts'

export interface GearControls {
  session:()=>Session
  progression:Progression
  writeInventory:(data:InventorySave,done:(ok:boolean)=>void)=>void
  locked:()=>boolean
  preview:(canvas:HTMLCanvasElement,worn:Loadout)=>void
}
const label:Record<keyof Derived,string>={
  atk:'ATK',def:'DEF',maxHp:'MaxHP',maxSp:'MaxSP',crit:'CRIT',flee:'FLEE',
  matk:'MATK',hit:'HIT',aspd:'ASPD',mdef:'MDEF',healing:'พลังรักษา',regen:'SP regen',
}
export const accessoryIcons={night_bat_wings:'🦇',spirit_fox_tail:'🦊',shadow_ninja_necklace:'📿'}
export function itemName(item:Slot){
  return items[item.id].name+(gear[item.id]?.refine?' +'+(item.refinement??0):'')
}
export function cardEffect(id:CardId){
  const {stat,amount}=cards[id]
  return stat+' +'+amount+(stat==='CRIT'?' จุดเปอร์เซ็นต์':'%')
}
export function options(item:Slot) {
  const lines=Object.entries(item.affixes??{}).map(([key,value])=>
    key+' +'+value+(key==='ASPD'?'%':key==='CRIT'?' จุดเปอร์เซ็นต์':'')
  )
  if(item.sockets?.length)lines.push(...item.sockets.map((id,i)=>
    'ช่อง '+(i+1)+' · '+(id?cards[id].name+' '+cardEffect(id):'ว่าง')))
  return lines.join(' · ')
}
function difference(before:Derived,after:Derived) {
  const changes:string[]=[]
  for(const key of Object.keys(before) as (keyof Derived)[]){
    const d=after[key]-before[key]
    if(!d)continue
    const value=key==='crit'?Number((d*100).toFixed(2))+'%':Number(d.toFixed(3))
    changes.push(label[key]+' '+(d>0?'+':'')+value)
  }
  return changes.join(' · ') || 'ค่าเท่าเดิม'
}

export function equipmentHud(control:GearControls,detail:HTMLElement,changed:()=>void,insert:(item:Slot,index:number,card:Slot)=>void,bag:Inventory) {
  const root=document.querySelector<HTMLElement>('#worn')!
  const canvas=root.querySelector('canvas')!
  let place:Position='mainHand'
  const buttons=places.map((key,i)=>{
    const b=document.createElement('button')
    b.dataset.place=key
    b.style.gridArea=(i%5+1)+' / '+(i<5?1:3)
    b.onclick=key==='necklace'?()=>{
      bag.hideAccessory=!bag.hideAccessory
      changed()
    }:()=>{place=key;show()}
    root.append(b)
    return b
  })
  function inspect(item:Slot,worn?:Position){
    const s=control.session(), rule=gear[item.id]!
    const info=document.createElement('div')
    const req=['Lv.'+rule.level,rule.classes?.map(c=>c[0]!.toUpperCase()+c.slice(1)).join(' / '),rule.weapon,
      rule.hands===1?'1H':rule.hands===2?'2H':'',...Object.entries(rule.requires??{}).map(([k,v])=>k+' '+v)]
    const effects=Object.entries({...baseStats(item),...rule.attributes}).map(([k,v])=>
      (label[k as keyof Derived]??k)+' +'+(k==='crit'?v*100+'%':v))
    info.className='gear-info'
    info.innerHTML=`<small>${req.filter(Boolean).join(' · ')}</small><b>${effects.join(' · ')}</b>`
    const rolls=options(item)
    if(rolls){
      const line=document.createElement('small')
      line.textContent='ออปชัน · '+rolls
      info.append(line)
    }
    const index=item.sockets?.indexOf(null)??-1
    if(index>=0){
      const hint=document.createElement('small')
      hint.textContent=item.locked?'ปลดล็อกอุปกรณ์ก่อน':control.locked()?'ออกจากการต่อสู้และหยุด AUTO ก่อน':'ไม่มีการ์ดที่ปลดล็อก'
      info.append(hint)
      const seen=new Set<CardId>()
      for(const card of bag.slots){
        if(item.locked || control.locked() || card.locked || !isCard(card.id) || seen.has(card.id))continue
        seen.add(card.id)
        hint.textContent='ใส่การ์ด · ช่อง '+(index+1)
        const b=document.createElement('button')
        b.textContent=cards[card.id].name+' · '+cardEffect(card.id)
        b.onclick=()=>insert(item,index,card)
        info.append(b)
      }
    }
    const level=control.progression.level
    for(const key of worn?[worn]:rule.slots){
      const old=s.equipped[key]
      const next=s.equipment(level,key,worn?null:item,control.locked())
      const row=document.createElement('section')
      const caption=document.createElement('small')
      caption.textContent=positions[key]+' · '+(old?itemName(old)+' · '+old.rarity+' · '+(old.grade??'Normal'):'ว่าง')
      if(!worn && old && options(old))caption.textContent+=' · '+options(old)
      const diff=document.createElement('div')
      const proposed={...s.equipped}
      if(worn)delete proposed[key]
      else proposed[key]=item
      diff.textContent=difference(s.stats,derive(s.attributes,control.progression.job,proposed,s.pets.bonus))
      const b=document.createElement('button')
      b.dataset.move=key
      b.textContent=worn?'ถอด':old?'สลับ · '+positions[key]:'สวม · '+positions[key]
      b.disabled=typeof next==='string'
      b.onclick=()=>{
        const result=s.equipment(control.progression.level,key,worn?null:item,control.locked(),true)
        if(typeof result==='string'){diff.textContent=rejection[result];return}
        place=key
        changed()
      }
      if(old?.rarity)caption.style.color=tiers[old.rarity][1]
      row.append(caption,diff)
      if(typeof next==='string')row.append(rejection[next])
      row.append(b)
      info.append(row)
    }
    detail.append(info)
  }
  function show(){
    detail.scrollTop=0
    const worn=control.session().equipped
    control.preview(canvas,worn)
    buttons.forEach((b,i)=>{
      const key=places[i]!,slot=worn[key]
      if(key==='necklace'){
        b.textContent=bag.hideAccessory?'แสดงเครื่องประดับ':'ซ่อนเครื่องประดับ'
        b.setAttribute('aria-pressed',String(bag.hideAccessory))
        return
      }
      b.setAttribute('aria-pressed',String(place===key))
      b.style.borderColor=slot?.rarity?tiers[slot.rarity][1]:''
      const icon=key==='wings' && slot && Object.hasOwn(accessoryIcons,slot.id) ? accessoryIcons[slot.id as keyof typeof accessoryIcons]:''
      b.innerHTML=`${icon}${positions[key]}<small>${slot?itemName(slot):'—'}</small>`
    })
    const item=worn[place]
    detail.textContent=positions[place]+' · ว่าง'
    if(item){
      detail.innerHTML=`<strong>${item.locked?'◆ ':''}${itemName(item)}</strong><small style="color:${tiers[item.rarity??'Common'][1]}">${item.rarity} · เกรด ${item.grade??'Normal'}</small>`
      inspect(item,place)
    }
  }
  return {root,show,inspect}
}
