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
      image.setRotation(t.angle).setScale(t.sx/m.atlas.density,t.sy/m.atlas.density)
    }
  }
}
