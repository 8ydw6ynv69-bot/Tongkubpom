import {audio} from "../audio/audio.ts"
import { recipes,craftCost,type RecipeId } from '../simulation/crafting.ts'
import { options as optionText,type GearControls } from './EquipmentHud.ts'
import { baseStats,gear,gradePlan,refinementPlan } from '../simulation/equipment.ts'
import { items,removalCost,type Inventory,type Slot } from '../simulation/items.ts'
import type { Session } from '../simulation/session.ts'
import type { MapId } from '../simulation/maps.ts'

export const blacksmith={x:-72,y:82}

export function blacksmithHud(bag:Inventory,session:()=>Session,map:()=>MapId,save:()=>void,control:Pick<GearControls,'locked'|'writeInventory'|'progression'>){
  const panel=document.querySelector<HTMLDialogElement>('#smith')!
  const select=panel.querySelector('select')!
  const preview=panel.querySelector('section')!
  const feedback=panel.querySelector('output')!
  const attempt=panel.querySelector<HTMLButtonElement>('#refine')!
  const upgrade=panel.querySelector<HTMLButtonElement>('#upgrade-grade')!
  const protection=panel.querySelector('label')!
  const toggle=protection.querySelector('input')!
  toggle.onchange=()=>render(select.selectedIndex,'',toggle.checked)
  let choices:Slot[]=[]
  panel.oncancel=e=>{if(panel.inert)e.preventDefault()}
  panel.onkeydown=e=>e.stopPropagation()
  panel.querySelector('button')!.onclick=()=>panel.close()
  select.onchange=()=>render(select.selectedIndex)

  const crafting=panel.querySelector<HTMLElement>('#crafting')!
  function showRecipe(id:RecipeId){
    const {level,job}=control.progression
    const recipe=recipes[id]
    const cost=craftCost(id,job.profile.id)
    const label='คราฟ '+items[id].name+' ×1 · Lv.'+recipe.level+' · '+cost+' Gold'+
      (cost<recipe.gold?' (สาย Craftsman −10%)':'')
    const materials=recipe.materials.map(([key,n])=>items[key].name+' '+bag.available(key)+'/'+n).join(' · ')
    const plan=()=>bag.planCraft(id,control.progression.level,control.progression.job.profile.id,
      map(),control.locked() || session().inCombat)
    const check=plan()
    const reasons={invalid:'ยังคราฟไม่ได้',level:'เลเวลไม่ถึง',gold:'Gold ไม่พอ',materials:'วัตถุดิบไม่พอ',full:'กระเป๋าเต็ม'}
    const button=document.createElement('button')
    button.disabled=typeof check==='string'
    button.textContent=label
    const info=document.createElement('small')
    info.textContent='Lv.'+level+' · มี '+bag.gold+' Gold · ใช้ได้/ต้องใช้ · '+materials+
      (typeof check==='string'?' · '+reasons[check]:'')
    button.onclick=()=>{
      if(panel.inert || !window.confirm(label+'?\nใช้ได้/ต้องใช้ · '+materials))return
      const transaction=plan()
      const index=Math.max(0,select.selectedIndex)
      if(typeof transaction==='string'){render(index,reasons[transaction]);return}
      panel.inert=true
      control.writeInventory(transaction.data,ok=>{
        panel.inert=false
        const made=ok && transaction.commit()
        if(made)audio.play('craft')
        render(index,made?'คราฟสำเร็จ · '+items[id].name+' ×1':'บันทึกไม่สำเร็จ · ไม่ได้คราฟ')
      })
    }
    crafting.append(button,info)
  }

  function render(index:number,message='',protect=false){
    panel.querySelectorAll('[data-remove]').forEach(button=>button.remove())
    crafting.replaceChildren()
    for(const id of Object.keys(recipes) as RecipeId[])showRecipe(id)
    upgrade.hidden=true
    attempt.hidden=false
    protection.hidden=true
    toggle.checked=false
    const worn=Object.values(bag.equipped)
    choices=[...worn,...bag.slots].filter(s=>gear[s.id]?.refine || s.sockets?.some(Boolean))
    select.replaceChildren(...choices.map((s,i)=>new Option(
      `${i+1}. ${worn.includes(s)?'สวมอยู่ · ':''}${s.locked?'◆ ':''}${items[s.id].name} +${s.refinement??0} · ${s.rarity} · ${s.grade??'Normal'}`,s.instance)))
    index=Math.min(index,Math.max(0,choices.length-1))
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
    item.sockets?.forEach((card,i)=>{
      if(!card)return
      const button=document.createElement('button')
      button.dataset.remove=String(i)
      const reason=item.locked?'ล็อกอยู่':bag.gold<removalCost?'Gold ไม่พอ':!bag.fits(card)?'กระเป๋าเต็ม':''
      button.disabled=!!reason
      const label='ถอด '+items[card].name+' ช่อง '+(i+1)+' · '+removalCost+' Gold'
      button.textContent=label+(reason?' · '+reason:'')
      button.onclick=()=>{
        if(panel.inert || !window.confirm(label+' คืนเข้ากระเป๋า?'))return
        const removal=session().planRemoval(item,i,map(),control.locked())
        if(!removal){render(index,'ยังถอดไม่ได้');return}
        panel.inert=true
        control.writeInventory(removal.data,ok=>{
          panel.inert=false
          const success=ok && removal.commit()
          render(index,
            success?items[card].name+' คืนเข้ากระเป๋าแล้ว':'บันทึกไม่สำเร็จ · ไม่ได้ถอดการ์ด')
        })
      }
      feedback.before(button)
    })
    if(!gear[item.id]?.refine){
      attempt.hidden=true
      preview.textContent=optionText(item)+' · Gold '+bag.gold
      return
    }
    const step=gradePlan(item)
    upgrade.hidden=false
    upgrade.disabled=true
    upgrade.textContent='เกรดสูงสุด · XG'
    if(step){
      const reason=item.locked?'ล็อกอยู่':bag.gold<step.gold || bag.gradeStones<step.stones?'Gold หรือหินไม่พอ':''
      const label=`อัปเกรด ${step.grade} → ${step.target} · สำเร็จ 100% · ${step.key.toUpperCase()} ${step.before} → ${step.after}`
      const cost=`${step.gold} Gold · ${step.stones} Grade Stone`
      upgrade.textContent=`${label} · ${cost} (มี ${bag.gold} / ${bag.gradeStones}) ${reason}`
      upgrade.disabled=!!reason
      upgrade.onclick=()=>{
        if(panel.inert || !window.confirm(items[item.id].name+' · '+label+' · '+cost+'?'))return
        const transaction=session().planGrade(item,map(),control.locked())
        if(!transaction){render(index,'ยังอัปเกรดไม่ได้');return}
        panel.inert=true
        control.writeInventory(transaction.data,ok=>{
          panel.inert=false
          render(index,ok && transaction.commit()?'อัปเกรดสำเร็จ · '+step.target:'บันทึกไม่สำเร็จ · ไม่ได้อัปเกรด')
        })
      }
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
    audio.play(result.success?'refine':'fail')
    render(index,(result.success?'สำเร็จ':result.level===old?'พลาด · คงระดับ':'พลาด · ลดระดับ')+
      ' +'+old+' → +'+result.level)
  }
  // The canvas pointerup can generate a touch click over the newly opened dialog.
  let pressedInside=false
  panel.onpointerdown=()=>{pressedInside=true}
  panel.addEventListener('click',event=>{
    if(!pressedInside && event.detail>0){
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  },true)
  return ()=>{
    pressedInside=false
    render(0)
    panel.showModal()
  }
}
