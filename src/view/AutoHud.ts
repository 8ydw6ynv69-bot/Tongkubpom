import {farmFields,supplyFields} from './FarmFields.ts'
import { items,type ItemId } from '../simulation/items.ts'
import { classPreset,copyConfig, reasons, defaults, type Config } from '../simulation/auto.ts'
import { monsters,type Species } from '../simulation/entities.ts'
import { prototypeSkills } from '../simulation/skills.ts'
import type { Combat } from '../simulation/combat.ts'

export function autoHud(current:()=>Combat|undefined, config:Config, save:()=>void) {
  const root=document.querySelector<HTMLElement>('#preferences')!
  const toggle=document.querySelector<HTMLButtonElement>('#auto')!
  const open=document.querySelector<HTMLButtonElement>('#configure')!
  const state=document.querySelector<HTMLElement>('#auto-state')!
  let refresh:()=>void
  function mount(){
    root.innerHTML=`
      <header><strong>ต่อสู้อัตโนมัติ</strong><button aria-label="ปิด">×</button></header>
      <nav aria-label="ตั้งค่า AUTO"></nav>
      <section data-tab="รายงาน"><div id="report"></div><h4>โปรไฟล์</h4>
        <form><input aria-label="ชื่อโปรไฟล์" placeholder="ชื่อโปรไฟล์" maxlength="32" required>
          <button>บันทึก</button></form><div id="profiles"></div>
      </section>
      <section data-tab="ต่อสู้">
        <label>โหมด <select id="strategy"><option value="basic">โจมตีปกติ</option><option value="smart">ใช้ทักษะ</option></select></label>
        <div id="limits"></div><h4>ใช้ HP ก่อน · ร่วมคูลดาวน์ 3 วิ.</h4><div id="recovery"></div>
      </section>
      <section data-tab="พื้นที่"><div id="path"></div><div id="points"></div>
        <h4>เลือกเป้าหมาย · งดมีผลก่อน · เลือกบอสเพื่อสู้</h4><div id="species"></div>
      </section>
      <section data-tab="ทักษะ">
        <button id="class-preset"></button><h4>ทักษะ · ใช้จากบนลงล่าง</h4>
        <label><input id="combo-first" type="checkbox">ให้คอมโบมาก่อน</label>
        <div id="order"></div><h4>กฎแทนคอมโบ · ใช้เฉพาะทักษะที่เปิด</h4><div id="conditions"></div>
      </section>
      <section data-tab="ของ"><div id="pickup-settings"></div><div id="filter"></div></section>
      <section data-tab="เมือง"><div id="supply"></div></section>`
    const tabs=Array.from(root.querySelectorAll<HTMLElement>('[data-tab]'))
    const nav=root.querySelector('nav')!
    for(const tab of tabs){
      const button=document.createElement('button')
      button.textContent=tab.dataset.tab!
      button.onclick=()=>{
        for(const page of tabs)page.hidden=page!==tab
        for(const b of nav.children)b.setAttribute('aria-pressed',String(b===button))
        root.scrollTop=0
      }
      nav.append(button)
    }
    nav.querySelector('button')!.click()
    const form=root.querySelector('form')!
    const input=form.querySelector('input')!
    const profiles=root.querySelector('#profiles')!
    function list(){
      profiles.replaceChildren()
      for(const entry of config.profiles??[]){
        const row=document.createElement('div')
        const load=document.createElement('button')
        load.textContent=entry.name
        load.onclick=()=>{
          Object.assign(config,copyConfig(entry.settings))
          changed()
          mount()
          root.querySelector<HTMLInputElement>('form input')!.value=entry.name
        }
        const remove=document.createElement('button')
        remove.textContent='ลบ'
        remove.onclick=()=>{
          config.profiles=config.profiles?.filter(p=>p!==entry)
          changed()
          list()
        }
        row.append(load,remove)
        profiles.append(row)
      }
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const name=input.value.trim()
      if(!name)return
      const saved=config.profiles??=[]
      const settings=copyConfig({...config,profiles:undefined})
      const existing=saved.find(p=>p.name===name)
      if(existing)existing.settings=settings
      else if(saved.length<12)saved.push({name,settings})
      else {input.setCustomValidity('สูงสุด 12 โปรไฟล์');input.reportValidity();return}
      input.value=''
      changed()
      list()
    }
    input.oninput=()=>input.setCustomValidity('')
    list()
    const report=root.querySelector<HTMLElement>('#report')!
    function changed() {
      current()?.auto.stop('off')
      save()
    }
    const mode=root.querySelector<HTMLSelectElement>('#strategy')!
    mode.value=config.mode
    mode.onchange=()=>{config.mode=mode.value==='smart'?'smart':'basic';changed()}
    supplyFields(root,config.supply,changed)
    const learned=()=>current()?.progression.job.active.filter(id=>current()!.progression.job.unlocked(id))??[]
    const renderRules=farmFields(root,config.farm,()=>current()?.player.position,changed,learned)
    const preset=root.querySelector<HTMLButtonElement>('#class-preset')!
    preset.onclick=()=>{
      const job=current()?.progression.job
      if(!job)return
      Object.assign(config,classPreset(job,config))
      changed()
      mount()
      root.querySelectorAll<HTMLButtonElement>('nav button')[3]!.click()
    }
    const combo=root.querySelector<HTMLInputElement>("#combo-first")!
    combo.checked=config.combo
    combo.onchange=()=>{config.combo=combo.checked;changed()}
    for(const [key,title,min,max] of [['radius','รัศมี (ม.)',5,50],['reserve','สำรอง SP (%)',0,100],['hp','หยุดเมื่อ HP ≤ (%)',0,100]] as const) {
      const label=document.createElement('label')
      label.innerHTML=`${title}<input type="range" min="${min}" max="${max}" value="${config[key]}"><b>${config[key]}</b>`
      const input=label.querySelector('input')!
      input.oninput=()=>{label.querySelector('b')!.textContent=input.value}
      input.onchange=()=>{config[key]=input.valueAsNumber;changed()}
      root.querySelector('#limits')!.append(label)
    }
    function option(parent:Element,name:string,checked:boolean,update:(value:boolean)=>void) {
      const label=document.createElement('label')
      const box=document.createElement('input')
      box.type='checkbox'
      box.checked=checked
      box.onchange=()=>{update(box.checked);changed()}
      label.append(box,name)
      parent.append(label)
    }
    option(root.querySelector('#pickup-settings')!,'เก็บของอัตโนมัติ · Auto Loot',config.loot,on=>config.loot=on)
    for(const type of Object.keys(monsters) as Species[])option(root.querySelector('#species')!,monsters[type].name,
      config.types.includes(type),on=>{
        if(on)config.types.push(type)
        else config.types=config.types.filter(t=>t!==type)
      })
    const order=root.querySelector('#order')!
    function renderOrder() {
      renderRules()
      const job=current()?.progression.job
      preset.textContent='ใช้ชุดทักษะ '+(job?.profile.name??'')+' · แทนที่กฎ'
      combo.parentElement!.hidden=!job?.combo
      order.replaceChildren()
      for(const id of new Set([...config.skills,...learned()])) {
        if(!current()?.progression.job.unlocked(id))continue
        const row=document.createElement('div')
        const name=prototypeSkills.get(id)!.name.th
        const index=config.skills.indexOf(id)
        option(row,name,index>=0,on=>{
          if(on)config.skills.push(id)
          else config.skills.splice(index,1)
          renderOrder()
        })
        if(index>0) {
          const up=document.createElement('button')
          up.textContent='↑'
          up.setAttribute('aria-label','เลื่อนขึ้น '+name)
          up.onclick=()=>{
            config.skills.splice(index,1)
            config.skills.splice(index-1,0,id)
            changed()
            renderOrder()
          }
          row.append(up)
        }
        order.append(row)
      }
    }
    renderOrder()
    let shownRanks=current()?.progression.job.ranks
    function panel(show:boolean) {
      if(show){shownRanks=current()?.progression.job.ranks;renderOrder()}
      root.hidden=!show
      open.setAttribute('aria-expanded',String(show))
    }
    open.onclick=()=>panel(root.hidden)
    root.querySelector<HTMLButtonElement>('header button')!.onclick=()=>panel(false)
    root.onkeydown=e=>{
      if(e.code==='Escape')panel(false)
      e.stopPropagation()
    }
    toggle.onclick=()=>{
      const fight=current()
      if(!fight || document.hidden)return
      if(fight.auto.running)fight.auto.stop('off')
      else fight.auto.start(config,fight.time)
      panel(false)
    }
    let last='', previousReport=''
    refresh=()=>{
      const fight=current()
      if(!fight){panel(false);return}
      const {auto}=fight
      const status=auto.running ? fight.execution?'ใช้ทักษะ':auto.state : reasons[auto.reason]
      if(last!==status){
        last=status
        state.textContent=status
        toggle.textContent=auto.running?'AUTO ON':'AUTO OFF'
        toggle.setAttribute('aria-pressed',String(auto.running))
      }
      if(root.hidden)return
      if(shownRanks!==fight.progression.job.ranks){shownRanks=fight.progression.job.ranks;renderOrder()}
      const {seconds,kills,exp,expPerHour,startLevel,level,levels}=auto.report
      const duration=Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
      const rate=seconds ? Math.round(3600*kills/seconds) : 0
      const {jobExp,jobLevels,jobPerHour,hpUsed,spUsed,deaths,spent}=auto.report
      const {gold,quantities,rare}=auto.report
      const list=Object.entries(quantities).map(([id,n])=>items[id as ItemId].name+' ×'+n).join(' · ')
      const history=rare.map(id=>items[id].name).join(', ')
      const summary=`${status} · ${duration} · กำจัด ${kills} · ≈ ${rate}/ชม.\nLv.${startLevel} → ${level} (+${levels}) · +${exp} EXP · ≈ ${expPerHour} EXP/ชม.\nJob EXP +${jobExp} · Job Lv. +${jobLevels} · ≈ ${jobPerHour} Job EXP/ชม.\nยา HP ×${hpUsed} · SP ×${spUsed} · พ่ายแพ้ ${deaths}\nGold สุทธิ ${gold} · ซื้อยา ${spent} · ${list || "ยังไม่มีของ"}\nให้อาหาร ×${auto.report.feeds} · ${Object.entries(auto.report.foodUsed).map(([id,n])=>items[id as ItemId].name+" ×"+n).join(", ")}\nRare · ${history || "—"}`
      if(summary!==previousReport)report.textContent=previousReport=summary
    }
  }
  mount()
  return ()=>refresh()
}
