import type Phaser from 'phaser'
import type { Actor } from '../simulation/entities.ts'
import type { Point } from '../simulation/movement.ts'
import type { Visual } from './monsterAssets.ts'

export function motionHeight(style:Visual['pack']['motion'],moving:boolean,phase:number){
  switch(style){
    case 'bounce': return moving?6*Math.abs(Math.sin(phase*6)):0
    case 'fly': return 3*Math.sin(phase*5)
    case 'hover': return 2*Math.sin(phase*3)
    case 'crawl': return 0
    case 'walk': return moving?Math.abs(Math.sin(phase*9)):0
  }
}

// Cosmetic socket for future projectile VFX. Sample the rendered attack pose.
export function releasePoint(visual:Visual,dir:Actor['facing'],at:Point){
  const {release,flip}=visual.attack[dir]
  if(!release)return
  const {foot,scale}=visual.pack
  return {x:at.x+(release[0]-foot[0])*scale*(flip?-1:1),y:at.y+(release[1]-foot[1])*scale}
}

export function monsterPose(){
  return {hit:-Infinity,impact:-Infinity,death:-Infinity}
}

export function pose(image:Phaser.GameObjects.Image,visual:Visual,u:Actor,
  clock:ReturnType<typeof monsterPose>,now:number,phase:number,low:boolean,recoil:Point){
  const {pack}=visual
  const dir=u.facing
  const moving=u.state==='chase'||u.state==='wander'||u.state==='return'
  let row=(moving?visual.move:visual.idle)[dir]
  let index=Math.floor(phase*row.fps)%row.frames.length
  if(!u.alive){
    row=visual.death[dir]
    index=Math.floor((now-clock.death)*row.fps)
    if(index>=row.frames.length)return false
  }else{
    if(u.impactAt!==null)clock.impact=u.impactAt
    else if(now<clock.impact)clock.impact=-Infinity // interrupted windup
    const attack=visual.attack[dir]
    const age=now-clock.impact
    const frame=age<0?Math.floor(pack.attack.contact*(1+age/u.stats.impact)):
      pack.attack.contact+Math.floor(age*attack.fps)
    if(frame<attack.frames.length){
      row=attack
      index=Math.max(0,frame)
    }
  }
  const hitAge=now-clock.hit
  if(u.alive && visual.hit && hitAge>=0){
    const hit=visual.hit[dir]
    const frame=Math.floor(hitAge*hit.fps)
    if(frame<hit.frames.length){row=hit;index=frame}
  }
  const {key,name}=row.frames[index]!
  const changed=image.texture.key!==key || image.frame.name!==name
  if(changed)image.setTexture(key,name)
  if(changed || image.flipX!==row.flip){
    const [fx,fy]=pack.foot
    image.setFlipX(row.flip).setOrigin(row.flip?1-fx/pack.size:fx/pack.size,fy/pack.size)
  }
  const height=(pack.lift??0)+(low||!u.alive?0:motionHeight(pack.motion,moving,phase))
  let bounce=0,stretch=0
  if(pack.id==='greenleaf_slime' && u.alive && !low){
    if(row===visual.idle[dir])bounce=2.3*Math.max(0,Math.sin(phase*4))**2
    stretch=hitAge<.16 ? -.18*Math.sin(Math.PI*hitAge/.16)
      : moving ? .08*Math.sin(phase*12) : .04*Math.sin(phase*4)+bounce*.02
  }
  image.setScale(pack.scale*(1-stretch),pack.scale*(1+stretch))
    .setPosition(u.position.x+recoil.x,u.position.y+recoil.y-height-bounce)
  return true
}
