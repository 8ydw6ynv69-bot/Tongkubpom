import { maxSockets } from '../simulation/cards.ts'
import { gear,gradeBonus,isGrade,maxRefinement } from '../simulation/equipment.ts'
import { tiers,isRarity } from '../simulation/rarity.ts'
import type { Settings } from '../persistence.ts'
import type { Session } from '../simulation/session.ts'
import type { Combat } from '../simulation/combat.ts'
import { items,capacity,type Inventory,type ItemId } from '../simulation/items.ts'
import { monsters,type Species } from '../simulation/entities.ts'
import { isMap,maps,type MapId } from '../simulation/maps.ts'
import { levelCap } from '../simulation/progression.ts'
import { careers } from '../simulation/classes.ts'
import { advancedCurve } from '../simulation/curves.ts'
import { Job } from '../simulation/jobs.ts'
import { editSave,giveEquipment,spawnMonster,type Edit } from './tools.ts'
import './panel.css'

interface Game {
  ready():boolean
  pause():void
  session():Session
  fight():Combat|undefined
  bag:Inventory
  travel(to:MapId):void
  save():void
  snapshot():Settings['saved']
  write:Settings['write']
}

export function mount(game:Game) {
  const {bag}=game
  const launcher=document.createElement('button')
  launcher.id='gm-open'
  launcher.textContent='GM TEST'
  const panel=document.createElement('dialog')
  panel.id='gm'
  panel.setAttribute('aria-label','GM TEST')
  panel.innerHTML=`
    <header><b>GM TEST</b><span></span><button data-gm="close-gm">ปิด ×</button></header>
    <output aria-live="polite"></output>
    <section>
      <div>
        <strong>ตัวละคร · บันทึกแล้วโหลดใหม่</strong>
        <label>Base Lv.<input data-gm="base-lv" type="number" inputmode="numeric" min="1" max="${levelCap}"><button data-gm="base">ตั้งค่า</button></label>
        <label>อาชีพ<select data-gm="class">${careers.map(c=>`<option value="${c.id}">${c.name}</option>`).join('')}</select><button data-gm="apply-class">เปลี่ยนอาชีพ</button></label>
        <label>Job Lv.<input data-gm="job-lv" type="number" inputmode="numeric" min="1" max="${advancedCurve.length+1}"><button data-gm="job">ตั้งค่า</button></label>
        <small>GM เปลี่ยนอาชีพได้ทุกแผนที่ · อาชีพใหม่เริ่มที่ Job Lv.1</small>
        <label>EXP / Gold<input data-gm="amount" type="number" inputmode="numeric" value="100" min="1"></label>
        <div><button data-gm="baseExp">+ Base EXP</button><button data-gm="jobExp">+ Job EXP</button><button data-gm="gold">+ Gold</button></div>
        <div><button data-gm="heal">เต็ม HP / SP</button><button data-gm="god" aria-pressed="false">God Mode · OFF</button></div>
      </div>
      <div>
        <strong>กระเป๋าทดสอบ</strong>
        <label><select aria-label="Item ID" data-gm="item"></select><input aria-label="จำนวน" data-gm="qty" type="number" inputmode="numeric" min="1" value="1"><button data-gm="give">รับ</button></label>
        <label>Rarity<select data-gm="tier"><option value="">สุ่ม · Random</option></select></label>
        <label>Grade<select data-gm="grade"></select></label>
        <label>Sockets<select data-gm="sockets"></select></label>
        <label>Refinement<select data-gm="refinement"></select></label>
        <div><button data-gm="kit">อุปกรณ์ทุกชิ้น</button><button data-gm="fill">เติมเต็ม</button><button data-gm="clear">ล้างกระเป๋า</button></div>
        <strong>แผนที่และมอนสเตอร์</strong>
        <label><select aria-label="Map" data-gm="map"></select><button data-gm="warp">ย้ายแผนที่</button></label>
        <label><select aria-label="Monster" data-gm="mob"></select><button data-gm="spawn">เรียก</button></label>
        <button data-gm="reset">รีเซ็ตตัวละครทดสอบ</button>
      </div>
    </section>`
  document.body.append(launcher,panel)
  const get=(id:string)=>panel.querySelector<HTMLElement>('[data-gm="'+id+'"]')!
  const number=(id:string)=>(get(id) as HTMLInputElement).valueAsNumber
  function menu(id:string,registry:Record<string,unknown>){
    const select=get(id) as HTMLSelectElement
    for(const key of Object.keys(registry))select.add(new Option(key,key))
    return select
  }
  const item=menu('item',items),map=menu('map',maps),mob=menu('mob',monsters)
  const tier=menu('tier',tiers),grade=menu('grade',gradeBonus)
  const sockets=get('sockets') as HTMLSelectElement
  for(let i=0;i<=maxSockets;i++)sockets.add(new Option(String(i),String(i)))
  const refinement=get('refinement') as HTMLSelectElement
  for(let i=0;i<=maxRefinement;i++)refinement.add(new Option('+'+i,String(i)))
  function updateGrant(){
    const id=item.value as ItemId
    sockets.disabled=grade.disabled=tier.disabled=items[id].category!=='equipment'
    refinement.disabled=!gear[id]?.refine
  }
  item.onchange=updateGrant
  updateGrant()
  let god=false,busy=false
  function show(message:string){
    const save=game.snapshot()
    const p=save.progression!
    const j=Job.restore(p.level,save.job)
    panel.querySelector('span')!.textContent=`Lv.${p.level} · ${p.exp} EXP  /  Job ${j.level} · ${j.exp} EXP  /  ${bag.gold} G · ${bag.slots.length}/${capacity}`
    panel.querySelector('output')!.textContent=message
  }
  launcher.onclick=()=>{
    if(!game.ready())return
    game.pause()
    const save=game.snapshot()
    const level=save.progression!.level
    ;(get('base-lv') as HTMLInputElement).value=String(level)
    ;(get('job-lv') as HTMLInputElement).value=String(Job.restore(level,save.job).level || 1)
    ;(get('class') as HTMLSelectElement).value=Job.restore(level,save.job).profile.id
    map.value=maps[save.map!].portal.to
    ;(get('spawn') as HTMLButtonElement).disabled=!game.fight()
    show('หยุดเกมชั่วคราว · ใช้เซฟทดสอบแยกเท่านั้น')
    panel.showModal()
  }
  panel.onkeydown=e=>e.stopPropagation()
  panel.oncancel=e=>{if(busy)e.preventDefault()}
  function bind(id:string,run:()=>void){
    get(id).onclick=()=>{if(!busy)run()}
  }
  bind('close-gm',()=>panel.close())
  function edit(key:Edit,n=1,classId?:string){
    const next=editSave(game.snapshot(),key,n,classId)
    if(!next)return show(key==='class'?'เปลี่ยนอาชีพไม่สำเร็จ · ตรวจอาชีพที่เลือก':'ตรวจจำนวนและเลเวล · Beginner ยังไม่มี Job Lv.')
    busy=true
    game.write(next,ok=>{
      if(ok){
        if(classId)location.hash='gm-job='+classId
        return location.reload()
      }
      busy=false
      show('บันทึกไม่ได้ · ตรวจสิทธิ์พื้นที่เก็บข้อมูล')
    })
  }
  const pending=location.hash.match(/^#gm-job=([a-z_]+)$/)?.[1]
  if(pending){
    history.replaceState(null,'',location.pathname+location.search)
    const report=()=>{
      if(!game.ready())return requestAnimationFrame(report)
      launcher.click()
      const current=get('class') as HTMLSelectElement
      show(current.value===pending ? 'เปลี่ยนอาชีพสำเร็จ · '+current.selectedOptions[0]!.text : 'เปลี่ยนอาชีพไม่สำเร็จ · เซฟไม่ตรงกับอาชีพที่เลือก')
    }
    requestAnimationFrame(report)
  }
  bind('apply-class',()=>edit('class',1,(get('class') as HTMLSelectElement).value))
  bind('base',()=>edit('base',number('base-lv')))
  bind('job',()=>edit('job',number('job-lv')))
  bind('baseExp',()=>edit('baseExp',number('amount')))
  bind('jobExp',()=>edit('jobExp',number('amount')))
  bind('reset',()=>{if(confirm('ลบข้อมูลตัวละครทดสอบทั้งหมดและเริ่มใหม่?'))edit('reset')})
  bind('clear',()=>{if(confirm('ล้างกระเป๋าทดสอบรวมของล็อก? อุปกรณ์ที่สวมและ Gold จะยังอยู่'))edit('clear')})
  function changed(message:string){game.save();show(message)}
  bind('gold',()=>bag.deposit(number('amount')) ? changed('เพิ่ม Gold แล้ว') : show('จำนวนไม่ถูกต้อง'))
  bind('give',()=>{
    const n=bag.add(item.value as ItemId,number('qty'),isRarity(tier.value)?tier.value:undefined,
      refinement.disabled?0:Number(refinement.value),grade.disabled || !isGrade(grade.value)?undefined:grade.value,
      sockets.disabled?0:Number(sockets.value))
    if(n)changed(`รับ ${item.value} × ${n}`)
    else show('ตรวจจำนวนหรือพื้นที่ว่าง')
  })
  bind('kit',()=>giveEquipment(bag) ? changed('รับอุปกรณ์แล้ว') : show('พื้นที่ไม่พอ'))
  bind('fill',()=>{bag.add('wooden_sword',capacity);changed('กระเป๋าเต็ม')})
  bind('heal',()=>{game.session().restoreResources();show('HP / SP เต็ม')})
  bind('god',()=>{
    god=!god
    get('god').setAttribute('aria-pressed',String(god))
    get('god').textContent=god?'God Mode · ON':'God Mode · OFF'
    launcher.textContent=god?'GM · GOD':'GM TEST'
  })
  bind('warp',()=>{if(isMap(map.value)){panel.close();game.travel(map.value)}})
  bind('spawn',()=>show(spawnMonster(game.fight(),mob.value as Species)
    ? 'เรียก '+mob.value+' แล้ว' : 'พื้นที่ไม่พอหรือถึงขีดจำกัด'))
  return {get open(){return panel.open},get god(){return god}}
}
