import { bonuses } from '../simulation/equipment.ts'
import { derive, keys, remaining, type Attributes, type Derived } from '../simulation/status.ts'
import type { Progression } from '../simulation/progression.ts'
import type { Session } from '../simulation/session.ts'

const labels:Record<keyof Derived,string>={
  atk:'ATK',matk:'MATK*',aspd:'ASPD',hit:'HIT*',maxHp:'HP',def:'DEF',
  maxSp:'SP',mdef:'MDEF*',healing:'รักษา*',regen:'ฟื้น SP',crit:'CRIT',flee:'FLEE*',
}
function format(key:keyof Derived,value:number) {
  if(key==='crit')return Number((value*100).toFixed(1))+'%'
  return key==='regen' ? '×'+value : String(value)
}

export function statusHud(progression:Progression,current:()=>Session,locked:()=>boolean,save:()=>void) {
  const panel=document.querySelector<HTMLDialogElement>('#status')!
  const button=(id:string)=>document.querySelector<HTMLButtonElement>('#'+id)!
  const open=button('status-open'), apply=button('apply'), reset=button('reset')
  const budget=panel.querySelector<HTMLElement>('#budget')!
  const lock=panel.querySelector<HTMLElement>('#lock')!
  const stats=panel.querySelector<HTMLElement>('#derived')!
  let draft:Attributes={...current().attributes}
  let confirming=false, lastLevel=0, lastBusy=false, lastAvailable=-1

  const rows=keys.map(key=>{
    const row=document.createElement('div')
    row.innerHTML=`<b>${key}</b><button aria-label="ลด ${key}">−</button><output></output><button aria-label="เพิ่ม ${key}">+</button>`
    const minus=row.querySelector('button')!, plus=row.querySelectorAll('button')[1]!
    minus.onclick=()=>{if(draft[key]>current().attributes[key])draft[key]--; render()}
    plus.onclick=()=>{if(remaining(progression.level,draft)>0)draft[key]++; render()}
    panel.querySelector('#attributes')!.append(row)
    return {key,minus,plus,value:row.querySelector('output')!}
  })

  function render(confirm=false) {
    lastLevel=progression.level
    lastBusy=locked()
    confirming=confirm && !lastBusy
    const session=current()
    const left=remaining(lastLevel,draft)
    const available=remaining(lastLevel,session.attributes)
    budget.textContent='Lv.'+lastLevel+' · แต้มคงเหลือ '+left
    const bonus=bonuses(session.equipped).attributes
    for(const {key,minus,plus,value} of rows){
      const changed=draft[key]!==session.attributes[key]
      value.textContent=String(draft[key])+(bonus[key]?'+'+bonus[key]:'')
      value.classList.toggle('preview',changed)
      minus.disabled=!changed
      plus.disabled=left===0
    }
    const next=derive(draft,progression.job,session.equipped)
    stats.replaceChildren()
    for(const key of Object.keys(labels) as (keyof Derived)[]) {
      const row=document.createElement('div')
      const before=session.stats[key]
      const changed=before!==next[key]
      row.innerHTML=`<span>${labels[key]}</span><b>${format(key,before)}</b>`
      if(changed){
        row.lastElementChild!.className='preview'
        row.lastElementChild!.append(' → '+format(key,next[key]))
      }
      stats.append(row)
    }
    const note=document.createElement('small')
    note.textContent='* แสดงค่าเท่านั้น · พลังรักษาอิง INT ในอนาคต'
    stats.append(note)
    apply.disabled=lastBusy || left===available || confirming
    reset.disabled=lastBusy || !keys.some(k=>session.attributes[k]>1)
    reset.textContent=confirming?'ยืนยันรีเซ็ต':'รีเซ็ต'
    lock.textContent=lastBusy?'ติดการต่อสู้ / AUTO':confirming?'คืนแต้มทั้งหมด?':left<available?'ตัวอย่าง':''
  }

  function close(){panel.close()}
  function commit(values:Attributes|null) {
    if(!current().allocate(progression.level,values,locked()))return render()
    save()
    close()
    refresh()
  }
  function refresh(){
    const available=remaining(progression.level,current().attributes)
    if(available!==lastAvailable){
      lastAvailable=available
      open.textContent=available ? 'สถานะ +'+available : 'สถานะ'
    }
    if(panel.open && (lastLevel!==progression.level || lastBusy!==locked()))render()
  }
  open.onclick=()=>{
    draft={...current().attributes}
    render()
    panel.showModal()
    panel.scrollTop=0
  }
  panel.onkeydown=e=>e.stopPropagation()
  button('cancel').onclick=close
  reset.onclick=()=>confirming ? commit(null) : render(true)
  apply.onclick=()=>commit(draft)
  refresh()
  return {refresh,close}
}
