import {audio} from "../audio/audio.ts"
import { tiers } from '../simulation/rarity.ts'
import { isCard } from '../simulation/cards.ts'
import { accessoryIcons,cardEffect,itemName,equipmentHud,type GearControls } from './EquipmentHud.ts'
import { capacity,items,type Inventory,type ItemId,type Slot } from '../simulation/items.ts'
import type { Actor } from '../simulation/entities.ts'
import type { Receipt } from '../simulation/loot.ts'

const icons:Record<ItemId,string>={
  ...accessoryIcons,
  bark_mail:'BM',quartz_mail:'QM',sun_mail:'SM',frost_mail:'FM',dragon_mail:'DM',
  slime_card:'SC',rabbit_card:'RC',wolf_card:'WC',
  grade_stone:'GS',protection_scroll:'PS',refinement_stone:'RS',small_hp:'HP',small_sp:'SP',slime_jelly:'SJ',wolf_fang:'WF',rabbit_horn:'RH',
  starter_dual_daggers:'TD',starter_dagger:'DD',starter_gun:'FM',
  starter_staff:'ST',starter_wand:'DW',starter_throwing:'TK',starter_cards:'TC',starter_hammer:'FH',starter_slingshot:'SS',starter_bow:'SB',starter_pan:'IP',
  iron_sword:'IS',wooden_sword:'WS',silver_ring:'SR',leather_armor:'LA',
}
const categories={all:'ทั้งหมด',card:'การ์ด',equipment:'อุปกรณ์',consumable:'ยา',material:'วัตถุดิบ'}

export function inventoryHud(bag:Inventory,hero:()=>Actor,save:()=>void,control:GearControls) {
  const panel=document.querySelector<HTMLDialogElement>('#bag')!
  const grid=panel.querySelector<HTMLElement>('#slots')!
  const detail=panel.querySelector<HTMLElement>('#detail')!
  const wallet=panel.querySelector<HTMLElement>('#wallet')!
  const note=document.querySelector<HTMLElement>('#pickup-note')!
  const filters=panel.querySelector('nav')!
  let filter='all',shown=-1,selected:Slot|undefined
  let timer:ReturnType<typeof setTimeout>|undefined
  let use:HTMLButtonElement|undefined
  let wasLocked=false
  const equipment=equipmentHud(control,detail,changed,insert,bag)
  panel.oncancel=e=>{if(panel.inert)e.preventDefault()}
  function insert(item:Slot,index:number,card:Slot){
    if(panel.inert || !window.confirm('ใส่ '+itemName(card)+' ใน '+itemName(item)+' ช่อง '+(index+1)+'? ถอดที่ Blacksmith ครั้งละ 5000 Gold'))return
    const plan=control.session().planInsertion(item,index,card,control.locked())
    if(!plan){render();return}
    panel.inert=true
    control.writeInventory(plan.data,ok=>{
      panel.inert=false
      const success=ok && plan.commit()
      if(success)audio.play('card')
      render()
      if(!success)detail.prepend('บันทึกไม่สำเร็จ · ไม่ได้ใส่การ์ด')
    })
  }
  function notify(message:string) {
    note.textContent=message
    note.hidden=false
    clearTimeout(timer)
    timer=setTimeout(()=>note.hidden=true,2400)
  }
  function received(result:Receipt){
    const names=result.items.map(id=>items[id].name)
    if(result.gold)names.unshift('+'+result.gold+' Gold')
    if(result.full)names.push('กระเป๋าเต็ม · ของที่เหลือยังอยู่บนพื้น')
    notify(names.join(' · '))
  }
  function updateUse(){
    if(!use || !selected)return
    const p=hero(), r=items[selected.id].recovery!
    const wait=bag.cooldown(Date.now())
    const max=r.resource==='hp'?p.stats.maxHp:p.stats.maxSp
    const full=p[r.resource]>=max
    use.disabled=selected.locked || wait>0 || full || !p.alive
    use.textContent=wait ? (Math.ceil(wait/100)/10).toFixed(1)+'s' : full?'เต็มแล้ว':'ใช้ยา'
  }
  function changed(){save();render()}
  function render(){
    shown=bag.revision
    wasLocked=control.locked()
    use=undefined
    wallet.textContent=bag.gold+' Gold · '+bag.slots.length+'/'+capacity+(bag.pending?' · รอคืน '+bag.pending:'')
    for(const b of filters.querySelectorAll('button'))b.setAttribute('aria-pressed',String(filter===b.value))
    grid.classList.toggle('gear-list',filter==='equipment')
    grid.hidden=filter==='worn'
    equipment.root.hidden=!grid.hidden
    if(grid.hidden){equipment.show();return}
    const slots=bag.slots.filter(s=>filter==='all'||items[s.id].category===filter)
    if(!selected || !slots.includes(selected))selected=slots[0]
    grid.replaceChildren()
    for(let i=0;i<(filter==='all'?capacity:slots.length);i++){
      const s=slots[i]
      if(!s){grid.append(document.createElement('i'));continue}
      const def=items[s.id]
      const button=document.createElement('button')
      const rarity=s.rarity??def.rarity
      button.title=itemName(s)+' · '+rarity
      if(s.rarity){
        button.style.borderColor=tiers[rarity][1]
        button.style.color=tiers[rarity][1]
      }
      button.setAttribute('aria-label',button.title+' × '+s.quantity)
      button.setAttribute('aria-pressed',String(s===selected))
      button.className=rarity+' '+s.id
      button.innerHTML=`${filter==='equipment'?itemName(s):icons[s.id]}<small style="color:inherit">${s.locked?'◆ ':''}${filter==='equipment'?rarity:s.quantity}</small>`
      button.onclick=()=>{selected=s;render()}
      grid.append(button)
    }
    use=undefined
    detail.scrollTop=0
    detail.textContent=filter==='all'?'กระเป๋าว่าง':'ไม่มีของในหมวดนี้'
    const slot=selected
    if(!slot)return
    const def=items[slot.id], r=def.recovery
    detail.innerHTML=`<strong>${itemName(slot)} × ${slot.quantity}</strong>
      <small style="color:${tiers[slot.rarity??def.rarity][1]}">${categories[def.category]} · ${slot.rarity??def.rarity}${slot.instance?' · เกรด '+(slot.grade??'Normal'):''}</small>
      <div>${r?'+'+r.amount+' '+r.resource.toUpperCase()+' · 3s':''}</div>
      <button id="item-lock">${slot.locked?'ปลดล็อก':'ล็อก'}</button>`
    detail.querySelector('button')!.onclick=()=>{bag.toggle(slot);changed()}
    if(isCard(slot.id))detail.querySelector('div')!.textContent=cardEffect(slot.id)+' · เลือกอุปกรณ์ที่มีช่องว่างเพื่อใส่การ์ด'
    if(def.category==='equipment'){
      const lock=detail.querySelector('button')!
      equipment.inspect(slot)
      detail.append(lock)
    }
    if(r){
      use=document.createElement('button')
      use.id='potion'
      use.onclick=()=>{if(bag.use(slot,hero(),Date.now()))changed()}
      detail.append(use)
      updateUse()
    }
  }
  for(const [id,name] of Object.entries({...categories,worn:"สวมอยู่"})){
    const b=document.createElement('button')
    b.value=id
    b.textContent=name
    b.onclick=()=>{filter=id;selected=undefined;render();grid.scrollTop=0}
    filters.append(b)
  }
  const close=()=>panel.close()
  panel.onkeydown=e=>e.stopPropagation()
  document.querySelector<HTMLButtonElement>('#bag-open')!.onclick=()=>{render();panel.showModal()}
  panel.querySelector<HTMLButtonElement>('#bag-close')!.onclick=close
  panel.querySelector<HTMLButtonElement>('#sort')!.onclick=()=>{bag.sort();changed()}
  return {close,received,notify,refresh(){
    if(!panel.open)return
    if(shown!==bag.revision || wasLocked!==control.locked())render()
    else updateUse()
  }}
}
