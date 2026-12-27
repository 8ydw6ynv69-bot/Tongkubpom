import type Phaser from 'phaser'
import { prototypeSkills } from '../simulation/skills.ts'
import type { CombatEvent } from '../simulation/combat.ts'
import type { Point } from '../simulation/movement.ts'

// Shared, transparent brush strokes. Each arc tapers to a point at both ends.
function strokeTexture(scene:Phaser.Scene, key:string, edge:string, core:string) {
  if (scene.textures.exists(key)) return
  const texture = scene.textures.createCanvas(key,192,108)!
  const ctx = texture.getContext()
  ctx.scale(2,2)
  ctx.lineJoin = 'round'
  ctx.shadowColor = edge
  ctx.shadowBlur = 8
  function arc(d:string,color:string) {
    ctx.fillStyle = color
    ctx.fill(new Path2D(d))
  }
  arc('M4 46 Q35 -1 92 10 Q39 17 4 46',edge)
  arc('M4 46 Q38 4 92 10 Q41 15 4 46',core)
  ctx.shadowBlur = 0
  arc('M7 43 Q42 7 92 10 Q44 12 7 43','#ffffff')
  arc('M19 44 Q42 23 72 21 Q42 26 19 44',core)
  arc('M65 10 L67 17 73 19 67 21 65 28 63 21 56 19 63 17Z','#fffde7')
  texture.refresh()
}

export function slashEffects(scene:Phaser.Scene) {
  strokeTexture(scene,'gold_arc','#ff8f0b','#fff264')
  strokeTexture(scene,'azure_cross','#3280ff','#73faff')
  strokeTexture(scene,'rising_flare','#fa4c0c','#ffba32')
  const pool = Array.from({length:4},()=>({
    image:scene.add.image(0,0,'gold_arc').setOrigin(.5,.34).setDepth(516).setVisible(false),
    start:0,duration:0,angle:0,x:0,y:0,lift:0,
  }))
  let cursor = 0
  function show(event:CombatEvent, p:Point) {
    if (!event.skill) return
    const effect = prototypeSkills.get(event.skill)?.effect
    if (!effect) return
    function arc(angle:number, duration:number, lift:number, delay=0) {
      const s = pool[cursor++%pool.length]!
      s.image.setTexture(effect!).setVisible(true)
      s.start = event.time+delay
      s.duration = duration
      s.angle = angle
      s.x = p.x
      s.y = p.y-15
      s.lift = lift
    }
    if (effect==='azure_cross') {
      arc(-.46,.24,1)
      arc(1.23,.24,1,.045)
    } else if (effect==='rising_flare') arc(-.85,.37,32)
    else arc(.14,.22,4)
  }
  function update(now:number) {
    for (const s of pool) {
      if (!s.image.visible) continue
      const t = (now-s.start)/s.duration
      if (t<0) s.image.alpha = 0
      else if (t>=1) s.image.visible = false
      else s.image.setPosition(s.x,s.y+(.3-t)*s.lift)
        .setScale(.32+.18*Math.sqrt(t),.45-.2*t).setRotation(s.angle+.19*t)
        .setAlpha(Math.min(1,(1-t)*1.7))
    }
  }
  return {show,update,destroy(){ for (const s of pool) s.image.destroy() }}
}
