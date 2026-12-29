import type { Pixels } from './pixels.ts'

// Original seeded Canvas artwork. All brushes run at map creation only.
function brush(p: Pixels) {
  const c=p.ctx
  return (x:number,y:number,w:number,h:number,color:string|CanvasGradient,angle=0)=>{
    c.beginPath()
    c.ellipse(x,y,w,h,angle,0,Math.PI*2)
    c.fillStyle=color
    c.fill()
  }
}

export function crown(p:Pixels) {
  const dab=brush(p), c=p.ctx
  dab(0,-18,10,26,'#753e36')
  for(const side of [-1,1]){
    dab(side*6,-3,4,13,'#814634',-side*.98)
    dab(side*9,-26,4,17,'#814634',side*.69)
  }
  dab(-4,-13,3,14,'#c57a42')
  dab(2,-7,2,8,'#a85e3a',-.24)
  dab(0,-49,33,28,'#205d49')
  for(const [x,y,r] of [[0,-38,19],[21,-43,16],[-20,-44,17],[15,-58,18],[-8,-62,22],[-23,-54,14],[0,-52,17]] as const){
    const g=c.createLinearGradient(x-5,y-r,x+4,y+r)
    g.addColorStop(0,y<-50?'#cee85b':'#8ecc45')
    g.addColorStop(.45,y<-50?'#84c63b':'#52a93f')
    g.addColorStop(1,'#217450')
    dab(x,y+2,r,r*.88,'#246444')
    dab(x,y,r,r*.88,g)
    for(let i=0;i<38;i++){
      const a=i*2.4,d=r*Math.sqrt(p.random(100)/100)
      const dy=Math.sin(a)*d*.82
      dab(x+Math.cos(a)*d,y+dy,3,1.65,dy<0?'#fbff9666':'#276e4138',Math.sin(i))
    }
  }
}

export function greenleaf(p:Pixels){
  const c=p.ctx,dab=brush(p)
  c.fillStyle='#91cb62'
  c.fillRect(-660,-480,1320,960)
  for(let i=0;i<420;i++){
    const x=p.random(1100)-550,y=p.random(760)-380
    const g=c.createRadialGradient(x,y,0,x,y,78)
    g.addColorStop(0,i%2?'#459f6377':'#e3ed6988')
    g.addColorStop(1,'#92ce6000')
    dab(x,y,78,78,g)
  }
  const bend=(x:number)=>12+Math.sin((x+390)/72)*16
  const branch=(y:number)=>66+54*Math.sin(y/67)
  for(const [extra,color] of [[7,'#b2ca63'],[4,'#d8cb78'],[1,'#e6bd78'],[-2,'#f2d392']] as const){
    for(let y=-260;y<300;y+=3)dab(branch(y),y,18+extra+p.random(4),10,color)
    for(let x=-449;x<453;x+=3)dab(x,bend(x),28,17+extra+p.random(4),color)
  }
  for(let i=0;i<9400;i++){
    const x=p.random(960)-480,y=p.random(620)-290
    const edge=Math.min(Math.abs(y-bend(x))-19,Math.abs(x-branch(y))-21)
    if(edge<0){
      dab(x,y,1+p.random(5),.5+p.random(2),i%3?'#fff3c555':'#be794331')
      continue
    }
    dab(x,y,1+p.random(5),1.25,i%2?'#fff88248':'#398e4933',-.18)
    if(i%8===0){
      dab(x,y,1,3,'#529e4c88',-.5)
      dab(x+2,y,1,3,'#e5ef8588',.5)
    }
    if(i%105===0 && edge>7){
      for(let j=0;j<4;j++){
        const a=x+p.random(17),b=y+p.random(9)
        dab(a,b+2,3,1.6,'#429856')
        for(let k=0;k<5;k++)dab(a+Math.cos(k*1.257)*1.6,b+Math.sin(k*1.257)*1.3,1.2,1.2,i%2?'#fffbea':'#ffc7cc')
        dab(a,b,1,1,'#ffac29')
      }
    }
  }
  for(const [x,y] of [[-363,86],[-287,-102],[-37,116],[203,-83],[359,153],[-106,-187],[236,226]] as const){
    dab(x,y,24,6,'#407d5355')
    for(let j=0;j<9;j++){
      const a=x+p.random(26)-16,b=y-p.random(8)
      dab(a,b,7,6,'#308455')
      dab(a-1,b-3,6,4,'#70b740')
      dab(a-3,b-5,3,2,'#c9e861')
    }
    dab(x+12,y,9,5,'#76877c')
    dab(x+11,y-2,7,4,'#b6bd9d')
    dab(x+9,y-4,4,1.6,'#f1dfb6')
  }
}
