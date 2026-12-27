import { directions, joints, type Facing, type Joint, type Manifest, type State } from './manifest.ts'

export function facingFor(dx: number, dy: number, previous: Facing): Facing {
  if (!dx && !dy) return previous
  return directions[(Math.round(Math.atan2(dx,dy) * 4 / Math.PI) + 8) % 8]!
}

export interface Transform { x: number; y: number; angle: number; sx: number; sy: number }
export interface Quality {
  hz: number
  wingMotion: number
  shadow: boolean
  effects: boolean
}
export const standard: Quality = { hz: 30, wingMotion: 1, shadow: true, effects: false }

// All values are in the same unscaled local space, measured up from the feet.
const bladeAngles = [0.82,0.62,-0.89,-1.13,-0.82,-0.65,0.89,1.13]

export class Pose {
  readonly points = {} as Record<Joint,Transform>
  facing: Facing = 'S'
  state: State = 'idle'
  frame = 0
  view = 0
  private phase = 0
  private blend = 0
  private stride = 0
  private bob = 0
  private flap = 0
  private lift = 0
  private elapsed = 0
  private manifest: Manifest

  constructor(manifest: Manifest) {
    this.manifest = manifest
    for (const key of joints) this.points[key] = { x:0, y:0, angle:0, sx:1, sy:1 }
    this.advance('S','idle',0,standard,true)
  }

  advance(facing: Facing, state: State, ms: number, quality: Quality, force=false) {
    const changed = this.facing !== facing || this.state !== state
    if (state !== this.state) {
      this.phase = 0
      this.blend = 100
    }
    this.facing = facing
    this.state = state
    const clip = this.manifest.clips[state]
    this.phase = (this.phase + Math.min(ms,100)/clip.frameMs) % clip.frames.length
    this.elapsed += ms
    const period = 1000 / quality.hz
    if (!force && !changed && this.elapsed < period) return false
    const mix = this.blend > 0 ? Math.min(1,this.elapsed/this.blend) : 1
    this.blend = Math.max(0,this.blend-this.elapsed)
    this.elapsed %= period
    this.frame = Math.floor(this.phase)
    const a = clip.frames[this.frame]!
    const b = clip.frames[(this.frame+1)%clip.frames.length]!
    const t = this.phase-this.frame
    this.stride += (a.stride+(b.stride-a.stride)*t-this.stride)*mix
    this.bob += (a.bob+(b.bob-a.bob)*t-this.bob)*mix
    this.flap += (a.flap+(b.flap-a.flap)*t-this.flap)*mix
    const lift = state === 'walk' ? 10*Math.cos(this.phase*Math.PI/4) : 0
    this.lift += (lift-this.lift)*mix
    this.solve(quality)
    return true
  }

  private set(key: Joint, x: number, y: number, angle=0, sx=1, sy=1) {
    const p = this.points[key]
    p.x=x; p.y=y; p.angle=angle; p.sx=sx; p.sy=sy
  }

  private solve(quality: Quality) {
    const i = directions.indexOf(this.facing)
    this.view = Math.min(i,8-i)
    const horizontal = Math.sin(i*Math.PI/4)
    const forward = Math.cos(i*Math.PI/4)
    const mirror = i>4 ? -1 : 1
    const breadth = Math.abs(horizontal)
    const lean = horizontal * (2 + Math.abs(this.stride)*2)
    const chest = -122-this.bob
    const width = (1 - breadth*.23)*mirror
    this.set('foot',0,0,0,1-this.bob*.018)
    this.set('chest',lean,chest,0,width)
    this.set('neck',lean,chest-9,0,width)
    this.set('head',lean*1.3,chest-44,0,mirror)
    this.set('cape',-horizontal*15,chest-9,mirror*0.42+this.flap*.09,-mirror)
    this.limb(-1,horizontal,forward,lean,chest,quality)
    this.limb(1,horizontal,forward,lean,chest,quality)
  }

  private limb(side: number, dx: number, dy: number, lean: number, chest: number, quality: Quality) {
    const right = side === -1
    const stride = side*this.stride
    const across = side*dy, depth = -side*dx
    const lift = Math.max(0,side*this.lift)
    const hip = across*12
    const knee = across*15 + (stride*18 + lift*.6)*dx
    const bootX = across*16 + stride*24*dx
    const bootY = -36 + depth*4 + stride*dy*9 - lift
    const hipY = -66-this.bob+depth*3
    this.set(right?'hipR':'hipL',hip,hipY,Math.atan2(hip-knee,bootY-hipY),1,
      Math.hypot(knee-hip,bootY-hipY)/28)
    this.set(right?'kneeR':'kneeL',knee,bootY,Math.atan2(knee-bootX,36),dx<0?-1:1)
    const x = lean + across*25
    const y = chest + depth*7
    const handX = lean + across*40 + dx*(10-stride*20)
    const handY = chest + 48 + depth*9 - stride*dy*8 - Math.abs(stride)*3
    const elbowX = (handX+x)/2 - dx*6
    const elbowY = (handY+y)/2
    this.set(right?'shoulderR':'shoulderL',x,y,Math.atan2(x-elbowX,elbowY-y),1,
      Math.hypot(elbowX-x,elbowY-y)/25)
    this.set(right?'elbowR':'elbowL',elbowX,elbowY,Math.atan2(elbowX-handX,handY-elbowY),1,
      Math.hypot(handX-elbowX,handY-elbowY)/23)
    this.set(right?'handR':'handL',handX,handY)
    // The blade and buckler have different sockets. Never mirror the assembled character.
    if (right) {
      const angle = bladeAngles[directions.indexOf(this.facing)]!
      this.set('blade',handX,handY,angle+stride*.11,1,Math.abs(dx)>.5 ? .87 : 1)
    } else this.set('guard',handX,handY,-dy*.14,1-Math.abs(dx)*.16)
    const reach = Math.abs(dy)*.52+.48
    const sign = Math.abs(dy)<.1 ? -Math.sign(dx) : Math.sign(across)
    this.set(right?'wingR':'wingL',across*9-dx*15,chest+10+depth*12,
      sign*(.16+this.flap*.11*quality.wingMotion),sign*reach,depth<0?.87:1)
  }
}
