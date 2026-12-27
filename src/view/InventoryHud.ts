import { capacity,items,type Inventory,type ItemId,type Slot } from '../simulation/items.ts'
import type { Actor } from '../simulation/entities.ts'
import type { Receipt } from '../simulation/loot.ts'

const icons:Record<ItemId,string>={
  small_hp:'HP',small_sp:'SP',slime_jelly:'SJ',wolf_fang:'WF',rabbit_horn:'RH',
  iron_sword:'IS',wooden_sword:'WS',silver_ring:'SR',leather_armor:'LA',
}
const categories={all:'ทั้งหมด',equipment:'อุปกรณ์',consumable:'ยา',material:'วัตถุดิบ'}

export function inventoryHud(bag:Inventory,hero:()=>Actor,save:()=>void) {
  const panel=document.querySelector<HTMLDialogElement>('#bag')!
  const grid=panel.querySelector<HTMLElement>('#slots')!
  const detail=panel.querySelector<HTMLElement>('#detail')!
  const wallet=panel.querySelector<HTMLElement>('#wallet')!
  const note=document.querySelector<HTMLElement>('#pickup-note')!
  const filters=panel.querySelector('nav')!
  let filter='all',shown=-1,selected:Slot|undefined
  let timer:ReturnType<typeof setTimeout>|undefined
  let use:HTMLButtonElement|undefined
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
    wallet.textContent=bag.gold+' Gold · '+bag.slots.length+'/'+capacity
    for(const b of filters.querySelectorAll('button'))b.setAttribute('aria-pressed',String(filter===b.value))
    const slots=bag.slots.filter(s=>filter==='all'||items[s.id].category===filter)
    if(!selected || !slots.includes(selected))selected=slots[0]
    grid.replaceChildren()
    for(let i=0;i<(filter==='all'?capacity:slots.length);i++){
      const s=slots[i]
      if(!s){grid.append(document.createElement('i'));continue}
      const def=items[s.id]
      const button=document.createElement('button')
      button.title=def.name
      button.setAttribute('aria-label',def.name+' × '+s.quantity)
      button.setAttribute('aria-pressed',String(s===selected))
      button.className=def.rarity+' '+s.id
      button.innerHTML=`${icons[s.id]}<small>${s.locked?'◆ ':''}${s.quantity}</small>`
      button.onclick=()=>{selected=s;render()}
      grid.append(button)
    }
    use=undefined
    detail.textContent=filter==='all'?'กระเป๋าว่าง':'ไม่มีของในหมวดนี้'
    const slot=selected
    if(!slot)return
    const def=items[slot.id], r=def.recovery
    detail.innerHTML=`<strong>${def.name} × ${slot.quantity}</strong>
      <small>${categories[def.category]} · ${def.rarity}</small>
      <div>${r?'+'+r.amount+' '+r.resource.toUpperCase()+' · 3s':def.slot??''}</div>
      <button id="item-lock">${slot.locked?'ปลดล็อก':'ล็อก'}</button>`
    detail.querySelector('button')!.onclick=()=>{bag.toggle(slot);changed()}
    if(r){
      use=document.createElement('button')
      use.id='potion'
      use.onclick=()=>{if(bag.use(slot,hero(),Date.now()))changed()}
      detail.append(use)
      updateUse()
    }
  }
  for(const [id,name] of Object.entries(categories)){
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
    if(shown!==bag.revision)render()
    else updateUse()
  }}
}
