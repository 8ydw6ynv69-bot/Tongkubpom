import { items,type Inventory,type Slot } from '../simulation/items.ts'
import { stock,offer,type Product } from '../simulation/shop.ts'
import type { MapId } from '../simulation/maps.ts'
import { options } from './EquipmentHud.ts'

export const merchant={x:76,y:82}
const products=Object.keys(stock) as Product[]
const errors={
  invalid:'ตรวจสอบจำนวนและรายการอีกครั้ง',full:'กระเป๋าเต็ม',funds:'Gold ไม่พอ',
  overflow:'เก็บ Gold เพิ่มไม่ได้',confirm:'กรุณายืนยันการขาย',
}

export function shopHud(bag:Inventory,map:()=>MapId,save:()=>void){
  const panel=document.querySelector<HTMLDialogElement>('#shop')!
  const select=panel.querySelector('select')!
  const quantity=panel.querySelector('input')!
  const wallet=panel.querySelector('span')!
  const details=panel.querySelector('section')!
  const feedback=panel.querySelector('output')!
  const trade=panel.querySelector<HTMLButtonElement>('#trade')!
  const buy=panel.querySelector<HTMLButtonElement>('#buy')!
  const sell=panel.querySelector<HTMLButtonElement>('#sell')!
  let selling=false,choices:Slot[]=[]
  panel.onkeydown=e=>e.stopPropagation()
  panel.querySelector('button')!.onclick=()=>panel.close()
  buy.onclick=()=>render(false)
  sell.onclick=()=>render(true)
  select.onchange=()=>{quantity.value='1';preview()}
  quantity.oninput=preview

  function preview(){
    feedback.textContent=''
    const index=select.selectedIndex,item=choices[index],product=products[index]
    const count=quantity.valueAsNumber
    quantity.max=String(item?.quantity??Number.MAX_SAFE_INTEGER)
    quantity.disabled=index<0 || item?.quantity===1
    trade.disabled=index<0 || !quantity.validity.valid || !Number.isSafeInteger(count)
    const unit=item?offer(item).price:product?stock[product]:0
    details.textContent=index<0 && choices.length?'เลือกรายการ':index<0?'ไม่มีของที่ขายได้ · ถอดอุปกรณ์หรือปลดล็อกก่อน':
      'ชิ้นละ '+unit+' Gold '+(item?.instance?options(item):'')
    const total=count*unit
    if(!Number.isSafeInteger(total))trade.disabled=true
    trade.textContent=(selling?'ขาย':'ซื้อ')+(trade.disabled?'':' · '+total+' Gold')
  }

  function render(mode:boolean,index=0){
    selling=mode
    buy.setAttribute('aria-pressed',String(!selling))
    sell.setAttribute('aria-pressed',String(selling))
    wallet.textContent=bag.gold+' Gold'
    choices=selling?bag.slots.filter(s=>!s.locked && offer(s).price>0):[]
    select.replaceChildren(...(selling?choices.map((s,i)=>new Option(
      (i+1)+'. '+items[s.id].name+(s.instance?' +'+(s.refinement??0)+' · '+s.rarity+' · '+(s.grade??'Normal'):' ×'+s.quantity)
    )):products.map(id=>new Option(items[id].name+' · '+stock[id]+' Gold'))))
    select.hidden=!select.options.length
    select.selectedIndex=index
    quantity.value='1'
    preview()
  }

  trade.onclick=()=>{
    const index=select.selectedIndex,item=choices[index],product=products[index]
    const count=quantity.valueAsNumber
    if(trade.disabled || (selling?!item:!product))return
    const name=items[item?.id??product!].name
    let confirmed=false
    if(item && offer(item).confirm){
      confirmed=window.confirm('ยืนยันขาย '+name+' +'+(item.refinement??0)+' · '+item.rarity+' · '+(item.grade??'Normal')+
        ' ราคา '+offer(item).price+' Gold?')
      if(!confirmed)return
    }
    const result=item?bag.sell(item,count,map(),confirmed):bag.buy(product!,count,map())
    if(result!=='ok'){feedback.textContent=errors[result];return}
    save()
    // Keep purchases selected. Require a fresh selection before selling again.
    render(selling,selling?-1:index)
    feedback.textContent=(selling?'ขาย':'ซื้อ')+' '+name+' ×'+count+' สำเร็จ'
  }
  return ()=>{render(false);panel.showModal()}
}
