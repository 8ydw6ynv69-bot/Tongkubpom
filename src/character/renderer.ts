import { gear,type Loadout } from '../simulation/equipment.ts'
import Phaser from 'phaser'
import { Appearance, canRender, usableFrame, validManifest, type Facing,
  type Manifest, type State } from './manifest.ts'
import { Pose, standard, type Quality } from './pose.ts'

export function queueAtlas(scene: Phaser.Scene, manifest: Manifest) {
  if (validManifest(manifest) && !scene.textures.exists(manifest.atlas.key)) {
    scene.load.image(manifest.atlas.key, manifest.atlas.url, { responseType: 'blob', timeout: 4500 })
  }
}

export function createCharacter(scene: Phaser.Scene, m: Manifest) {
  if (!validManifest(m) || !scene.textures.exists(m.atlas.key)) return null
  const texture = scene.textures.get(m.atlas.key)
  const source = texture.getSourceImage()
  if (!canRender(m,source.width,source.height)) return null
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR)
  for (const [id, rect] of Object.entries(m.atlas.parts)) {
    if (usableFrame(m,id) && !texture.has(id)) texture.add(id,0,rect[0]!,rect[1]!,rect[2]!,rect[3]!)
  }
  return new Character(scene,m)
}

class Character {
  readonly root: Phaser.GameObjects.Container
  readonly pose: Pose
  readonly quality: Quality = { ...standard }
  private images = new Map<string,Phaser.GameObjects.Image>()
  readonly appearance: Appearance
  private manifest: Manifest
  private stack: string[] = []
  private scales=visualScales({})

  equip(worn:Loadout) {
    this.scales=visualScales(worn)
    this.appearance.dirty=true
  }

  constructor(scene: Phaser.Scene, m: Manifest) {
    this.manifest = m
    this.appearance = new Appearance(m)
    this.root = scene.add.container().setScale(m.scale)
    this.pose = new Pose(m)
    for (const name of Object.keys(m.parts)) {
      const image = new Phaser.GameObjects.Image(scene,0,0,m.atlas.key)
      this.images.set(name,image)
      this.root.add(image)
    }
    this.update('S','idle',0)
  }

  update(facing: Facing, state: State, delta: number) {
    const turned = facing !== this.pose.facing
    if (!this.pose.advance(facing,state,delta,this.quality,this.appearance.dirty)) return
    const m = this.manifest
    const order = m.clips[state].order[facing]
    const refresh = turned || this.appearance.dirty || this.stack !== order
    this.appearance.dirty = false
    this.stack = order
    let index = 0
    for (const key of order) {
      const image = this.images.get(key)
      if (!image) continue
      const part = m.parts[key]!
      if (refresh) {
        this.root.moveTo(image,index++)
        const frame = this.appearance.frame(key,this.pose.view)
        image.visible = !!frame &&
          (part.layer !== 'shadow' || this.quality.shadow) && (part.layer !== 'aura' || this.quality.effects)
        if (frame) {
          const rect = m.atlas.parts[frame]!
          image.setFrame(frame).setDisplayOrigin(rect[4]!,rect[5]!)
        }
      }
      if (!image.visible) continue
      const t = this.pose.points[part.joint]
      image.setPosition(m.foot[0]-m.origin[0]+t.x+(part.offset?.[0] ?? 0),
        m.foot[1]-m.origin[1]+t.y+(part.offset?.[1] ?? 0))
      const scale=(this.scales.get(key)??1)/m.atlas.density
      image.setRotation(t.angle).setScale(t.sx*scale,t.sy*scale)
    }
  }
}

function visualScales(worn:Loadout){
  const scales=new Map<string,number>()
  for(const item of Object.values(worn)){
    const visual=gear[item.id]?.visual
    if(visual)scales.set(visual.part,visual.scale)
  }
  return scales
}

// Draw only when the bag is inspected. Reuse the same idle pose, atlas and part anchors.
export function portrait(scene:Phaser.Scene,m:Manifest,canvas:HTMLCanvasElement,worn:Loadout){
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  ctx.clearRect(0,0,canvas.width,canvas.height)
  if(!scene.textures.exists(m.atlas.key)){
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(scene.textures.get(m.fallback).getSourceImage() as HTMLCanvasElement,48,-30,160,288)
    return
  }
  const source=scene.textures.get(m.atlas.key).getSourceImage() as HTMLImageElement
  const pose=new Pose(m), appearance=new Appearance(m), scales=visualScales(worn)
  for(const key of m.clips.idle.order.S){
    const part=m.parts[key]!
    const frame=appearance.frame(key,pose.view)
    if(!frame || part.layer==='aura')continue
    const [x,y,w,h,ox,oy]=m.atlas.parts[frame]!
    const t=pose.points[part.joint]
    const scale=(scales.get(key)??1)/m.atlas.density
    ctx.save()
    ctx.translate(m.foot[0]+t.x+(part.offset?.[0]??0),m.foot[1]+t.y+(part.offset?.[1]??0))
    ctx.rotate(t.angle)
    ctx.scale(t.sx*scale,t.sy*scale)
    ctx.drawImage(source,x!,y!,w!,h!,-ox!,-oy!,w!,h!)
    ctx.restore()
  }
}
