import { directions, joints, type Facing, type Joint, type Manifest, type State } from './manifest.ts'

export { facingFor } from '../simulation/facing.ts'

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
  swing = 0
  private reach = 0
  private raise = 0
  private follow = 0

  // The simulation supplies the normalized windup and recovery. No impact
  // callback or frame counter is needed to animate a missed or landed stroke.
  stroke(animation:string, windup:number, recovery:number) {
    const extend = Math.sin(windup*Math.PI/2)*Math.cos(recovery*Math.PI/2)
    const coil = Math.sin(windup*Math.PI)
    this.reach = this.raise = this.follow = 0
    if (animation==='sweep') {
      this.reach = extend*21
      this.follow = extend*6
      this.swing = .96*coil+.30*extend
    } else if (animation==='cross') {
      const cut = Math.sin(recovery*Math.PI)
      this.reach = extend*16
      this.follow = extend*4
      this.swing = coil+.75*extend-.98*cut
      this.raise = 14*cut
    } else if (animation==='rise') {
      this.raise = 23*extend-18*coil
      this.follow = 4*extend-3*coil
      this.swing = 1.18*extend-.37*coil
    } else this.swing = coil
  }
  frame = 0
  view = 0
  private phase = 0
  private blend = 0
  private stride = 0
  private bob = 0
  get idleLift() { return this.bob }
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
    const lean = horizontal * (2 + Math.abs(this.stride)*2 + this.follow)
    const chest = -122-this.bob-this.raise*.22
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
    const swing = right ? this.swing : 0
    const handX = lean + across*40 + dx*(10-stride*20+swing*24+(right?this.reach:0))
    const handY = chest + 48 + depth*9 - stride*dy*8 - Math.abs(stride)*3 - swing*32 - (right?this.raise:0)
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
      this.set('blade',handX,handY,angle+stride*.11+Math.sign(angle)*swing*1.45,1,Math.abs(dx)>.5 ? .87 : 1)
    } else this.set('guard',handX,handY,-dy*.14,1-Math.abs(dx)*.16)
    const reach = Math.abs(dy)*.52+.48
    const sign = Math.abs(dy)<.1 ? -Math.sign(dx) : Math.sign(across)
    this.set(right?'wingR':'wingL',across*9-dx*15,chest+10+depth*12,
      sign*(.16+this.flap*.11*quality.wingMotion),sign*reach,depth<0?.87:1)
  }
}
