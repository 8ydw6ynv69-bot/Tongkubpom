import { castingProfile, releaseProfile } from '../character/casting.ts'
import type Phaser from 'phaser'
import { magicEffects, contact, projectile, vfx, type Profile } from './vfx.ts'
import { prototypeSkills } from '../simulation/skills.ts'
import type { CombatEvent } from '../simulation/combat.ts'
import type { Actor } from '../simulation/entities.ts'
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

function slot(){
  return {socket:false,skill:false,profile:vfx.punch,start:0,duration:0,x:0,y:0,angle:0,target:undefined as Actor|undefined}
}
type Slot=ReturnType<typeof slot>

export function combatEffects(scene:Phaser.Scene, low:boolean) {
  const arcs = new Map([[vfx.slash,'gold_arc'],[vfx.cross,'azure_cross'],[vfx.rise,'rising_flare']])
  for(const [p,key] of arcs)strokeTexture(scene,key,'#'+p.color.toString(16).padStart(6,'0'),
    p===vfx.cross?'#73faff':p===vfx.rise?'#ffba32':'#fff264')
  const strokes = Array.from({length:4},()=>({...slot(),
    image:scene.add.image(0,0,'gold_arc').setOrigin(.5,.34).setDepth(516).setVisible(false),
  }))
  const pool=Array.from({length:low?6:16},slot)
  const paint=scene.add.graphics().setDepth(517)
  let cursor=0,stroke=0,lastDust=-Infinity
  function emit(p:Profile,start:number,at:Point,angle=0,duration=p.duration,target?:Actor) {
    const s=p.shape==='arc'?strokes[stroke++%strokes.length]!:pool[cursor++%pool.length]!
    s.socket=s.skill=false
    s.profile=p
    s.start=start
    s.duration=duration
    s.x=at.x
    s.y=at.y-(p.origin==='feet'||p.origin==='caster'?0:p.origin==='launch'?22:17)
    s.angle=angle+p.direction
    s.target=target
    return s
  }

  function show(event:CombatEvent,source:Actor,target:Actor,job:string,weapon?:string) {
    const skill=event.skill?prototypeSkills.get(event.skill):undefined
    const at=source.position, to=target.position
    const angle=Math.atan2(to.y-at.y,to.x-at.x)
    if(event.kind==='swing'){
      if(source.type!=='player')return
      const magic=magicEffects(skill,job)
      if(skill)emit(magic.cast,event.time,at,0,skill.windup,source)
      const shot=projectile(job,weapon,skill)
      const profile=releaseProfile(job)
      const duration=skill?.impact??source.stats.impact
      if(profile && (shot || skill?.target==='self')){
        const delay=duration*profile.release
        if(castingProfile(job)){
          const charge=emit(magic.charge,event.time,at,0,delay)
          charge.socket=true
          charge.skill=!!skill
        }
        if(shot){
          const bolt=emit(shot,event.time+delay,at,angle,duration-delay,target)
          bolt.socket=true
          bolt.skill=!!skill
        }
      }else if(shot)emit(shot,event.time,at,angle,duration,target)
    }else if(event.kind==='impact' && (event.support || event.amount)){
      const p=contact(source.type==='player'?weapon:undefined,skill,event.support,source.type==='player'?job:undefined)
      emit(p,event.time,to,angle,p.duration,event.support?target:undefined)
      if(p===vfx.cross)emit(p,event.time+.045,to,angle+1.69)
      if(!event.support && event.critical)emit(vfx.critical,event.time,to,angle)
    }
    return angle
  }

  function update(now:number,player:Actor,walking:boolean,casting:boolean,origin?:Point,recoil?:Point) {
    if(!low && walking && now-lastDust>.18){
      emit(vfx.dust,now,player.position)
      lastDust=now
    }
    for(const s of strokes){
      const t=(now-s.start)/s.duration
      s.image.visible=s.duration>0 && t>=0 && t<1
      if(!s.image.visible)continue
      const p=s.profile
      const lift=p===vfx.rise?32:p===vfx.cross?1:4
      s.image.setTexture(arcs.get(p)!).setPosition(s.x,s.y+(.3-t)*lift)
        .setScale(p.scale*(.32+.18*Math.sqrt(t)),p.scale*(.45-.2*t)).setRotation(s.angle+.19*t)
        .setAlpha(p.opacity*Math.min(1,(1-t)*1.7))
    }
    paint.clear()
    for(const s of pool){
      if(!s.duration)continue
      const t=(now-s.start)/s.duration
      const interrupted=s.socket && (s.skill?!casting:player.impactAt===null)
      if(interrupted || t>=1 || (s.profile.origin==='caster' && s.profile.shape==='ring' && !casting) || s.target?.alive===false){
        s.duration=0
        s.target=undefined
      }else if(t>=0){
        if(s.socket){
          s.x=player.position.x+(recoil?.x??0)+(origin?.x??0)
          s.y=player.position.y+(recoil?.y??0)+(origin?.y??-22)
          if(s.profile.origin==='launch')s.socket=false
        }
        draw(paint,s,t,low)
      }
    }
  }
  return {show,update,reduce(){low=true;pool.length=6},destroy(){paint.destroy();for(const s of strokes)s.image.destroy()}}
}

function draw(g:Phaser.GameObjects.Graphics,s:Slot,t:number,low:boolean){
  const p=s.profile
  const flight=p.origin==='launch'
  const alpha=p.opacity*(flight || p.shape==='charge'?1:1-t*t)
  let {x,y,angle}=s
  if(s.target){
    const end=s.target.position
    const dx=end.x-x,dy=end.y-(flight||p.origin==='body'?17:0)-y
    x+=dx*(flight?t:1)
    y+=dy*(flight?t:1)
    if(flight)angle=Math.atan2(dy,dx)+p.direction
  }
  g.save().translateCanvas(x,y).scaleCanvas(p.scale,p.scale).rotateCanvas(angle)
  g.fillStyle(p.color,alpha).lineStyle(2,p.color,alpha)
  switch(p.shape){
    case 'charge': {
      g.fillCircle(0,0,2+3*t)
      if(!low)for(let i=0;i<4;i++){
        const a=i*Math.PI/2+t*2,r=13-9*t
        g.fillCircle(r*Math.cos(a),r*Math.sin(a),1.5)
      }
      g.fillStyle(0xffffff,alpha).fillCircle(0,0,1+2*t)
      break
    }
    case 'burst': {
      const r=8+9*t
      for(let i=0;i<4;i++){
        g.fillTriangle(-3,0,3,0,0,-r).rotateCanvas(Math.PI/2)
      }
      g.fillStyle(0xfffceb,alpha).fillCircle(0,0,5-3*t)
      break
    }
    case 'ring':
      g.strokeEllipse(0,0,22+26*t,10+12*t)
      if(p===vfx.heal)g.fillRect(-2,-26,4,14).fillRect(-7,-21,14,4)
      break
    case 'shield':
      g.fillStyle(p.color,.24*alpha).fillTriangle(-13,-9,13,-9,0,15)
        .strokeTriangle(-13,-9,13,-9,0,15).lineBetween(-8,-4,8,-4)
      break
    case 'dust':g.fillCircle(-4,-5*t,2+2*t).fillCircle(3,-3*t,2);break
    case 'pellet':g.fillCircle(0,0,3).fillStyle(0xffffff,alpha).fillCircle(-1,-1,1);break
    case 'arrow':g.lineBetween(-13,0,6,0).fillTriangle(10,0,3,-4,3,4).fillTriangle(-8,0,-14,-4,-14,4);break
    case 'bullet':g.fillTriangle(-17,0,1,-2,1,2).fillStyle(0xfffeed,alpha).fillCircle(2,0,2);break
    case 'knife':g.fillTriangle(10,0,-3,-4,-3,4).lineBetween(-4,0,-10,0).lineBetween(-4,-5,-4,5);break
    case 'card':g.fillStyle(0xfff4da,alpha).fillRect(-5,-7,10,14).fillStyle(p.color,alpha)
      .fillTriangle(-4,0,0,-5,4,0).fillTriangle(-4,0,0,5,4,0);break
    case 'bolt':g.fillTriangle(-16,0,0,-4,0,4).fillCircle(0,0,5).fillStyle(0xffffff,alpha).fillCircle(0,0,3)
  }
  if(!low && p.particles){
    g.fillStyle(p.color,alpha)
    for(let i=0;i<p.particles;i++){
      const a=i*2*Math.PI/p.particles+.4
      const r=10+13*t
      const x=Math.cos(a)*r,y=Math.sin(a)*r-(p.shape==='ring'?23*t:0)
      if(p===vfx.heal){
        g.fillStyle(i%2?0xffffff:p.color,alpha*.75).fillCircle(x,-(8+32*t+i%3*5),2-t)
      }else particle(g,x,y)
    }
  }
  g.restore()
}

export function particle(g:Phaser.GameObjects.Graphics,x:number,y:number){
  g.fillTriangle(x-2,y,x+2,y,x,y-5)
}
