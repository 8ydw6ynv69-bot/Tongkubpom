import {audio} from "../audio/audio.ts"
import { quests,type QuestBook } from '../simulation/quests.ts'
import { maps,type MapId } from '../simulation/maps.ts'
import { monsters } from '../simulation/entities.ts'
import { items,type Inventory } from '../simulation/items.ts'
import type { Progression } from '../simulation/progression.ts'

export const guild={x:0,y:142}
type Plan=NonNullable<ReturnType<QuestBook['plan']>>
export function guildHud(book:QuestBook,p:Progression,bag:Inventory,map:()=>MapId,
  save:()=>void,write:(plan:Plan,done:(ok:boolean)=>void)=>void){
  const panel=document.querySelector<HTMLDialogElement>('#guild')!
  const select=panel.querySelector('select')!
  const detail=panel.querySelector('section')!
  const feedback=panel.querySelector('output')!
  const action=panel.querySelector<HTMLButtonElement>('#quest-action')!
  const close=panel.querySelector('button')!
  const tracker=document.querySelector<HTMLElement>('#objective')!
  let busy=false
  const objective=(q:typeof quests[number])=>{
    const count=book.status(q)
    return monsters[q.target].name+' '+(count==='claimed'?q.kills:count??0)+'/'+q.kills+
      (q.material?' · '+items[q.material].name+' '+book.collected(q,bag)+'/'+q.quantity:'')
  }
  function refresh(){
    const active=quests.find(q=>q.field===map()&&typeof book.status(q)==='number')
    const text=active?'◆ '+objective(active):''
    if(tracker.textContent!==text)tracker.textContent=text
  }
  function render(index:number,message=''){
    const q=quests[index]!,state=book.status(q)
    select.replaceChildren(...quests.map(t=>new Option(
      (book.status(t)==='claimed'?'✓ ':book.status(t)!==undefined?'◆ ':'')+
      'Lv.'+t.level+' · '+maps[t.field].title+' · '+monsters[t.target].name,t.id)))
    select.selectedIndex=index
    detail.textContent=maps[q.field].label+'\nกำจัด '+objective(q)+
      (q.material?'\nส่งของที่ไม่ได้ล็อกเมื่อรับรางวัล':'')+
      '\nรางวัล · '+q.exp+' EXP · '+q.gold+' Gold · '+items[q.item].name+' ×1'
    action.textContent=state==='claimed'?'รับแล้ว':p.level<q.level?'ต้องการ Lv.'+q.level:
      state===undefined?'รับภารกิจ':'รับรางวัล'
    action.disabled=p.level<q.level||state==='claimed'||(state!==undefined&&
      (state<q.kills||book.collected(q,bag)<q.quantity))
    feedback.textContent=message
  }
  panel.onkeydown=e=>e.stopPropagation()
  panel.oncancel=e=>{if(busy)e.preventDefault()}
  close.onclick=()=>panel.close()
  select.onchange=()=>render(select.selectedIndex)
  action.onclick=()=>{
    if(busy||action.disabled)return
    const index=select.selectedIndex,id=select.value
    if(book.accept(id,map(),p)){audio.play('accept');save();render(index,'รับภารกิจแล้ว');return}
    const plan=book.plan(id,map(),p,bag)
    if(!plan)return render(index,'ตรวจสอบพื้นที่กระเป๋าและ Gold')
    busy=select.disabled=action.disabled=close.disabled=true
    write(plan,ok=>{
      if(ok)audio.play('complete')
      busy=select.disabled=close.disabled=false
      render(index,ok?'รับรางวัลแล้ว':'บันทึกไม่สำเร็จ · ลองอีกครั้ง')
    })
  }
  return {refresh,open(){
    render(Math.max(0,quests.findIndex(q=>book.status(q)!=='claimed')))
    panel.showModal()
  }}
}
