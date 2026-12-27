import Phaser from 'phaser'
import { direction, move, type Point } from '../simulation/movement.ts'
import { spawn, town, type Kind } from '../simulation/town.ts'
import { Pixels } from './pixels.ts'
import { paintGround } from './ground.ts'
import { frames, paintProp } from './props.ts'
import { paintHero } from './hero.ts'

export class TownScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Image
  private position = spawn
  private facingBack = false
  private walkingTime = 0
  private scenery: Phaser.GameObjects.Image[] = []

  constructor(private readInput: () => Point) {
    super('silverhaven')
  }

  private texture(key: string, width: number, height: number, paint: (p: Pixels) => void, anchor = height / 2) {
    const texture = this.textures.createCanvas(key, width, height)!
    const ctx = texture.getContext()
    ctx.translate(width/2, anchor)
    paint(new Pixels(ctx))
    texture.refresh()
    return texture.canvas
  }

  private propTexture(kind: Kind) {
    const [width, above, below] = frames[kind]
    return this.texture(kind, width, above + below, p => paintProp(p, kind), above)
  }

  create() {
    const tree = this.propTexture('tree')
    this.texture('square', 1320, 960, p => {
      paintGround(p)
      for (const { x, y, base } of town.props) {
        p.oval(x+4, y+3, base.width/2+5, base.height/2+3, '#35243547')
      }
      // Stamp the forest outside the walkable boundary from the same tree texture.
      for (let y=-400; y<=480; y+=44) for (let x=-620; x<=620; x+=48) {
        if (Math.abs(x)<479 && y>=-279 && y<390) continue
        p.ctx.drawImage(tree, x-tree.width/2+p.random(10), y-frames.tree[1]+p.random(8))
      }
    })
    this.add.image(0,0,'square').setDepth(-1000)
    for (const { x, y, kind } of town.props) {
      if (!this.textures.exists(kind)) this.propTexture(kind)
      const image = this.add.image(x,y,kind).setDepth(y)
      image.setDisplayOrigin(image.width / 2, frames[kind][1])
      this.scenery.push(image)
    }

    const fountain = town.props.find(prop => prop.kind === 'fountain')!
    this.texture('glint', 12, 12, p => {
      p.diamond(0,0,4,1,'#ffffff')
      p.diamond(0,0,1,5,'#ffffff')
    })
    const sparkles = [[-17,-55], [12,-69], [34,-7], [-32,-10]] as const
    for (const [i, [x, y]] of sparkles.entries()) {
      const glint = this.add.image(fountain.x+x,fountain.y+y,'glint')
        .setDepth(fountain.y+1).setScale(0)
      this.tweens.add({ targets: glint, scale: 1, duration: 430, delay: i*310,
        yoyo: true, repeat: -1, repeatDelay: 980 })
    }
    for (const back of [false,true]) for (const step of [-1,0,1]) {
      this.texture(`hero-${back}-${step}`, 40, 72, p => {
        p.oval(0,0,12,4,'#351d3566')
        paintHero(p, back, step)
      })
    }
    this.player = this.add.image(spawn.x,spawn.y,'hero-false-0').setDepth(spawn.y)
    const b = town.bounds
    this.cameras.main.setBounds(b.x-180,b.y-144,b.width+360,b.height+288)
      .startFollow(this.player,true,1,1,0,14)
  }

  update(_time: number, delta: number) {
    const input = this.readInput()
    const next = move(this.position, input, delta/1000, town)
    const walking = next.x !== this.position.x || next.y !== this.position.y
    this.position = next
    if (input.x || input.y) {
      const facing = direction(input)
      this.facingBack = facing.y < 0
      if (facing.x) this.player.flipX = facing.x < 0
    }
    this.walkingTime = walking ? this.walkingTime + delta : 0
    const step = [0,1,0,-1][Math.floor(this.walkingTime / 100) % 4]
    const frame = `hero-${this.facingBack}-${step}`
    if (this.player.texture.key !== frame) this.player.setTexture(frame)
    if (!walking) return
    this.player.setPosition(Math.round(next.x), Math.round(next.y))
    if (next.y !== this.player.depth) this.player.setDepth(next.y)

    // Reveal the character under tall scenery without changing collision geometry.
    for (const image of this.scenery) {
      const dy = image.y - next.y
      const overlaps = dy > 0 && dy < image.displayOriginY &&
        Math.abs(image.x - next.x) < image.width / 2 + 6
      image.alpha = overlaps ? 0.38 : 1
    }
  }
}
