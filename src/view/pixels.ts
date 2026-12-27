// Small, original pixel placeholders. Paint once at world resolution and reuse as textures.
export class Pixels {
  constructor(readonly ctx: CanvasRenderingContext2D, private seed = 1) {}

  random(n: number) {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return Math.floor(n * this.seed / 4294967296)
  }

  rect(x: number, y: number, w: number, h: number, color: string) {
    this.ctx.fillStyle = color
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  oval(x: number, y: number, rx: number, ry: number, color: string) {
    for (let j = -ry; j <= ry; j++) {
      const span = Math.round(rx * Math.sqrt(1 - j*j / ((ry + 0.3) ** 2)))
      this.rect(x - span, y + j, span * 2 + 1, 1, color)
    }
  }

  line(x: number, y: number, endX: number, endY: number, color: string, size = 1) {
    const steps = Math.max(1, Math.abs(endX - x), Math.abs(endY - y))
    for (let i = 0; i <= steps; i++) {
      this.rect(x + (endX - x)*i/steps, y + (endY - y)*i/steps, size, size, color)
    }
  }

  diamond(x: number, y: number, w: number, h: number, color: string) {
    for (let j = -h; j <= h; j++) {
      const half = Math.round(w * (1 - Math.abs(j) / h))
      this.rect(x - half, y + j, 2 * half + 1, 1, color)
    }
  }
}
