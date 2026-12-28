import { tiers } from '../simulation/rarity.ts'
import { baseStats,gear,places,positions,rejection,type Position,type Loadout } from '../simulation/equipment.ts'
import { derive,type Derived } from '../simulation/status.ts'
import { items,type Slot } from '../simulation/items.ts'
import type { Session } from '../simulation/session.ts'
import type { Progression } from '../simulation/progression.ts'

export interface GearControls {
  session:()=>Session
  progression:Progression
  locked:()=>boolean
  preview:(canvas:HTMLCanvasElement,worn:Loadout)=>void
}
const label:Record<keyof Derived,string>={
  atk:'ATK',def:'DEF',maxHp:'MaxHP',maxSp:'MaxSP',crit:'CRIT',flee:'FLEE',
  matk:'MATK',hit:'HIT',aspd:'ASPD',mdef:'MDEF',regen:'SP regen',
}
export function itemName(item:Slot){
  return items[item.id].name+(gear[item.id]?.refine?' +'+(item.refinement??0):'')
}
export function options(item:Slot) {
  return Object.entries(item.affixes??{}).map(([key,value])=>
    key+' +'+value+(key==='ASPD'?'%':key==='CRIT'?' จุดเปอร์เซ็นต์':'')
  ).join(' · ')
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

export function equipmentHud(control:GearControls,detail:HTMLElement,changed:()=>void) {
  const root=document.querySelector<HTMLElement>('#worn')!
  const canvas=root.querySelector('canvas')!
  let place:Position='mainHand'
  const buttons=places.map((key,i)=>{
    const b=document.createElement('button')
    b.dataset.place=key
    b.style.gridArea=(i%5+1)+' / '+(i<5?1:3)
    b.onclick=()=>{place=key;show()}
    root.append(b)
    return b
  })
  function inspect(item:Slot,worn?:Position){
    const s=control.session(), rule=gear[item.id]!
    const info=document.createElement('div')
    const req=['Lv.'+rule.level,rule.classes?.map(c=>c[0]!.toUpperCase()+c.slice(1)).join(' / '),rule.weapon,
      rule.hands===1?'1H':rule.hands===2?'2H':'',...Object.entries(rule.requires??{}).map(([k,v])=>k+' '+v)]
    const effects=Object.entries({...baseStats(item),...rule.attributes}).map(([k,v])=>
      (label[k as keyof Derived]??k)+' +'+v)
    info.className='gear-info'
    info.innerHTML=`<small>${req.filter(Boolean).join(' · ')}</small><b>${effects.join(' · ')}</b>`
    const rolls=options(item)
    if(rolls){
      const line=document.createElement('small')
      line.textContent='ออปชัน · '+rolls
      info.append(line)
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
      diff.textContent=difference(s.stats,derive(s.attributes,control.progression.job,proposed))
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
    const worn=control.session().equipped
    control.preview(canvas,worn)
    buttons.forEach((b,i)=>{
      const key=places[i]!,slot=worn[key]
      b.setAttribute('aria-pressed',String(place===key))
      b.style.borderColor=slot?.rarity?tiers[slot.rarity][1]:''
      b.innerHTML=`${positions[key]}<small>${slot?itemName(slot):'—'}</small>`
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
