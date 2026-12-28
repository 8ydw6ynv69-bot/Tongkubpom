import type Phaser from 'phaser'
import type {Facing} from '../simulation/facing.ts'
import type {Point} from '../simulation/movement.ts'
import {items,type Inventory} from '../simulation/items.ts'
import {mounts} from '../simulation/mounts.ts'
import type {Session} from '../simulation/session.ts'

export function mountHud(current:()=>Session,bag:Inventory,level:()=>number,blocked:()=>boolean,save:()=>void){
  const root=document.querySelector<HTMLDialogElement>('#mounts')!
  root.innerHTML='<header><strong>พาหนะ</strong><button aria-label="ปิด">×</button></header><div></div><label><input type="checkbox"> Auto Farm · ขี่เมื่อเดินทางไกล</label><output></output>'
  const list=root.querySelector('div')!
  const auto=root.querySelector('input')!
  const message=root.querySelector('output')!
  let last=''
  function refresh(){
    if(!root.open)return
    const {mounts:stable,inCombat}=current()
    const state=stable.snapshot()
    const key=JSON.stringify([state,stable.active,bag.revision,level(),inCombat])
    if(key===last)return
    last=key
    auto.checked=stable.auto
    list.replaceChildren()
    for(const id of Object.keys(mounts) as (keyof typeof mounts)[]){
      const m=mounts[id]
      const card=document.createElement('section')
      card.innerHTML=`<strong>${m.name}</strong> · Lv.${m.level} · ความเร็ว +${m.bonus}%`
      list.append(card)
      function action(label:string,run:()=>unknown,disabled=false){
        const button=document.createElement('button')
        button.textContent=label
        button.disabled=disabled
        button.onclick=()=>{
          if(blocked())return
          run()
          save()
          refresh()
        }
        card.append(button)
      }
      if(!state.owned.includes(id)){
        const n=bag.available(m.item)
        action(`แลกด้วย ${items[m.item].name} (${n}/${m.count})`,()=>stable.exchange(id,bag),n<m.count)
        if(import.meta.env.GM_TEST)action('GM · รับพาหนะ',()=>stable.grant(id))
      }else if(state.selected!==id)action('เลือก',()=>stable.select(id))
      else if(stable.active)action('ลงจากพาหนะ',()=>stable.dismiss())
      else action('เรียกพาหนะ',()=>stable.summon(level(),current().inCombat),inCombat||level()<m.level)
    }
    message.value=inCombat?'รอจนพ้นการต่อสู้':stable.active?'กำลังขี่ · ลงอัตโนมัติเมื่อสู้':''
  }
  auto.onchange=()=>{
    if(!blocked()){current().mounts.auto=auto.checked;save()}
    last=''
    refresh()
  }
  root.onkeydown=e=>e.stopPropagation()
  root.querySelector('button')!.onclick=()=>root.close()
  document.querySelector<HTMLButtonElement>('#mounts-open')!.onclick=()=>{
    if(!blocked()){root.showModal();refresh()}
  }
  return {refresh,close:()=>root.close()}
}

export function mountView(scene:Phaser.Scene){
  const hare=scene.add.graphics().setVisible(false)
  const ink=0x492638, coat=0xe77b40, cream=0xffdf99
  for(const x of [-13,12])hare.fillStyle(ink).fillEllipse(x,-3,13,8)
  hare.fillStyle(ink).fillEllipse(0,-11,43,24)
  hare.fillStyle(coat).fillEllipse(0,-11,40,21)
  hare.fillStyle(cream).fillCircle(-20,-13,6)
  for(const x of [12,19]){
    hare.fillStyle(ink).fillEllipse(x,-30,8,20)
    hare.fillStyle(cream).fillEllipse(x,-30,5,16)
  }
  hare.fillStyle(ink).fillCircle(18,-17,12)
  hare.fillStyle(coat).fillCircle(18,-17,10.5)
  hare.fillStyle(cream).fillEllipse(23,-13,12,8)
  hare.fillStyle(ink).fillCircle(21,-19,2).fillCircle(28,-15,1.5)
  const hide=()=>hare.setVisible(false)
  return {hide,update(active:boolean,p:Point,facing:Facing,walking:number){
    if(!active){hide();return 0}
    const hop=2*Math.abs(Math.sin(walking/95))
    hare.setVisible(true).setPosition(p.x,p.y-hop).setDepth(p.y-.1).setScale(facing.includes('W')?-1:1,1)
    return 16+hop
  }}
}
