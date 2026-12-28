import {paths,careers} from '../simulation/classes.ts'
import { classes, effect, maxRank, points, tree, validRanks, type Ranks } from '../simulation/jobs.ts'
import {prototypeSkills} from '../simulation/skills.ts'
import type { Progression } from '../simulation/progression.ts'

export function jobHud(base:Progression,locked:()=>boolean,advance:(id:string)=>boolean,train:(draft:Ranks|null)=>boolean) {
  const root=document.querySelector<HTMLDialogElement>('#career')!
  const open=document.querySelector<HTMLButtonElement>('#job-open')!
  const job=base.job
  let draft:Ranks={...job.ranks}
  let choosing=false
  let lastTotal=-1, lastPoints=-1, busy=false
  const close=()=>root.close()
  function action(id:string,fn:()=>void) {
    root.querySelector<HTMLButtonElement>('#'+id)!.onclick=fn
  }
  function hall(choice?:typeof careers[number]) {
    choosing=true
    const choices=job.advanced?paths.filter(p=>p.parent===job.profile.id):classes.slice(1)
    const gate=job.advanced?50:10
    root.innerHTML=`<header><strong>Job Hall · ${job.profile.name}</strong>Base Lv.${base.level}</header>
      <p>เลือกอาชีพเมื่อ Base Lv.${gate}</p>
      <section id="classes">${choices.map(c=>`<button id="class-${c.id}" aria-pressed="${choice===c}" ${base.level>=gate?'':'disabled'}>${c.name}</button>`).join('')}</section>
      <p>${choice?choice.name+' · '+choice.weapons.join('/')+' · '+(choice.id==='clown'?'ATK/MATK':choice.power.toUpperCase())+' · '+choice.range+' px':''} เปลี่ยนอาชีพถาวร เริ่ม Job Lv.1 พร้อมทักษะแรกขั้น 1 ฟรี
      ${job.advanced?'เก็บระดับและทักษะเดิม แยกแต้มอาชีพใหม่':'การใช้ทักษะชั่วคราวของ Beginner จะสิ้นสุดลง'} </p>
      <footer><button id="job-cancel">ยกเลิก</button>${choice?'<button id="advance">ยืนยันเป็น '+choice.name+'</button>':''}</footer>`
    action('job-cancel',close)
    for(const c of choices)action('class-'+c.id,()=>hall(c))
    if(choice)action('advance',()=>{
      if(advance(choice.id)){refresh();show()}
    })
  }
  function render(confirm=false) {
    choosing=false
    busy=locked()
    const left=points(job.level,draft,job.kit)
    const progress=job.required ? job.exp+'/'+job.required : 'MAX LEVEL'
    root.innerHTML=`<header><strong>${job.profile.name} · Job Lv.${job.level}</strong>แต้มทักษะ ${left}</header>
      <div class="meter" style="--ratio:${job.required?job.exp/job.required:1}"><span>Job EXP · ${progress}</span></div>
      <section id="tree"></section>
      <footer><button id="job-reset" ${busy || job.available===job.level-1?'disabled':''}>${confirm?'ยืนยันรีเซ็ตฟรี':'รีเซ็ตฟรี'}</button>
      <small>${busy?'ติดการต่อสู้ / AUTO':confirm?'คืนแต้มทั้งหมด?':'ขั้นละ 1 แต้ม'}</small>
      <button id="job-cancel">ยกเลิก</button>
      <button id="job-apply" ${confirm || busy || left===job.available?'disabled':''}>ใช้แต้ม</button></footer>`
    if(job.first){
      const note=document.createElement('small')
      const first=job.first
      note.textContent=first.profile.name+' Lv.'+first.level+' · '+first.exp+'/'+(first.required||'MAX')+' · +'+first.available+' · '+first.kit.ids.filter(id=>first.ranks[id]).map(id=>tree[id]!.name+' '+first.ranks[id]).join(' / ')
      root.querySelector('#tree')!.append(note)
    }
    for(const id of job.kit.ids){
      const rule=tree[id]!, rank=draft[id]!
      const row=document.createElement('div')
      const skill=prototypeSkills.get(id)
      const label=skill?.boost==='guard'?'ลด DMG':skill?.boost?'เพิ่ม DMG':skill?.damageType==='healing'?'รักษา':job.profile.id==='clown'?'อาวุธ':job.profile.power.toUpperCase()
      const value=(n:number)=>rule.stat ? '+'+effect(id,n)+'% '+rule.stat.toUpperCase() : effect(id,n)+'% '+label
      const detail=rank ? value(rank)+(rank<maxRank?' → '+value(rank+1):'') : value(1)
      const requirement=rule.requires?' · '+tree[rule.requires]!.name+' 1':job.kit.free[id]?' · ขั้น 1 ฟรี':''
      row.innerHTML=`<div><strong>${rule.name}</strong><small>Job Lv.${rule.level}${requirement}${skill?.radius?' · AoE':''}${skill?.requirements?.equipment?' · '+skill.requirements.equipment.join('/') : ''}</small></div>
        <span>${detail}</span><button aria-label="ลด ${rule.name}">−</button>
        <b class="${rank!==job.ranks[id]?'preview':''}">${rank}/${maxRank}</b><button aria-label="เพิ่ม ${rule.name}">+</button>`
      for(const [i,button] of row.querySelectorAll('button').entries()){
        const next={...draft,[id]:rank+(i?1:-1)}
        button.disabled=next[id]!<job.ranks[id]! || !validRanks(job.level,next,job.kit)
        button.onclick=()=>{draft=next;render()}
      }
      root.querySelector('#tree')!.append(row)
    }
    action('job-cancel',close)
    action('job-reset',()=>confirm ? commit(null) : render(true))
    action('job-apply',()=>commit(draft))
  }
  function commit(values:Ranks|null) {
    if(train(values)){close();refresh()}
    else render()
  }
  function show(){
    draft={...job.ranks}
    if(job.advanced)render()
    else hall()
    if(!root.open)root.showModal()
    root.scrollTop=0
  }
  function refresh(){
    if(!job.advanced)return
    const changed=lastTotal!==job.total || lastPoints!==job.available
    if(changed){
      lastTotal=job.total
      lastPoints=job.available
      open.hidden=false
      open.textContent='Job '+job.level+' · +'+job.available
    }
    if(root.open && !choosing && (changed || busy!==locked()))render()
  }
  function trainer(){
    if(job.first)return show()
    hall()
    if(!root.open)root.showModal()
  }
  open.onclick=show
  root.onkeydown=e=>e.stopPropagation()
  refresh()
  return {show,trainer,refresh,close}
}
