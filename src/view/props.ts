import type { Kind } from '../simulation/town.ts'
import { Pixels } from './pixels.ts'

const ink = '#382836', wood = '#804131', oak = '#bb6940', light = '#f5ae5c'
const gold = '#ffc752', bright = '#fff5bb', blue = '#245899'
const stone = '#8f8791', marble = '#e8dac6'

// Width and height above/below the ground anchor, including a pixel of padding.
export const frames: Record<Kind, [width: number, above: number, below: number]> = {
  tree: [80, 86, 12], inn: [152, 112, 34], guild: [152, 112, 34],
  fountain: [98, 78, 28], banner: [32, 60, 8], lamp: [22, 60, 8],
  stall: [86, 52, 18], crate: [24, 14, 10], flowers: [48, 18, 8], fence: [60, 20, 8],
}

function house(p: Pixels, guild: boolean) {
  const dark = guild ? '#293c68' : '#782941'
  const tile = guild ? '#3479a8' : '#cd4b32'
  const edge = guild ? '#62b9ce' : '#ff8a41'
  p.rect(-65,-82,130,108,ink)
  p.rect(-62,-53,124,72,'#f6cf90')
  p.rect(-62,-53,124,17,'#c08460')
  for (let x=-60; x<=60; x+=20) {
    p.rect(x-3,-58,6,78,wood)
    p.rect(x-2,-47,2,65,oak)
    for (const y of [12,18]) {
      p.rect(x-4,y,18,6,stone)
      p.rect(x-4,y,17,3,marble)
    }
  }
  for (const x of [-41, 41]) {
    p.rect(x-12,-24,24,31,wood)
    p.rect(x-10,-22,20,26,ink)
    for (let i=-8; i<8; i+=9) for (let j=-20; j<=-1; j+=12) {
      p.rect(x+i,j,7,10,gold)
      p.rect(x+i,j+2,7,6,bright)
    }
    p.rect(x-14,4,28,5,wood)
    p.rect(x-14,4,28,2,light)
    for (const sign of [-1,1]) p.line(x+sign*16,-26,x+sign*5,-37,wood,4)
  }
  // Chimney and overlapping rows of shingles.
  p.rect(35,-108,17,44,ink)
  p.rect(37,-105,13,31,'#ceb099')
  p.rect(33,-110,21,7,wood)
  p.rect(34,-109,19,3,marble)
  p.rect(-73,-55,146,10,ink)
  for (let row=0; row<7; row++) {
    const y = -103+row*8, w = 54+row*3
    p.rect(-w,y,2*w,12,dark)
    for (let x=-w+2; x<w-6; x+=10) {
      p.rect(x,y+1,9,8,tile)
      p.rect(x+1,y+7,8,2,edge)
      p.rect(x+1,y+2,1,5,edge)
    }
  }
  p.rect(-57,-107,114,6,dark)
  p.rect(-56,-106,112,2,edge)
  for (const s of [-1,1]) {
    p.line(s*54,-105,s*72,-53,ink,4)
    p.line(s*53,-104,s*71,-52,light,2)
  }
  // Projecting gable with a sun window.
  for (let i=0; i<43; i++) p.rect(-i,-97+i*1.5,2*i+1,3,i<34 ? '#f9d39a' : wood)
  for (const s of [-1,1]) {
    p.line(-5,-100,s*40-5,-43,ink,10)
    p.line(-3,-99,s*40-3,-42,oak,6)
    p.line(-2,-99,s*40-2,-42,light,2)
    p.rect(s*23-3,-43,6,63,wood)
    p.rect(s*23-2,-43,2,60,light)
    p.rect(s*23-5,10,10,14,stone)
    p.rect(s*23-6,9,12,4,marble)
  }
  p.oval(0,-57,12,12,wood)
  p.oval(0,-57,9,9,ink)
  p.oval(0,-57,7,7,gold)
  p.diamond(0,-57,5,7,bright)
  p.rect(-2,-71,4,27,wood)
  p.rect(-11,-58,23,3,wood)
  p.oval(0,-11,17,17,ink)
  p.rect(-17,-11,35,34,ink)
  p.oval(0,-11,14,14,oak)
  for (let x=-14;x<14;x+=5) p.rect(x,-11,4,31,wood)
  p.rect(-14,-10,28,3,ink)
  p.rect(-14,11,28,3,ink)
  p.rect(-1,-10,2,30,ink)
  p.oval(5,3,2,2,gold)
  p.rect(-20,21,41,6,stone)
  p.rect(-20,21,41,3,marble)
  p.rect(-23,27,47,4,stone)
  p.rect(-23,27,47,2,marble)
}

function tree(p: Pixels) {
  p.rect(-10,-41,20,48,ink)
  p.rect(-8,-35,16,40,wood)
  p.rect(-6,-23,4,28,oak)
  for (const s of [-1,1]) p.line(0,-6,13*s,6,wood,4)
  for (const [cx,cy,r] of [[0,-41,31],[-18,-36,18],[18,-36,18],[-14,-54,20],[15,-53,20],[0,-67,17]] as const) {
    p.oval(cx,cy,r,r-4,'#225343')
    p.oval(cx,cy-3,r-1,r-5,'#34764a')
    for (let i=0; i<60; i++) {
      const x = p.random(2*r-8)-r+4, y = p.random(r+7)-r+2
      if (Math.hypot(x,y) > r) continue
      const c = y+x*0.3 < -r*0.63 ? '#98c638' : y+x*0.4 < -3 ? '#66a936' : '#409244'
      p.oval(cx+x,cy+y,6,4,c)
      p.rect(cx+x-3,cy+y-3,4,2,c === '#98c638' ? '#c8df51' : '#91bd3e')
    }
  }
}

function fountain(p: Pixels) {
  p.oval(0,1,47,24,'#534c68')
  p.oval(0,0,45,23,stone)
  for (let x=-42;x<=42;x+=12) p.rect(x,-4,2,26-Math.round(x*x/122),'#665e77')
  p.oval(0,-6,47,23,'#74697c')
  p.oval(0,-8,47,23,marble)
  p.oval(0,-9,46,22,'#fff0cf')
  p.oval(0,-8,40,18,'#817788')
  p.oval(0,-6,39,16,'#257cb1')
  p.oval(0,-4,37,14,'#34cae2')
  for (let i=0; i<45; i++) {
    const x=p.random(66)-33, y=p.random(22)-11
    if (Math.hypot(x,y*2.7)<34) p.rect(x,-4+y,4,1,'#baffff')
  }
  p.oval(0,-6,16,7,blue)
  p.oval(0,-9,16,7,marble)
  p.rect(-7,-33,15,24,stone)
  p.rect(-5,-33,6,24,marble)
  for (let y=0;y<12;y++) p.oval(0,-23-y,9+y,4,stone)
  p.oval(0,-35,22,9,marble)
  p.oval(0,-36,22,8,bright)
  p.oval(0,-36,19,6,'#28aecf')
  for (const s of [-1,1]) {
    for (let i=0;i<24;i++) {
      const x = s*(15+Math.sin(i/15)*13), y = -36+i*i/17
      p.rect(x-2,y,5,5,'#4fe3ff')
      p.rect(x-1,y,2,4,'#deffff')
    }
    p.oval(28*s,-4,6,2,'#ecffff')
  }
  p.oval(0,-39,8,4,gold)
  p.diamond(0,-56,12,20,blue)
  p.diamond(0,-56,10,18,'#35eafa')
  p.diamond(3,-54,6,13,'#2696ed')
  p.line(-8,-56,0,-71,'#efffff',2)
  p.line(-9,-56,8,-56,'#b8ffff')
}

function stall(p: Pixels) {
  p.rect(-37,-42,74,57,ink)
  p.rect(-34,-40,68,37,wood)
  for (let i=0; i<3; i++) {
    for (let j=0; j<16; j++) {
      const x = -32+i*22+p.random(16), y = -12+p.random(12)
      p.oval(x,y,3,3,['#f64f38','#a2d345','#ffac20'][i]!)
      p.rect(x-1,y-2,2,1,bright)
    }
  }
  p.rect(-38,0,76,13,oak)
  for (let x=-36;x<36;x+=9) p.rect(x,0,1,13,wood)
  p.rect(-38,0,76,3,light)
  p.rect(-40,-49,80,24,ink)
  for (let x=-36;x<=36;x+=8) {
    const c = (x+36)%16 ? '#fff0bd' : '#e54b3d'
    p.oval(x,-25,4,5,wood)
    p.oval(x,-27,4,5,c)
    p.rect(x-4,-47,8,19,c)
    p.rect(x-4,-33,8,3,'#ffffff4d')
  }
}

export function paintProp(p: Pixels, kind: Kind) {
  switch (kind) {
    case 'inn': case 'guild': return house(p, kind === 'guild')
    case 'tree': return tree(p)
    case 'fountain': return fountain(p)
    case 'stall': return stall(p)
    case 'crate':
      p.rect(-10,-12,20,20,ink)
      p.rect(-9,-11,18,18,oak)
      p.rect(-7,-8,14,13,wood)
      p.line(-7,-8,5,3,light,3)
      p.line(5,-8,-7,3,light,3)
      break
    case 'fence':
      for (const y of [-13,-5]) {
        p.rect(-28,y,56,6,wood)
        p.rect(-28,y,56,3,light)
      }
      for (const x of [-24,0,24]) {
        p.rect(x-4,-17,9,22,wood)
        p.rect(x-3,-16,5,19,oak)
        p.rect(x-3,-17,7,4,light)
      }
      break
    case 'flowers':
      p.rect(-19,-4,38,10,wood)
      p.rect(-18,-3,36,5,oak)
      for (let i=0; i<42; i++) {
        const x=p.random(38)-19, y=p.random(6)-13
        p.oval(x,y+3,3,3,'#347041')
        p.oval(x,y,2,2,i%2 ? '#ff6e73' : bright)
        p.rect(x,y,1,1,gold)
      }
      break
    case 'banner': case 'lamp':
      p.rect(-3,-48,7,49,ink)
      p.rect(-1,-48,2,49,oak)
      p.rect(-6,-4,13,9,stone)
      p.rect(-6,-5,13,4,marble)
      if (kind === 'lamp') {
        p.rect(-7,-48,15,19,ink)
        p.rect(-5,-46,11,15,gold)
        p.rect(-3,-44,7,11,bright)
        p.diamond(0,-49,9,5,ink)
        p.rect(-9,-47,19,2,oak)
        p.diamond(0,-55,2,3,gold)
      } else {
        p.rect(-14,-52,29,4,wood)
        p.diamond(0,-51,4,6,gold)
        p.diamond(0,-23,10,9,gold)
        p.rect(-10,-48,21,26,gold)
        p.diamond(0,-25,8,9,blue)
        p.rect(-8,-48,17,24,blue)
        p.diamond(0,-34,5,9,bright)
        p.diamond(0,-34,2,4,blue)
      }
  }
}
