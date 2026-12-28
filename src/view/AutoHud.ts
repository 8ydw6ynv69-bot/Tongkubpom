import {farmFields,supplyFields} from './FarmFields.ts'
import { items,type ItemId } from '../simulation/items.ts'
import { reasons, defaults, type Config } from '../simulation/auto.ts'
import { monsters } from '../simulation/entities.ts'
import { prototypeSkills } from '../simulation/skills.ts'
import type { Combat } from '../simulation/combat.ts'

export function autoHud(current:()=>Combat|undefined, config:Config, save:()=>void) {
  const root=document.querySelector<HTMLElement>('#preferences')!
  const toggle=document.querySelector<HTMLButtonElement>('#auto')!
  const open=document.querySelector<HTMLButtonElement>('#configure')!
  const state=document.querySelector<HTMLElement>('#auto-state')!
  root.innerHTML=`
    <header><strong>ต่อสู้อัตโนมัติ</strong><button aria-label="ปิด">×</button></header>
    <div id="report"></div>
    <label>โหมด <select><option value="basic">โจมตีปกติ</option><option value="smart">ใช้ทักษะ</option></select></label>
    <div id="pickup-settings"></div><div id="filter"></div><h4>กลับเมือง</h4><div id="supply"></div>
    <div id="limits"></div><div id="recovery"></div><div id="path"></div><div id="points"></div>
    <h4>มอนสเตอร์เป้าหมาย</h4><div id="species"></div>
    <h4>ทักษะ · ใช้จากบนลงล่าง</h4>
    <label><input type="checkbox">ให้คอมโบมาก่อน</label>
    <div id="order"></div><h4>กฎแทนคอมโบ · ใช้เฉพาะทักษะที่เปิด</h4><div id="conditions"></div>`
  const report=root.querySelector<HTMLElement>('#report')!
  function changed() {
    current()?.auto.stop('off')
    save()
  }
  const mode=root.querySelector('select')!
  mode.value=config.mode
  mode.onchange=()=>{config.mode=mode.value==='smart'?'smart':'basic';changed()}
  supplyFields(root,config.supply,changed)
  farmFields(root,config.farm,()=>current()?.player.position,changed)
  const combo=root.querySelector<HTMLInputElement>(":scope > label input")!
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
  for(const type of defaults.types)option(root.querySelector('#species')!,monsters[type].name,
    config.types.includes(type),on=>{
      if(on)config.types.push(type)
      else config.types=config.types.filter(t=>t!==type)
    })
  const order=root.querySelector('#order')!
  function renderOrder() {
    order.replaceChildren()
    for(const id of new Set([...config.skills,...defaults.skills])) {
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
  let shownRanks=current()?.progression.job.ranks
  function panel(show:boolean) {
    if(show){shownRanks=current()?.progression.job.ranks;renderOrder()}
    root.hidden=!show
    open.setAttribute('aria-expanded',String(show))
  }
  open.onclick=()=>panel(root.hidden)
  root.querySelector('button')!.onclick=()=>panel(false)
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
  return function refresh() {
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
    const {jobExp,jobLevels}=auto.report
    const {gold,quantities,rare}=auto.report
    const list=Object.entries(quantities).map(([id,n])=>items[id as ItemId].name+' ×'+n).join(' · ')
    const history=rare.map(id=>items[id].name).join(', ')
    const summary=`${status} · ${duration} · กำจัด ${kills} · ≈ ${rate}/ชม.\nLv.${startLevel} → ${level} (+${levels}) · +${exp} EXP · ≈ ${expPerHour} EXP/ชม.\nJob EXP +${jobExp} · Job Lv. +${jobLevels}\nGold +${gold} · ${list || "ยังไม่มีของ"}\nRare · ${history || "—"}`
    if(summary!==previousReport)report.textContent=previousReport=summary
  }
}
