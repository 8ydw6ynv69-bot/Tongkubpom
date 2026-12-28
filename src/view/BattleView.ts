import { groundShadow } from './shadow.ts'
import { prototypeSkills } from '../simulation/skills.ts'
import { items } from '../simulation/items.ts'
import { tiers } from '../simulation/rarity.ts'
import type Phaser from 'phaser'
import type { Combat } from '../simulation/combat.ts'
import { monsters } from '../simulation/entities.ts'
import { slashEffects } from './effects.ts'
import { skillHud } from './skillHud.ts'
import { monsterTexture } from './monsters.ts'

function element(id:string) { return document.getElementById(id)! }
function meter(el: HTMLElement, value:number, max:number, label='') {
  const content = label+value+' / '+max
  if (el.firstElementChild!.textContent === content) return
  el.firstElementChild!.textContent = content
  el.style.setProperty('--ratio',String(value/max))
}

export function battleView(scene: Phaser.Scene, fight: Combat) {
  const {player,slots} = fight
  const panel = element('battle')
  const target = element('target')
  const title = element('enemy')
  const hp = element('health')
  const life = element('life')
  const attack = element('attack') as HTMLButtonElement
  const caption = attack.querySelector('span')!
  const enemyImage = ({zone}:Combat["slots"][number])=>{
    monsterTexture(scene,zone.type)
    const rank=monsters[zone.type].rank
    const size=rank==='boss'?1.55:rank==='normal'?1:1.2
    return {image:scene.add.image(0,0,zone.type).setOrigin(.5,50/56),
      shadow:groundShadow(scene,42*size),scale:size/3}
  }
  const enemies = slots.map(enemyImage)
  const marks = scene.add.graphics().setDepth(510)
  const labels=new Map<number,{source:unknown,lines:Phaser.GameObjects.Text[]}>()
  function removeLabel(id:number){
    labels.get(id)?.lines.forEach(line=>line.destroy())
    labels.delete(id)
  }
  const drops=scene.add.graphics().setDepth(505)
  const ring = scene.add.graphics().setDepth(-600)
  const numbers = Array.from({length:10},()=>({
    text: scene.add.text(0,0,'',{font:'bold 18px system-ui',stroke:'#301931',strokeThickness:4,
      resolution:2}).setOrigin(.5).setDepth(530).setVisible(false),
    start:-1, y:0,
  }))
  const flash = new Map<string,number>()
  let index = 0
  panel.hidden = false
  target.hidden = true
  const mana = element('mana')
  const skills = skillHud(fight)
  const effects = slashEffects(scene)
  let cardStart=-Infinity,cardDuration=0
  let basicFlash = -Infinity
  let maxHp = -1, maxSp = -1, shownHp = -1, shownSp = -1, shownTarget = '', shownLife = -1

  function update() {
    const now = fight.time
    const locked = fight.selected()?.unit
    if (target.hidden === !!locked) target.hidden = !locked
    if (attack.disabled === !!locked) attack.disabled = !locked
    const pressed = String(fight.attacking)
    if (attack.getAttribute('aria-pressed')!==pressed) {
      attack.setAttribute('aria-pressed',pressed)
      caption.textContent = fight.attacking ? 'กำลังโจมตี' : 'โจมตี'
    }
    const sp = Math.floor(player.sp+1e-9)
    if (shownHp!==player.hp || maxHp!==player.stats.maxHp) {
      maxHp=player.stats.maxHp
      shownHp = player.hp
      meter(hp,shownHp,player.stats.maxHp,'HP  ')
    }
    if (shownSp!==sp || maxSp!==player.stats.maxSp) {
      maxSp=player.stats.maxSp
      shownSp = sp
      meter(mana,sp,player.stats.maxSp,'SP  ')
    }
    skills.update()
    drops.clear()
    for(const [id,label] of labels){
      if(fight.ground.piles.get(id)?.drops!==label.source)removeLabel(id)
    }
    for(const pile of fight.ground.piles.values()){
      const {x,y}=pile.position
      const trim=pile.gold?0xffd35d:0x79dcca
      drops.fillStyle(0x231627,.6).fillEllipse(x,y+6,23,7)
      drops.fillStyle(0x321b23).fillRoundedRect(x-10,y-8,20,16,3)
      drops.fillStyle(trim).fillRoundedRect(x-8,y-6,16,12,2)
      drops.fillStyle(0xa14d29).fillRect(x-6,y-4,12,3).fillRect(x-6,y+1,12,4)
      drops.fillStyle(0x341d29).fillRect(x-2,y-1,4,4)
      drops.fillStyle(0xfff4bc).fillRect(x-1,y,2,2).fillRect(x-5,y-6,7,1)
      if(!labels.has(pile.id)){
        const lines:Phaser.GameObjects.Text[]=[]
        for(const {id,rarity} of pile.drops){
          if(!rarity)continue
          lines.push(scene.add.text(x,y-11-lines.length*13,rarity+" "+items[id].name,{
            color:tiers[rarity][1],font:'bold 10px system-ui',backgroundColor:'#112030ee',resolution:2,
          }).setOrigin(.5,1).setDepth(506))
        }
        labels.set(pile.id,{source:pile.drops,lines})
      }
    }
    marks.clear()
    ring.clear()
    const cast=fight.execution
    if(cast){
      const phase=Math.min(1,(now-cast.start)/Math.max(.01,cast.skill.windup))
      ring.lineStyle(1.5,0x91efff,.8*(1-phase))
        .strokeEllipse(player.position.x,player.position.y,22+24*phase,10+10*phase)
    }
    if (locked && locked.type !== 'player') {
      const {x,y} = locked.position
      if (shownTarget!==locked.id) {
        shownTarget = locked.id
        shownLife = -1
        const info = monsters[locked.type]
        title.textContent = info.name+' · Lv.'+info.level
      }
      if (shownLife!==locked.hp) {
        shownLife = locked.hp
        meter(life,shownLife,locked.stats.maxHp)
      }
      ring.lineStyle(4,0x69283b).strokeEllipse(x,y,48,20)
      ring.lineStyle(2,0xffec7a).strokeEllipse(x,y,48,20)
      const top = y-51 + Math.sin(now*5)*2
      marks.fillStyle(0x682241).fillTriangle(x-8,top-9,x+8,top-9,x,top+1)
      marks.fillStyle(0xffdb4d).fillTriangle(x-6,top-8,x+6,top-8,x,top-1)
    }
    for (const event of fight.events) {
      if(event.kind==='swing' && event.source===player.id && fight.progression.job.profile.id==='gambler'){
        const move=event.skill && prototypeSkills.get(event.skill)
        if(!move || move.target!=='self'){
          cardStart=event.time
          cardDuration=move?move.impact:player.stats.impact
        }
      }
      if (event.kind !== 'impact') continue
      const hit = event.target === player.id ? player : slots.find(s=>s.unit.id===event.target)?.unit
      if (!hit) continue
      if (event.skill) effects.show(event,hit.position)
      else if (hit!==player) basicFlash = event.time
      const n = numbers[index++ % numbers.length]!
      n.y = hit.position.y - (hit===player ? 55 : 42)
      n.start = event.time
      n.text.setText(event.support ? (event.amount?'+'+event.amount:event.support) : (event.critical?'CRITICAL!\n':'')+'-'+event.amount)
        .setAlign('center').setScale(event.critical ? 1.12 : 1)
        .setX(hit.position.x+(hit===player ? -23 : 23)).setVisible(true)
        .setColor(event.support?'#84ffad':hit===player?'#ff867a':event.critical?'#ffa140':'#fff099')
      if(!event.support)flash.set(hit.id,event.time)
    }
    fight.events.length = 0
    effects.update(now)
    for (const n of numbers) {
      if (!n.text.visible) continue
      const age = now-n.start
      n.text.setY(n.y-age*34).setAlpha(Math.min(1,(.75-age)*4)).setVisible(age<.75)
    }
    for (const [id,t] of flash) if (now-t>.16) flash.delete(id)

    const view = scene.cameras.main.worldView
    for (let i=0;i<slots.length;i++) {
      const u = slots[i]!.unit
      const {image,shadow,scale} = enemies[i] ??= enemyImage(slots[i]!)
      const {x,y} = u.position
      shadow.visible = image.visible = u.alive && x>=view.left-30 && x<=view.right+30 && y>=view.top-8 && y<=view.bottom+55
      if (!image.visible) continue
      const bob = Math.sin(i+now*(u.state==='idle'?3:11))
      const lunge = u.impactAt===null ? 0 : Math.sin(Math.PI*(u.impactAt-now)/u.stats.impact)
      if(u.type==='player')continue
      const {rank}=monsters[u.type]
      shadow.setPosition(x,y)
      image.setTint(({boss:0xff7064,elite:0xffc953,rare:0x93abff,normal:0xffffff})[rank])
      image.setPosition(x,y-lunge*4).setScale(scale,(1+bob*.04+lunge*.09)*scale)
      if(rank==='boss' && u.impactAt!==null){
        const r=u.stats.range
        marks.fillStyle(0xff432d,.2).fillCircle(x,y,r)
        marks.lineStyle(2,0xff5533).strokeCircle(x,y,r)
        marks.lineStyle(2,0xffdf8b).strokeCircle(x,y,r*(1-(u.impactAt-now)/u.stats.impact))
      }
      if (image.depth!==y) image.setDepth(y)
      if (u.facing.includes('W')) image.flipX = true
      else if (u.facing.includes('E')) image.flipX = false
      image.alpha = flash.has(u.id) ? .42 : 1
      if (u.hp<u.stats.maxHp || u===locked || u.target) {
        marks.fillStyle(0x382638).fillRoundedRect(x-18,y-48,36,5,2)
        marks.fillStyle(0xff6263).fillRect(x-17,y-47,34*u.hp/u.stats.maxHp,3)
      }
    }
    if(locked && now-cardStart<cardDuration){
      const t=(now-cardStart)/cardDuration
      const x=player.position.x+(locked.position.x-player.position.x)*t
      const y=player.position.y-20+(locked.position.y-player.position.y)*t
      marks.fillStyle(0xfff4da).fillRoundedRect(x-5,y-7,10,14,2)
      marks.fillStyle(0xba2549).fillTriangle(x-4,y,x,y-5,x+4,y).fillTriangle(x-4,y,x,y+5,x+4,y)
    }
    if (locked && now-basicFlash<=.16 && flash.has(locked.id)) {
      const {x,y} = locked.position
      marks.lineStyle(3,0xffec86).lineBetween(x-15,y-3,x+18,y-32)
      marks.lineStyle(1.5,0xffffff).lineBetween(x-18,y,x+21,y-35)
    }
    return flash.has(player.id)
  }

  function destroy() {
    for (const {image,shadow} of enemies) {
      image.destroy()
      shadow.destroy()
    }
    for (const n of numbers) n.text.destroy()
    for(const id of labels.keys())removeLabel(id)
    drops.destroy()
    marks.destroy()
    ring.destroy()
    effects.destroy()
    skills.destroy()
    panel.hidden = true
  }
  return {update,destroy}
}
