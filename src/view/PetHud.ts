import {foods,required,rules,species,type Pets} from '../simulation/pets.ts'
import {items,type Inventory} from '../simulation/items.ts'

const bonuses=(form:typeof species.bud)=>Object.entries(form.bonus)
  .map(([k,n])=>k.toUpperCase()+' +'+n).join(' · ')

export function petHud(current:()=>Pets,bag:Inventory,blocked:()=>boolean,save:()=>void){
  const root=document.querySelector<HTMLDialogElement>('#pets')!
  root.innerHTML=`
    <header><strong>สัตว์เลี้ยง</strong><button aria-label="ปิด">×</button></header>
    <div class="pet-grid"><section><div id="companions"></div>
      <fieldset><legend>Auto Farm</legend>
        <label><input type="checkbox"> ให้อาหารอัตโนมัติ</label>
        <label>เมื่อความอิ่ม ≤ <input type="number" min="0" max="99" inputmode="numeric"> %</label>
        <label>เก็บไว้ <input type="number" min="0" max="999" inputmode="numeric"> ชิ้น</label>
        <label>อาหาร <select>${foods.map(id=>`<option value="${id}">${items[id].name}</option>`).join('')}</select></label>
      </fieldset></section>
      <section><div id="pet-card"></div><output role="status"></output></section></div>`
  const list=root.querySelector<HTMLElement>('#companions')!
  const card=root.querySelector<HTMLElement>('#pet-card')!
  const message=root.querySelector('output')!
  const enabled=root.querySelector('input')!
  const threshold=root.querySelectorAll('input')[1]!
  const reserve=root.querySelectorAll('input')[2]!
  const food=root.querySelector('select')!
  let seen=-1,stock=-1
  function settings(){
    const a=current().auto
    enabled.checked=a.enabled
    threshold.value=String(a.threshold)
    reserve.value=String(a.reserve)
    food.value=a.food
  }
  root.onkeydown=e=>e.stopPropagation()
  root.onchange=()=>{
    if(!blocked() && current().configure({enabled:enabled.checked,threshold:threshold.valueAsNumber,
      reserve:reserve.valueAsNumber,food:food.value as typeof foods[number]})){
      save()
      message.value='บันทึกการตั้งค่าแล้ว'
    }else{
      settings()
      message.value='ตรวจสอบความอิ่ม 0–99 และจำนวนสำรอง 0–999'
    }
  }
  function action(parent:HTMLElement,text:string,run:()=>boolean,disabled=false,confirmation?:string){
    const button=document.createElement('button')
    button.textContent=text
    button.disabled=disabled
    button.onclick=()=>{
      if(blocked())return
      if(confirmation&&!window.confirm(confirmation))return
      const success=run()
      if(success)save()
      message.value=success?'สำเร็จ · '+text:'ตรวจสอบเงื่อนไขและวัตถุดิบที่ไม่ล็อก'
      render()
    }
    parent.append(button)
  }
  function render(){
    const pets=current(),p=pets.active
    seen=pets.revision
    stock=bag.revision
    list.replaceChildren()
    for(const id of pets.eggs)action(list,'ฟักไข่หมอก '+id.slice(-1)+' และใช้งาน',()=>pets.hatch(id))
    for(const pet of pets.list){
      const active=pet===p
      action(list,`${active?'ถอด':'ใช้'} · ${pet.name} Lv.${pet.level} · ${species[pet.kind].title}`,()=>pets.equip(active?null:pet.id))
    }
    if(!p){
      card.textContent='ฟักไข่หรือเลือกสัตว์เลี้ยงเพื่อออกเดินทางด้วยกัน'
      return
    }
    const form=species[p.kind],max=p.level===rules.maxLevel
    card.innerHTML=`<strong></strong> · ${form.title} · ${form.rarity}<br>
      Lv.${p.level} · EXP ${max?'MAX':p.exp+' / '+required(p.level)}
      <progress value="${max?1:p.exp/required(p.level)}" max="1"></progress>
      ความอิ่ม ${p.hunger}% · ${p.hunger<=rules.hungry?'หิว · งดโบนัส':'งดโบนัสที่ ≤ '+rules.hungry+'%'}
      <progress value="${p.hunger}" max="100"></progress>
      ขั้น ${form.stage} · เติบโต ${p.growth} · ${bonuses(form)}
      <h4>ให้อาหาร · ใช้ 1 ชิ้นที่ไม่ล็อก</h4>`
    card.querySelector('strong')!.textContent='กำลังใช้ · '+p.name
    for(const id of foods){
      const count=bag.available(id)
      action(card,`${items[id].name} ×${count} · ${form.favorite===id?'♥ +40':'+25'}`,
        ()=>pets.feed(bag,id),!count||p.hunger===100)
    }
    card.insertAdjacentHTML('beforeend',`<h4>วิวัฒนาการ${form.paths.length?'':' · ขั้นสุดท้าย'}</h4>`)
    for(const path of form.paths){
      const next=species[path.to],count=bag.available(path.item)
      const preview=`${next.title} · ${next.rarity} · ${bonuses(next)}\nLv.${path.level} · เติบโต ${path.growth} · ${items[path.item].name} ${count}/${path.count}`
      action(card,preview,()=>pets.evolve(bag,p.id,path.to),
        p.level<path.level||p.growth<path.growth||count<path.count,
        preview+'\nยืนยันใช้วัตถุดิบ '+path.count+' ชิ้น?')
    }
  }
  root.querySelector('button')!.onclick=()=>root.close()
  document.querySelector<HTMLButtonElement>('#pets-open')!.onclick=()=>{
    if(blocked())return
    settings()
    render()
    message.value=''
    root.showModal()
  }
  return {close:()=>root.close(),refresh(){
    if(root.open&&(seen!==current().revision||stock!==bag.revision))render()
  }}
}
