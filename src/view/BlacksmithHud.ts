import { options as optionText } from './EquipmentHud.ts'
import { baseStats,gear,refinementPlan } from '../simulation/equipment.ts'
import { items,type Inventory,type Slot } from '../simulation/items.ts'
import type { Session } from '../simulation/session.ts'
import type { MapId } from '../simulation/maps.ts'

export const blacksmith={x:-72,y:82}

export function blacksmithHud(bag:Inventory,session:()=>Session,map:()=>MapId,save:()=>void){
  const panel=document.querySelector<HTMLDialogElement>('#smith')!
  const select=panel.querySelector('select')!
  const preview=panel.querySelector('section')!
  const feedback=panel.querySelector('output')!
  const attempt=panel.querySelector<HTMLButtonElement>('#refine')!
  const protection=panel.querySelector('label')!
  const toggle=protection.querySelector('input')!
  toggle.onchange=()=>render(select.selectedIndex,'',toggle.checked)
  let choices:Slot[]=[]
  panel.onkeydown=e=>e.stopPropagation()
  panel.querySelector('button')!.onclick=()=>panel.close()
  select.onchange=()=>render(select.selectedIndex)

  function render(index:number,message='',protect=false){
    protection.hidden=true
    toggle.checked=false
    const worn=Object.values(bag.equipped)
    choices=[...worn,...bag.slots].filter(s=>gear[s.id]?.refine)
    select.replaceChildren(...choices.map((s,i)=>new Option(
      `${i+1}. ${worn.includes(s)?'สวมอยู่ · ':''}${s.locked?'◆ ':''}${items[s.id].name} +${s.refinement??0} · ${s.rarity} · ${s.grade??'Normal'}`,s.instance)))
    select.selectedIndex=index
    const item=choices[index]
    select.hidden=!item
    attempt.disabled=true
    attempt.textContent='ตีบวก'
    feedback.textContent=message
    if(!item){
      preview.textContent='หาอาวุธหรือชุดเกราะและ Refinement Stone จากมอนสเตอร์ใน Greenleaf Meadow'
      return
    }
    const plan=refinementPlan(item)
    const options=optionText(item)
    if(!plan){
      const key=gear[item.id]!.refine!
      preview.textContent=`ระดับสูงสุด · ${key.toUpperCase()} ${baseStats(item)[key]} · ${options}`
      return
    }
    protection.hidden=false
    toggle.disabled=!bag.scrolls
    toggle.checked=protect && !toggle.disabled
    protection.querySelector('span')!.textContent=String(bag.scrolls)
    const risk=toggle.checked || plan.failure===plan.level?'คงระดับ':'ลดเหลือ +'+plan.failure
    preview.innerHTML=`<b>+${plan.level} → +${plan.target} · ${plan.key.toUpperCase()} ${plan.before} → ${plan.after}</b>
      <small>${options}</small>
      <div>พื้นฐาน ${plan.base}% · พิตี +${plan.pity}% · สำเร็จ ${plan.chance}% ${plan.chance<100?' · หากพลาด'+risk:''}</div>
      <div>Gold ${plan.gold} / มี ${bag.gold} · Refinement Stone ${plan.stones} / ใช้ได้ ${bag.stones}</div>`
    attempt.disabled=bag.gold<plan.gold || bag.stones<plan.stones
    attempt.textContent=attempt.disabled?'Gold หรือหินไม่พอ':'ตีบวก +'+plan.target
  }

  attempt.onclick=()=>{
    const index=select.selectedIndex,item=choices[index]
    if(!item)return
    const old=item.refinement??0
    const result=session().refine(item,map(),false,undefined,toggle.checked)
    if(!result){feedback.textContent='ยังตีบวกไม่ได้ กรุณาลองใหม่';return}
    save()
    render(index,(result.success?'สำเร็จ':result.level===old?'พลาด · คงระดับ':'พลาด · ลดระดับ')+
      ' +'+old+' → +'+result.level)
  }
  return ()=>{render(0);panel.showModal()}
}
