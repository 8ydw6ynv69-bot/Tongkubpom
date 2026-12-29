import { town } from '../simulation/town.ts'
import { Pixels } from './pixels.ts'

function meadow(p: Pixels) {
  p.rect(-700, -500, 1400, 1000, '#82bb56')
  for (let i = 0; i < 6700; i++) {
    const x = p.random(1240)-620, y = p.random(920)-460
    p.oval(x, y, 5+p.random(23), 3+p.random(9), p.random(2) ? '#92c55366' : '#59a35c50')
  }
  for (let i = 0; i < 23000; i++) {
    const x = p.random(1200)-600, y = p.random(880)-440
    const c = p.random(2) ? '#589849' : '#b6d961'
    p.rect(x, y, 3, 1, c)
    p.rect(x-1, y-1, 1, 1, c)
    p.rect(x+2, y-2, 1, 2, c)
    if (!p.random(20)) {
      const petal = ['#fff4ba','#ffbe3a','#fffefa','#ffa096'][p.random(4)]!
      for (let j = 0; j < 4; j++) {
        const dx = x+p.random(16), dy = y+p.random(10)
        p.rect(dx, dy, 2, 4, '#4a8745')
        p.rect(dx-1, dy, 4, 1, petal)
        p.rect(dx, dy-1, 2, 3, petal)
        p.rect(dx, dy, 1, 1, '#ffad31')
      }
    }
  }
}

function paved(x: number, y: number) {
  return Math.abs(x) < 47 || Math.abs(y-12) < 34 ||
    (Math.abs(x) < 219 && y < 12 && y > -64 && Math.abs(x) > 146) ||
    Math.hypot(x, (y+25)*1.32) < 104 ||
    Math.hypot(x, (y+59)*1.45) < 107 ||
    (Math.abs(x) > 269 && Math.abs(x) < 310 && y >= 0)
}

export function paintGround(p: Pixels) {
  meadow(p)
  // Staggered stones, with loose pavers scattered along the shoulders.
  for (let y = -280; y < 310; y += 8) {
    for (let x = -465 + p.random(14); x < 458;) {
      const w = 12+p.random(10)
      const onRoad = paved(x+w/2, y+4)
      if (onRoad || (!p.random(3) && paved(x+p.random(44)-14, y+p.random(36)-14))) {
        const color = ['#e9c688','#edcf97','#f3d69f','#f2d399','#f5dba4','#edcf97'][p.random(6)]!
        const h = onRoad ? 8 : 5
        if (onRoad) p.rect(x, y, w, h, '#d5ad7a')
        p.rect(x+1, y, w-3, h-1, color)
        p.rect(x, y+1, w-1, h-3, color)
        p.rect(x+2, y, w-5, 1, '#ffe6b2')
        p.rect(x+3+p.random(5), y+2, 2, 1, '#fff0c37a')
        p.rect(x+w-5, y+h-3, 2, 1, '#c492653d')
      }
      x += w
    }
  }
  // Stone mosaic around the fountain.
  for (const [r,c] of [[87,'#b68b68'],[85,'#ffebba'],[82,'#c69a6a'],[76,'#ffeab3'],[73,'#bd936a']] as const) {
    for (let i=0; i<720; i++) {
      const a = i*Math.PI/360
      p.rect(r*Math.sin(a), -59+r*0.62*Math.cos(a), 2, 2, c)
    }
  }
  for (let i=0; i<36; i++) {
    const a = i*Math.PI/18
    p.diamond(79*Math.sin(a)+1, -58+49*Math.cos(a), 5, 3, i%3 ? '#ffe7b4' : '#9b7158')
  }
  const b = town.bounds
  for (let x=b.x-12; x<=456; x+=24) for (const y of [b.y-6, b.y+b.height+9]) {
    p.rect(x, y-11, 24, 16, '#524d53')
    p.rect(x, y-9, 23, 12, '#988988')
    p.rect(x, y-11, 23, 7, '#e3d5b8')
    p.rect(x, y-11, 23, 2, '#fff2ce')
  }
  for (const x of [b.x-14, b.x+b.width]) for (let y=b.y-16; y<322; y+=16) {
    p.rect(x, y, 14, 16, '#544f58')
    p.rect(x+1, y, 12, 15, '#cbbda5')
    p.rect(x+1, y, 12, 2, '#fff2ce')
  }
}

export function paintMeadow(p: Pixels) {
  meadow(p)
  // A worn east-west trail with two narrow branches through the groves.
  function dust(x: number, y: number, w: number) {
    p.oval(x,y,w,Math.ceil(w*.58),'#e7c782')
  }
  const bend = (x:number) => 12+Math.sin((x+390)/72)*16
  for (let i=-260;i<300;i+=4) dust(66+54*Math.sin(i/67),i,18+p.random(5))
  for (let x=-449;x<453;x+=4) dust(x,bend(x),30+p.random(6))
  for (let i=0;i<1400;i++) {
    const x=p.random(888)-444, y=bend(x)+p.random(38)-19
    p.rect(x,y,2+p.random(6),1+p.random(2),p.random(2)?'#fff1b186':'#b17f5769')
  }
  markers(p)
}

export function markers(p:Pixels){
  // Stone trail markers at the edge of the sanctuary.
  for (const y of [-42,62]) {
    p.oval(-252,y,11,5,'#3c524777')
    p.rect(-259,y-18,14,19,'#716473')
    p.rect(-257,y-18,10,16,'#a6aaa1')
    p.rect(-260,y-20,16,4,'#f3d9a3')
    p.diamond(-252,y-10,3,5,'#225775')
    p.diamond(-252,y-11,2,3,'#9affff')
  }
}

export function paintPortal(p: Pixels) {
  const c = p.ctx
  for (const [r,color] of [[28,'#40334a'],[26,'#ffdf8f'],[24,'#245971'],[20,'#41e6cb'],[18,'#187997']] as const)
    p.oval(0,0,r,Math.round(r/2),color)
  const glow=c.createLinearGradient(0,-50,0,0)
  glow.addColorStop(0,'#65fff000')
  glow.addColorStop(1,'#98fffcbb')
  c.fillStyle=glow
  c.fillRect(-17,-50,34,50)
  p.diamond(0,-21,10,15,'#164568')
  p.diamond(0,-21,8,13,'#c0ffff')
  p.diamond(0,-21,6,10,'#15c3dc')
  p.diamond(0,-23,3,6,'#fffce3')
  for (const i of [-1,1]) {
    p.diamond(i*17,-13,2,5,'#fffee9')
    p.diamond(i*12,-31,2,3,'#fffee9')
  }
}
