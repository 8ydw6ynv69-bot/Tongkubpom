import {capacity,warehouseCapacity,items,type Inventory,type InventorySave,type Slot} from '../simulation/items.ts'
import type {MapId} from '../simulation/maps.ts'
import {options} from './EquipmentHud.ts'

export const keeper={x:127,y:15}

export function warehouseHud(bag:Inventory,map:()=>MapId,save:(data:InventorySave,done:(ok:boolean)=>void)=>void){
  const panel=document.querySelector<HTMLDialogElement>('#warehouse')!
  const select=panel.querySelector('select')!
  const quantity=panel.querySelector('input')!
  const feedback=panel.querySelector('output')!
  const details=panel.querySelector('section')!
  const close=panel.querySelector('button')!
  const deposit=panel.querySelector<HTMLButtonElement>('#deposit')!
  const withdraw=panel.querySelector<HTMLButtonElement>('#withdraw')!
  const move=panel.querySelector<HTMLButtonElement>('#move')!
  let taking=false,busy=false,choices:readonly Slot[]=[]
  panel.onkeydown=e=>e.stopPropagation()
  panel.oncancel=e=>{if(busy)e.preventDefault()}
  close.onclick=()=>panel.close()
  deposit.onclick=()=>render(false)
  withdraw.onclick=()=>render(true)
  select.onchange=()=>{quantity.value='1';preview()}
  quantity.oninput=preview

  function preview(){
    const item=choices[select.selectedIndex]
    feedback.textContent=''
    quantity.max=String(item?.quantity??1)
    quantity.disabled=!item || item.quantity===1
    move.disabled=!item || !quantity.validity.valid || !Number.isSafeInteger(quantity.valueAsNumber)
    move.textContent=taking?'ถอนเข้ากระเป๋า':'ฝากเข้าคลัง'
    details.textContent=item?.instance?options(item)+' · Pity '+(item.pity??0):
      item?'':choices.length?'เลือกรายการ':taking?'คลังว่าง':'ไม่มีของในกระเป๋า'
  }

  function render(mode:boolean,index=0){
    taking=mode
    deposit.setAttribute('aria-pressed',String(!taking))
    withdraw.setAttribute('aria-pressed',String(taking))
    deposit.textContent='ฝาก · กระเป๋า '+bag.slots.length+'/'+capacity
    withdraw.textContent='ถอน · คลัง '+bag.warehouse.length+'/'+warehouseCapacity
    choices=taking?bag.warehouse:bag.slots
    select.replaceChildren(...choices.map((s,i)=>new Option(
      (i+1)+'. '+(s.locked?'🔒 ':'')+items[s.id].name+(s.instance?' +'+(s.refinement??0)+' · '+s.rarity+' · '+(s.grade??'Normal'):' ×'+s.quantity)
    )))
    select.hidden=!choices.length
    select.selectedIndex=index
    quantity.value='1'
    preview()
  }

  move.onclick=()=>{
    const item=choices[select.selectedIndex],count=quantity.valueAsNumber
    if(!item || busy || move.disabled)return
    const plan=bag.planTransfer(item,count,taking,map())
    if(typeof plan==='string'){
      feedback.textContent=plan==='full'?(taking?'กระเป๋าเต็ม':'คลังเต็ม'):'ตรวจสอบจำนวนและรายการอีกครั้ง'
      return
    }
    busy=true
    for(const control of [close,deposit,withdraw,select,quantity,move])control.disabled=true
    feedback.textContent='กำลังบันทึก…'
    save(plan.data,ok=>{
      busy=false
      for(const control of [close,deposit,withdraw,select])control.disabled=false
      const success=ok && plan.commit()
      render(taking,-1)
      feedback.textContent=success?(taking?'ถอน ':'ฝาก ')+items[item.id].name+' ×'+count+' สำเร็จ':'บันทึกไม่สำเร็จ'
    })
  }
  return ()=>{render(false);panel.showModal()}
}
