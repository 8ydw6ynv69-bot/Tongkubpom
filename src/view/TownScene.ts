import Phaser from 'phaser'
import { controls } from '../controls.ts'
import { clampZoom, minZoom, maxZoom, createAutosave, type Settings } from '../persistence.ts'
import { createWalker } from '../simulation/navigation.ts'
import type { Point } from '../simulation/movement.ts'
import { town, type Kind } from '../simulation/town.ts'
import { Pixels } from './pixels.ts'
import { paintGround } from './ground.ts'
import { frames, paintProp } from './props.ts'
import { paintHero } from './hero.ts'

const walkCycle = [0, 1, 0, -1]

export class TownScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Image
  private walker: ReturnType<typeof createWalker>
  private save: ReturnType<typeof createAutosave>
  private readInput!: () => Point
  private marker!: Phaser.GameObjects.Image
  private debug = new URLSearchParams(location.search).get('debug') === '1' ? document.querySelector('#debug') : null
  private lastDebug = 0
  private facingBack = false
  private walkingTime = 0
  private scenery: Phaser.GameObjects.Image[] = []

  constructor(private settings: Settings) {
    super('silverhaven')
    this.walker = createWalker(town, settings.saved.position)
    this.save = createAutosave(settings.write)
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
    const { x, y } = this.walker.position
    this.player = this.add.image(x, y, 'hero-false-0').setDepth(y)
    this.placePlayer(this.walker.position)
    const b = town.bounds
    const camera = this.cameras.main
    camera.setBounds(b.x-180, b.y-144, b.width+360, b.height+288)
      .setZoom(this.settings.saved.zoom).startFollow(this.player, false, 1, 1, 0, 14)
    this.scale.on('resize', () => camera.centerOn(this.player.x, this.player.y - 14))

    this.texture('destination', 32, 24, p => {
      p.oval(0, 0, 12, 6, '#193749bb')
      p.oval(0, 0, 11, 5, '#fff2a6')
      p.ctx.globalCompositeOperation = 'destination-out'
      p.oval(0, 0, 9, 4, '#fff')
      p.ctx.globalCompositeOperation = 'source-over'
      p.diamond(0, 0, 4, 3, '#18314b')
      p.diamond(0, 0, 3, 2, '#7fffff')
    })
    this.marker = this.add.image(0, 0, 'destination').setDepth(500).setVisible(false)
    const scale = document.querySelector<HTMLButtonElement>('#scale')!
    const closer = document.querySelector<HTMLButtonElement>('#closer')!
    const farther = document.querySelector<HTMLButtonElement>('#farther')!
    function showZoom() {
      scale.textContent = Math.round(camera.zoom * 100) + '%'
      closer.disabled = camera.zoom >= maxZoom
      farther.disabled = camera.zoom <= minZoom
    }
    showZoom()
    let zoomTimer: ReturnType<typeof setTimeout> | undefined
    this.readInput = controls(this.game.canvas, {
      cancel: this.walker.cancel,
      interrupt: () => {
        this.walker.cancel()
        this.save.flush()
      },
      tap: (screenX, screenY) => {
        const point = camera.getWorldPoint(screenX, screenY)
        const goal = { x: point.x, y: point.y }
        if (this.walker.select(goal)) {
          this.marker.setPosition(goal.x, goal.y).setVisible(true)
        } else {
          this.marker.setVisible(false)
          const cross = this.add.text(goal.x, goal.y, '×', {
            font: 'bold 20px sans-serif', color: '#ff9b79', stroke: '#422132', strokeThickness: 3,
          }).setOrigin(0.5).setDepth(500)
          this.tweens.add({ targets: cross, alpha: 0, duration: 480, onComplete: () => cross.destroy() })
        }
      },
      zoom: factor => {
        const zoom = factor === 0 ? 1 : clampZoom(camera.zoom * factor)
        if (zoom === camera.zoom) return
        camera.setZoom(zoom)
        showZoom()
        this.save.changed(this.walker.position, zoom)
        clearTimeout(zoomTimer)
        zoomTimer = setTimeout(this.save.flush, 300)
      },
    })
    if (this.debug) this.debug.removeAttribute('hidden')
  }

  update(time: number, delta: number) {
    if (document.hidden) return
    const camera = this.cameras.main
    camera.setLerp(1 - Math.exp(-delta / 95))
    const before = this.walker.position
    const input = this.readInput()
    this.walker.update(input, delta / 1000)
    const next = this.walker.position
    const dx = next.x - before.x, dy = next.y - before.y
    const walking = dx !== 0 || dy !== 0
    if (!this.walker.destination) this.marker.visible = false
    if (walking) {
      this.facingBack = dy < -Math.abs(dx) * 0.414
      if (dx) this.player.flipX = dx < 0
      this.placePlayer(next)
      this.save.changed(next, camera.zoom)
    } else if (this.walkingTime) {
      this.save.flush()
    }
    if (walking || this.walkingTime) {
      this.walkingTime = walking ? this.walkingTime + delta : 0
      const step = walkCycle[Math.floor(this.walkingTime / 100) % walkCycle.length]
      const frame = `hero-${this.facingBack}-${step}`
      if (this.player.texture.key !== frame) this.player.setTexture(frame)
    }
    if (this.debug && time - this.lastDebug >= 300) {
      this.lastDebug = time
      this.debug.textContent = `${Math.round(this.game.loop.actualFps)} FPS · ${next.x.toFixed(1)}, ${next.y.toFixed(1)}`
    }
  }

  private placePlayer(next: Point) {
    this.player.setPosition(next.x, next.y)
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
