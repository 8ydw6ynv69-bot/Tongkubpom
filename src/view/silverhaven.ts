import type Phaser from 'phaser'
import frames from '../silverhaven/frames.json'
import layout from '../silverhaven/layout.json'
import { origin, town } from '../simulation/town.ts'
import { decode } from './monsterAssets.ts'

const key = 'silverhaven-021f'
export const townCanvas = {x:-origin.x,y:-origin.y,width:layout.width,height:layout.height}

function paint(c:CanvasRenderingContext2D, source?:HTMLImageElement) {
  function tile(name:string, scale:number) {
    if (!source) return name==='grass'?'#87b75a':'#e3c79b'
    const [x,y,w,h]=frames[name as keyof typeof frames] as [number,number,number,number]
    const buffer=document.createElement('canvas')
    buffer.width=w
    buffer.height=h
    buffer.getContext('2d')!.drawImage(source,x,y,w,h,0,0,w,h)
    const pattern=c.createPattern(buffer,'repeat')!
    pattern.setTransform(new DOMMatrix().scale(scale))
    return pattern
  }
  c.save()
  c.resetTransform()
  for (const [op,...args] of layout.ground) {
    const [x,y,w,h,r]=args as [number,number,number,number,number]
    const value=args[0]
    switch(op) {
      case 'fillStyle':
        if (typeof value==='object') c.fillStyle=tile(value.key,value.scale)
        else if (typeof value==='string') c.fillStyle=value
        break
      case 'strokeStyle': c.strokeStyle=String(value); break
      case 'lineWidth': c.lineWidth=x; break
      case 'fillRect': c.fillRect(x,y,w,h); break
      case 'rect': c.rect(x,y,w,h); break
      case 'roundRect': if(c.roundRect)c.roundRect(x,y,w,h,r); else c.rect(x,y,w,h); break
      case 'ellipse': c.ellipse(x,y,w,h,r,0,Math.PI*2); break
      case 'beginPath': c.beginPath(); break
      case 'moveTo': c.moveTo(x,y); break
      case 'fill': c.fill(); break
      case 'stroke': c.stroke(); break
    }
  }
  c.fillStyle='#3b251d38'
  for (const {key,x,y,w} of layout.objects) {
    if (key==='arch_variant_1') continue
    c.beginPath()
    c.ellipse(x,y-.055*w,.435*w,.069*w,0,0,Math.PI*2)
    c.fill()
  }
  c.restore()
}

// Reuse the same ground canvas and culled images for fallback and HD art.
export function silverhaven(scene:Phaser.Scene, ground:Phaser.Textures.CanvasTexture,
  scenery:Phaser.GameObjects.Image[], refreshVisibility:()=>void) {
  const controller=new AbortController()
  const redraw=(source?:HTMLImageElement)=>{
    paint(ground.getContext(),source)
    ground.refresh()
  }
  redraw()
  void decode('/world/silverhaven_021f.webp',controller.signal).then(source=>{
    if (controller.signal.aborted || source.width!==2048 || source.height!==907) return
    const atlas=scene.textures.addImage(key,source)
    if(!atlas)return
    for(const [name,frame] of Object.entries(frames)){
      atlas.add(name,0,...frame as [number,number,number,number])
    }
    redraw(source)
    town.props.forEach(({key:name,w},i)=>{
      const image=scenery[i]!
      image.setTexture(key,name).setOrigin(.5,1)
      image.setScale(w/image.width)
    })
    refreshVisibility()
  }).catch(()=>{/* Keep the procedural silhouettes and roads on failed decode. */})
  return ()=>{
    controller.abort()
    if(scene.textures.exists(key))scene.textures.remove(key)
  }
}
export const exits=layout.exits
