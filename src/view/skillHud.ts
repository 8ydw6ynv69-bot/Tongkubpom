import type { Combat } from '../simulation/combat.ts'
import { prototypeSkills, type Rejection } from '../simulation/skills.ts'

// Custom miniature crests. Only trusted local vector paths enter the icon SVG.
const icons: Record<string,string> = {
  gold_arc: `<path fill="#ff8623" d="M3 36Q7 10 43 5Q14 16 3 36"/>
    <path fill="#ffd345" d="M2 42Q15 13 46 7Q26 15 19 32L18 26Z"/>
    <path fill="#fffbd5" d="M2 42Q18 16 46 7Q24 17 2 42"/>
    <path fill="#fff" d="M29 17L31 24 39 26 31 28 29 36 27 28 20 26 27 24Z"/>`,
  azure_cross: `<path fill="#54c3ff" d="M3 4Q28 15 45 43L24 28 3 43Q9 30 19 23ZM45 4L29 23 24 17Z"/>
    <path fill="#e7ffff" d="M3 4L24 20 45 4 28 23 45 43 24 27 3 43 20 23Z"/>
    <path fill="#fff" d="M24 11L26 21 38 23 26 25 24 37 22 25 10 23 22 21Z"/>`,
  rising_flare: `<path fill="#ff5c32" d="M9 43Q-1 29 16 13L12 27 31 2 28 19 42 11Q40 36 9 43"/>
    <path fill="#ffcf3f" d="M10 43L16 23 17 30 29 7 27 25 39 15Q34 31 10 43"/>
    <path fill="#fff8bc" d="M8 43L25 18 23 30 34 22Z"/>
    <path fill="#fff" d="M8 4L10 10 15 11 10 13 8 18 7 13 2 11 7 10Z"/>`,
}
const errors: Record<Rejection,string> = {
  target:'เลือกเป้าหมายก่อน', sp:'SP ไม่เพียงพอ', cooldown:'ทักษะยังไม่พร้อม',
  busy:'กำลังใช้ทักษะ', expired:'หมดเวลารอ', unreachable:'ไม่อยู่ในระยะโจมตี',
  invalid:'คำสั่งไม่ถูกต้อง', map:'ใช้ไม่ได้ในพื้นที่นี้', dead:'พ่ายแพ้',
  weapon:'ต้องสวมอาวุธให้ตรงกับทักษะ', locked:'ยังไม่ได้เรียนทักษะ', hostility:'เป้าหมายไม่ถูกต้อง', unknownSkill:'ไม่พบทักษะ',
}
// Round up live timers so a positive cooldown never appears ready early.
// Ignore floating-point noise at exact tenths on the simulation clock.
export function tenths(seconds:number) {
  return Math.max(0,Math.ceil(seconds*10-1e-8))
}

export function skillHud(fight:Combat) {
  const bar = document.querySelector<HTMLElement>('#skills')!
  const hint = document.querySelector<HTMLElement>('#skill-hint')!
  const chain = document.querySelector<HTMLElement>('#chain')!
  const entries = fight.progression.job.active.map(id=>prototypeSkills.get(id)!)
  let hintUntil = 0, finishUntil = 0
  let hintTarget:string | null = null
  let lastRejection:Rejection | null = null
  function notify(text:string, duration=1) {
    hintTarget = fight.player.target
    hint.textContent = text
    hintUntil = fight.time+duration
    hint.hidden = false
  }
  function cast(id:string) {
    if (!fight.command({kind:'cast',skill:id}) && fight.rejection) notify(errors[fight.rejection]+(fight.rejection==='weapon'?' '+(prototypeSkills.get(id)?.requirements?.equipment?.join('/')??''):''))
    else hint.hidden = true
    lastRejection = fight.rejection
  }
  const controls = entries.map((s,i)=>{
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'skill '+s.icon
    button.dataset.skill = s.id
    const equipment=s.requirements?.equipment?.join('/')??''
    button.title = s.name.en+' · '+s.description.th+' · '+s.cost+' SP '+equipment
    button.setAttribute('aria-label',s.name.th+' '+s.cost+' SP')
    button.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${icons[s.icon]}</svg>
      <small>${i%3+1}</small><b></b><span></span><em hidden></em>`
    button.querySelector('b')!.textContent = s.cost+' SP'
    button.querySelector('span')!.textContent = s.name.th
    const timer = button.querySelector('em')!
    button.onclick = ()=>cast(s.id)
    bar.append(button)
    return {s,button,timer,deciseconds:-1,next:false,queued:false,status:''}
  })
  // Keep the same three touch targets and 1–3 shortcuts for both tiers.
  const switcher=document.createElement('button')
  let offset=0
  function page(){
    controls.forEach(({button},i)=>button.hidden=i<offset || i>=offset+3)
    switcher.textContent=(offset?fight.progression.job.profile:fight.progression.job.first!.profile).name+' ↔'
  }
  if(fight.progression.job.first){
    switcher.type='button'
    switcher.className='skill-tier'
    switcher.onclick=()=>{offset=offset?0:3;page()}
    bar.append(switcher)
    page()
  }
  function key(e:KeyboardEvent) {
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || document.hidden) return
    if(!/^[123]$/.test(e.key))return
    const skill = entries[offset+Number(e.key)-1]
    if (!skill || !fight.progression.job.unlocked(skill.id)) return
    e.preventDefault()
    cast(skill.id)
  }
  window.addEventListener('keydown',key)

  function update() {
    const job=fight.progression.job
    const c = fight.combo.current
    const time = fight.time
    for (const event of fight.events) {
      if (event.comboStage===3) {
        finishUntil = event.time+1.25
        hint.hidden = true
      }
    }
    if (fight.rejection && fight.rejection!==lastRejection) notify(errors[fight.rejection])
    lastRejection = fight.rejection
    if (!hint.hidden && (time>=hintUntil || hintTarget!==fight.player.target)) hint.hidden = true
    let message = ''
    if (c && job.unlocked(c.next.id)) {
      const timer = c.reserved ? '✓' : (tenths(c.until-time)/10).toFixed(1)+'s'
      message = c.stage+' HIT COMBO  ›  '+c.next.name.th+'  '+timer
    } else if (time<finishUntil) message = '✦  3 HIT COMBO  ✦'
    if (message!==chain.textContent) {
      chain.textContent = message
      chain.classList.toggle('complete',!c)
      chain.hidden = !message
    }
    const next = c?.next.id
    for (const control of controls) {
      const {button,s,timer} = control
      const locked=!job.unlocked(s.id)
      if(button.disabled!==locked)button.disabled=locked
      const ds = tenths(fight.cooldown(s.id))
      if (control.deciseconds!==ds) {
        control.deciseconds = ds
        timer.hidden = !ds
        timer.textContent = ds ? (ds/10).toFixed(1) : ''
      }
      const low = fight.player.sp+1e-9<s.cost
      const status = locked ? 'locked' : ds ? 'cooldown' : low ? 'low' : s.target!=='self' && !fight.player.target ? 'target' : 'ready'
      if (control.status!==status) {
        control.status = status
        button.dataset.state = status
        button.setAttribute('aria-disabled',String(status!=='ready'))
      }
      const queued = fight.pending?.skill.id===s.id
      const recommended = !locked && next===s.id
      if (control.next!==recommended) {
        control.next = recommended
        button.classList.toggle('next',recommended)
      }
      if (control.queued!==queued) {
        control.queued = queued
        button.classList.toggle('queued',queued)
      }
    }
  }
  function destroy() {
    window.removeEventListener('keydown',key)
    switcher.remove()
    for (const {button} of controls) button.remove()
    hint.hidden = chain.hidden = true
    chain.textContent = ''
  }
  return {update,destroy}
}
