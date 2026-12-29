import {monsterHeight} from '../simulation/monsterScale.ts'
import { monsterAssets } from './monsterAssets.ts'
import { monsterPose, pose } from './monsterPose.ts'
import { timedRecovery } from '../character/casting.ts'
import { prototypeSkills } from '../simulation/skills.ts'
import { groundShadow } from './shadow.ts'
import { gear } from '../simulation/equipment.ts'
import { items } from '../simulation/items.ts'
import { tiers } from '../simulation/rarity.ts'
import type Phaser from 'phaser'
import type { Combat } from '../simulation/combat.ts'
import { monsters } from '../simulation/entities.ts'
import { combatEffects } from './effects.ts'
import { skillHud } from './skillHud.ts'
import { monsterTexture } from './monsters.ts'

function element(id:string) { return document.getElementById(id)! }
function meter(el: HTMLElement, value:number, max:number, label='') {
  const content = label+value+' / '+max
  if (el.firstElementChild!.textContent === content) return
  el.firstElementChild!.textContent = content
  el.style.setProperty('--ratio',String(value/max))
}

export function battleView(scene: Phaser.Scene, fight: Combat, low:boolean) {
  const {player,slots} = fight
  const panel = element('battle')
  const target = element('target')
  const title = element('enemy')
  const hp = element('health')
  const life = element('life')
  const attack = element('attack') as HTMLButtonElement
  const caption = attack.querySelector('span')!
  const assets=monsterAssets(scene.textures)
  scene.events.once('shutdown',assets.destroy)
  const fallback=new Set<string>()
  const enemyImage = ({zone}:Combat["slots"][number])=>{
    assets.request(zone.type)
    if(!scene.textures.exists(zone.type))fallback.add(zone.type)
    monsterTexture(scene,zone.type)
    const height=monsterHeight(zone.type)
    const pixels={greenleaf_slime:37,horn_rabbit:49,meadow_wolf:42}[monsters[zone.type].shape]
    return {clock:monsterPose(),image:scene.add.image(0,0,zone.type).setOrigin(.5,50/56),
      shadow:groundShadow(scene,height*1.08),scale:height/(3*pixels),height}
  }
  const enemies = slots.map(enemyImage)
  const feathers=Array.from({length:16},()=>({x:0,y:0,start:-Infinity,dx:0,dy:0}))
  let featherIndex=0
  function scatter(x:number,y:number,start:number){
    for(const dx of [-22,-11,13,24]){
      const feather=feathers[featherIndex++%feathers.length]!
      Object.assign(feather,{x,y:y-10,start,dx,dy:Math.abs(dx)*.5+8})
    }
  }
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
  function reaction(){return {time:-Infinity,angle:0,x:0,y:0,alpha:1}}
  const hero=reaction()
  let recovery:{start:number,impact:number,end:number}|undefined
  const reactions=[hero,...slots.map(reaction)]
  let lastX=player.position.x,lastY=player.position.y
  let index = 0
  panel.hidden = false
  target.hidden = true
  const mana = element('mana')
  const skills = skillHud(fight)
  const effects = combatEffects(scene,low)

  let maxHp = -1, maxSp = -1, shownHp = -1, shownSp = -1, shownTarget = '', shownLife = -1

  // Sample sockets after the current frame and recoil have been applied.
  function paintEffects(origin?:{x:number,y:number}){
    effects.update(fight.time,player,lastX!==player.position.x || lastY!==player.position.y,!!fight.execution,origin,hero)
    lastX=player.position.x
    lastY=player.position.y
  }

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
      const diameter=monsterHeight(locked.type)*1.28
      ring.lineStyle(4,0x69283b).strokeEllipse(x,y,diameter,diameter*.4)
      ring.lineStyle(2,0xffec7a).strokeEllipse(x,y,diameter,diameter*.4)
    }
    while(reactions.length<=slots.length)reactions.push(reaction())
    for (const event of fight.events) {
      if(event.kind==='death'){
        const i=slots.findIndex(s=>s.unit.id===event.target)
        if(enemies[i])enemies[i].clock.death=event.time
        continue
      }
      const victim=event.target===player.id ? -1 : slots.findIndex(s=>s.unit.id===event.target)
      const hit=event.target===player.id ? player : slots[victim]?.unit
      const source = event.source === player.id ? player : slots.find(s=>s.unit.id===event.source)?.unit
      if (!hit || !source) continue
      const hand=fight.ground.bag.equipped.mainHand
      const angle=effects.show(event,source,hit,fight.progression.job.profile.id,hand && gear[hand.id]?.weapon)
      if(event.kind!=='impact')continue
      // A lethal hit clears execution immediately. Keep only the visual recovery.
      if(source===player && event.skill && timedRecovery(fight.progression.job.profile.id)){
        const skill=prototypeSkills.get(event.skill)
        if(skill)recovery={start:event.time-skill.impact,impact:event.time,end:event.time+skill.recovery}
      }
      if(!event.support && event.amount){
        const r=reactions[victim+1]!
        r.time=event.time
        r.angle=angle??0
        if(enemies[victim])enemies[victim].clock.hit=event.time
        if(!low && hit.type==='greenleaf_slime')scatter(hit.position.x,hit.position.y,event.time)
      }
      const n = numbers[index++ % numbers.length]!
      n.y = hit.position.y - (hit.type==='player' ? 55 : monsterHeight(hit.type)+12)
      n.start = event.time
      n.text.setText(event.support ? (event.support==='HP'?'+'+event.amount:event.support) : (event.critical?'CRITICAL!\n':'')+'-'+event.amount)
        .setAlign('center').setScale(event.critical ? 1.12 : 1)
        .setX(hit.position.x+(hit===player ? -23 : 23)).setVisible(true)
        .setColor(event.support?'#84ffad':hit===player?'#ff867a':event.critical?'#ffa140':'#fff099')
    }
    fight.events.length = 0
    for(const f of feathers){
      const t=(now-f.start)/.58
      if(t<0 || t>=1)continue
      const x=f.x+f.dx*t+2*Math.sin(t*9),y=f.y-f.dy*4*t*(1-t)+9*t
      const dx=Math.cos(t*7)*3,dy=Math.sin(t*7)*3
      marks.fillStyle(0xfff6d9,1-t).fillTriangle(x-dx,y-dy,x+dx,y+dy,x-dy,y+dx)
      marks.lineStyle(1,0xffde9d,1-t).lineBetween(x-dx,y-dy,x+dx,y+dy)
    }
    for (const n of numbers) {
      if (!n.text.visible) continue
      const age = now-n.start
      n.text.setY(n.y-age*34).setAlpha(Math.min(1,(.75-age)*4)).setVisible(age<.75)
    }
    for(const r of reactions){
      if(r.time===-Infinity)continue
      const t=Math.min(1,(now-r.time)/.16)
      const push=low?0:2.6*Math.sin(Math.PI*Math.sqrt(t))
      r.x=Math.cos(r.angle)*push
      r.y=Math.sin(r.angle)*push
      r.alpha=.45+.55*t
      if(t===1)r.time=-Infinity
    }

    const view = scene.cameras.main.worldView
    for (let i=0;i<slots.length;i++) {
      const u = slots[i]!.unit
      if(u.type==='player')continue
      const {image,shadow,scale,clock,height} = enemies[i] ??= enemyImage(slots[i]!)
      const {x,y} = u.position
      const visual=assets.ready.get(u.type)
      const pack=visual?.pack
      const pad=pack?pack.size*pack.scale+(pack.lift??0)+10:height*1.5+10
      shadow.visible = image.visible = (u.alive || !!visual && clock.death!==-Infinity) &&
        x>=view.left-pad && x<=view.right+pad && y>=view.top-pad && y<=view.bottom+pad
      if (!image.visible) continue
      const {rank}=monsters[u.type]
      const recoil=reactions[i+1]!
      shadow.setPosition(x,y)
      if(visual){
        if(!pose(image,visual,u,clock,now,now+i,low,recoil)){
          shadow.visible=image.visible=false
          clock.death=-Infinity
          continue
        }
        const width=visual.pack.shadow
        if(shadow.displayWidth!==width)shadow.setDisplaySize(width,width/3)
        image.clearTint()
      }else{
        const bob = Math.sin(i+now*(u.state==='idle'?3:11))
        const lunge = u.impactAt===null ? 0 : Math.sin(Math.PI*(u.impactAt-now)/u.stats.impact)
        image.setTint(rank==='boss'?0xff7064:rank==='elite'?0xffc953:rank==='rare'?0x93abff:0xffffff)
        image.setPosition(x+recoil.x,y-lunge*4+recoil.y).setScale(scale,(1+bob*.04+lunge*.09)*scale)
        if (u.facing.includes('W')) image.flipX = true
        else if (u.facing.includes('E')) image.flipX = false
      }
      if (image.depth!==y) image.setDepth(y)
      image.alpha = recoil.alpha
      if(!u.alive)continue
      const bar=y-height-(pack?.lift??0)-12
      const width=Math.max(24,height*1.04)
      if(u===locked){
        const top = bar-3 + Math.sin(now*5)*2
        marks.fillStyle(0x682241).fillTriangle(x-8,top-9,x+8,top-9,x,top+1)
        marks.fillStyle(0xffdb4d).fillTriangle(x-6,top-8,x+6,top-8,x,top-1)
      }
      if(rank==='boss' && u.impactAt!==null){
        const r=u.stats.range
        marks.fillStyle(0xff432d,.2).fillCircle(x,y,r)
        marks.lineStyle(2,0xff5533).strokeCircle(x,y,r)
        marks.lineStyle(2,0xffdf8b).strokeCircle(x,y,r*(1-(u.impactAt-now)/u.stats.impact))
      }
      if (u.hp<u.stats.maxHp || u===locked || u.target) {
        marks.fillStyle(0x382638).fillRoundedRect(x-width/2,bar,width,5,2)
        marks.fillStyle(0xff6263).fillRect(x-width/2+1,bar+1,(width-2)*u.hp/u.stats.maxHp,3)
      }
    }
  }

  function destroy() {
    for (const {image,shadow} of enemies) {
      image.destroy()
      shadow.destroy()
    }
    scene.events.off('shutdown',assets.destroy)
    assets.destroy()
    for(const key of fallback)scene.textures.remove(key)
    for (const n of numbers) n.text.destroy()
    for(const id of labels.keys())removeLabel(id)
    drops.destroy()
    marks.destroy()
    ring.destroy()
    effects.destroy()
    skills.destroy()
    panel.hidden = true
  }
  return {update,paintEffects,destroy,hero,
    get recovery(){return recovery && fight.time<recovery.end?recovery:undefined},
    reduce(){low=true;effects.reduce()}}
}
