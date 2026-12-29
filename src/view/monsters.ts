import type Phaser from 'phaser'
import { monsters,type Species } from '../simulation/entities.ts'

// Original vector miniatures, painted just once per species at 3x density.
export function monsterTexture(scene: Phaser.Scene, kind: Species) {
  if (scene.textures.exists(kind)) return
  const texture = scene.textures.createCanvas(kind,168,168)!
  const c = texture.getContext()
  c.scale(3,3)
  c.translate(28,50)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const ink = '#32273c'
  const white = '#fff8dc'
  function fill(path: Path2D, color: string | CanvasGradient, border: number) {
    if (border) {
      c.lineWidth = border
      c.strokeStyle = ink
      c.stroke(path)
    }
    c.fillStyle = color
    c.fill(path)
  }
  function shape(d: string, color: string | CanvasGradient, border=2.7) {
    fill(new Path2D(d),color,border)
  }
  function oval(x:number,y:number,w:number,h:number,color:string|CanvasGradient,border=0) {
    const p = new Path2D()
    p.ellipse(x,y,w,h,0,0,Math.PI*2)
    fill(p,color,border)
  }
  function tint(top:string, base:string, low:string) {
    const g = c.createLinearGradient(0,-27,0,-1)
    g.addColorStop(0,top)
    g.addColorStop(.68,base)
    g.addColorStop(1,low)
    return g
  }
  function eyes(y:number,x:number) {
    for (const side of [-1,1]) {
      oval(side*x,y,1.85,2.9,ink)
      oval(side*x+.45,y-1,.74,.95,'#fff')
      oval(side*(x+2),y+3,2.3,1,'#ff8978')
    }
  }
  if(kind==='greenleaf_slime'){
    oval(0,-31,6,5,'#ec4444',2)
    oval(0,-15,15,15,white,2)
    oval(5,-19,2,3,ink)
    shape('M11 -17 L19 -14 L11 -12Z','#ffb733',1)
    oval(-8,-12,6,4,'#ffe6c5',1)
  } else if (monsters[kind].shape === 'greenleaf_slime') {
    shape('M-1 -22 Q-10 -23 -11 -32 Q0 -32 1 -25 Q4 -36 13 -34 Q10 -23 1 -22Z','#387e42')
    shape('M0 -24 Q-6 -30 -10 -31 Q-2 -33 0 -24 M2 -25 Q5 -34 12 -33Z','#cbef54',0)
    shape('M0 -25 C10 -25 19 -15 18 -7 C17 4 -17 4 -18 -7 C-19 -15 -10 -25 0 -25Z',
      tint('#dcff6c','#69e76b','#11a578'),3.3)
    oval(-7,-19,4,2,'#f7ffbf')
    oval(-12,-16,1.3,1.1,'#fff')
    eyes(-11,6)
    shape('M-2 -9 Q0 -8 2 -9 Q0 -3 -2 -9','#f16067',1.9)
    oval(12,-7,1.4,1.3,'#aaff96')
  } else if (monsters[kind].shape === 'horn_rabbit') {
    const fur=tint('#fffde9','#ffe6c5','#bb7967')
    oval(-14,-9,6,6,white,2.8)
    oval(-3,-9,12,9,fur,3)
    for (const side of [-1,1]) {
      c.save()
      c.scale(side,1)
      shape('M4 -21 Q3 -45 12 -44 Q20 -40 9 -20Z',white)
      shape('M6 -24 Q8 -41 12 -41 Q15 -37 8 -24Z','#fb9d98',0)
      oval(7,-2,4,2.7,white,2)
      c.restore()
    }
    shape('M-13 -17 C-13 -33 12 -34 13 -18 Q18 -7 0 -6 Q-16 -7 -13 -17',fur)
    shape('M-3 -25 L1 -38 L4 -25 Q1 -22 -3 -25','#ee9a2e')
    shape('M-2 -25 L1 -36 L1 -25Z','#fff9ad',0)
    eyes(-17,6)
    shape('M-1.4 -14 L1.4 -14 L0 -12Z','#e4746b',1)
    shape('M-7 -8 L-3 -6 L-9 -2 L-12 -6Z','#1d9472',1.8)
  } else {
    const coat=tint('#a4b7e2','#5c72aa','#393766')
    shape('M-9 -5 Q-25 -4 -25 -25 Q-21 -21 -14 -20 Q-5 -17 -9 -5',coat)
    shape('M-24 -22 L-15 -19 L-20 -17 L-16 -14 L-21 -14Z',white,0)
    oval(-3,-12,14,10,coat,3)
    for (const side of [-1,1]) {
      c.save()
      c.scale(side,1)
      oval(9,-4,4,4.5,coat,2.5)
      oval(9,-2,3.5,1.9,white)
      c.restore()
    }
    c.translate(5,0)
    shape('M-14 -21 L-15 -37 L-5 -30 L5 -30 L15 -37 L14 -21 L18 -15 L13 -15 L16 -11 L0 -5 L-16 -11 L-13 -15 L-18 -15Z',coat,3.5)
    for(const side of [-1,1]) {
      c.save()
      c.scale(side,1)
      shape('M12 -25 L13 -33 L7 -28Z','#eb9383',1.5)
      shape('M0 -16 L6 -16 L14 -19 L10 -15 L14 -13 L0 -6Z',white,0)
      shape('M2 -19 L11 -23 Q7 -11 2 -19','#ffc550',2)
      oval(6,-19,1,1.8,ink)
      c.restore()
    }
    shape('M-3 -14 Q0 -16 3 -14 L0 -11Z',ink,0)
    shape('M0 -28 L2 -25 L0 -21 L-2 -25Z','#d1ffff',0)
  }
  texture.refresh()
}
