import type Phaser from 'phaser'
import frames from './meadowFrames.json'
import { decode } from './monsterAssets.ts'
import { maps } from '../simulation/maps.ts'
import { bridges,landmarks,riverCenter } from '../simulation/meadow.ts'
import { markers } from './ground.ts'
import { Pixels } from './pixels.ts'

const key='greenleaf-022e'
export const meadowCanvas={x:-660,y:-604,width:1960,height:1208}
type Frame=keyof typeof frames

function paint(c:CanvasRenderingContext2D,source?:HTMLImageElement){
  c.save()
  c.translate(660,604)
  let seed=222
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  function pattern(name:Frame,color:string){
    if(!source)return color
    const [x,y,w,h]=frames[name] as [number,number,number,number]
    const tile=document.createElement('canvas')
    tile.width=(w-4)/2
    tile.height=(h-4)/2
    tile.getContext('2d')!.drawImage(source,x+2,y+2,w-4,h-4,0,0,tile.width,tile.height)
    return c.createPattern(tile,'repeat')!
  }
  function stamp(name:Frame,x:number,y:number,width:number,height?:number){
    if(!source)return
    const [u,v,w,h]=frames[name] as [number,number,number,number]
    const size=height??width*h/w
    c.drawImage(source,u,v,w,h,x-width/2,y-size,width,size)
  }
  c.fillStyle=pattern('grass','#96c854')
  c.fillRect(-660,-604,1960,1208)
  c.fillStyle='#40774635'
  c.fillRect(-660,-604,1960,1208)
  for(let i=0;i<720;i++){
    const x=random()*1630-490,y=random()*950-470
    stamp(i%8===0?'bush':i%4===0?'white':i%5===0?'pink':'grassTuft',x,y,10+random()*18)
  }
  const sand=pattern('sand','#eacf94')
  c.lineCap=c.lineJoin='round'
  const roads=[
    'M-420 14 Q-300 -5 -166 22 T110 14 T380 14 H620 Q740 95 870 10 T1100 15',
    'M-235 15 C-300 -130 -200 -236 -135 -250 S70 -218 122 -260 Q240 -305 358 -236 L610 -234 Q750 -180 873 -234 T1080 -330',
    'M-226 18 Q-265 132 -150 175 T65 256 Q200 310 380 258 H630 Q710 195 810 235 T1090 289',
    'M-60 -244 C-60 -120 85 -170 6 20 S-10 180 64 256',
    'M377 -231 Q252 -152 380 14 Q458 130 380 258',
    'M610 -234 Q575 -104 620 14 T630 258',
    'M873 -234 Q1024 -125 870 10 T810 235',
  ].map(d=>new Path2D(d))
  for(const [width,ink] of [[51,'#81984f66'],[45,'#bb954f99'],[39,sand]] as const){
    c.strokeStyle=ink
    c.lineWidth=width
    for(const road of roads)c.stroke(road)
  }
  const water=pattern('water','#3599c1')
  for(let y=-604;y<604;y++){
    const x=riverCenter(y)
    c.fillStyle='#775d37'
    c.fillRect(x-50,y,100,1)
    c.fillStyle=water
    c.fillRect(x-42,y,84,1)
    c.fillStyle='#167abe4d'
    c.fillRect(x-38,y,76,1)
  }
  for(let y=-594;y<610;y+=6)for(const x of [riverCenter(y)-47,riverCenter(y)+47]){
    c.fillStyle=random()<.5?'#aebb69':'#83954a'
    c.beginPath()
    c.ellipse(x,y,5+random()*6,10,0,0,7)
    c.fill()
    if(random()<.46)stamp(random()<.5?'bush':'grassTuft',x,y,14+random()*15)
    else if(random()<.27)stamp('white',x,y,16)
  }
  for(const y of bridges){
    if(source)stamp(y===14?'stone':'bridge',518,y+33,130,79)
    else {c.fillStyle='#bc8648';c.fillRect(456,y-25,124,50)}
  }
  for(let y=-442;y<=595;y+=42)for(let x=-640;x<1350;x+=49){
    if((x>-504&&x<1147&&y<530&&y>-469)||Math.abs(x-riverCenter(y))<62)continue
    stamp(random()<.3?'pine':'tree',x+random()*15,y+random()*10,76+random()*23)
  }
  markers(new Pixels(c))
  c.restore()
}

export function meadowHD(scene:Phaser.Scene,ground:Phaser.Textures.CanvasTexture,
  scenery:Phaser.GameObjects.Image[],refresh:()=>void){
  const controller=new AbortController()
  const redraw=(source?:HTMLImageElement)=>{
    paint(ground.getContext(),source)
    ground.refresh()
  }
  redraw()
  void decode('/world/greenleaf_022e.webp',controller.signal).then(source=>{
    if(controller.signal.aborted)return
    const atlas=scene.textures.addImage(key,source)
    if(!atlas)return
    for(const [name,frame] of Object.entries(frames))atlas.add(name,0,...frame as [number,number,number,number])
    redraw(source)
    maps.greenleaf_meadow.props.forEach(({id},i)=>{
      const prop=landmarks.find(p=>p.id===id)
      const image=scenery[i]!
      image.setTexture(key,prop?.key??(i%5?'tree':'pine')).setOrigin(.5,.91)
      image.setScale((prop?.w??82)/image.width)
    })
    refresh()
  }).catch(()=>{/* Retain the flat terrain and fallback trees. */})
  return ()=>{
    controller.abort()
    if(scene.textures.exists(key))scene.textures.remove(key)
  }
}
