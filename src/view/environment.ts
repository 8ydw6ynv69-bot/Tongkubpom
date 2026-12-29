import type Phaser from 'phaser'
import type { MapId } from '../simulation/maps.ts'
import type { Kind } from '../simulation/town.ts'
import { frames } from './props.ts'
import { decode } from './monsterAssets.ts'
import registry from './world.json'

interface Pack {
  file:string
  tile?:[number,number]
  overlay?:[number,number]
  props?:Partial<Record<Kind,[number,number]>>
  details?:{rect:[number,number,number,number],at:[number,number],layer:'back'|'front'|'feet',count?:number}[]
}
const packs=registry as Partial<Record<MapId,Pack>>

// One atlas per active area. Discard late decodes after travel.
export function environment(scene:Phaser.Scene,id:MapId,ground:Phaser.Textures.CanvasTexture,
  scenery:Phaser.GameObjects.Image[],low:boolean){
  const pack=packs[id]
  if(!pack)return
  const key='world:'+pack.file
  const controller=new AbortController()
  const timers:Phaser.Time.TimerEvent[]=[]
  void decode('/world/'+pack.file,controller.signal).then(source=>{
    if(controller.signal.aborted || source.width>2048 || source.height>2048)return
    const fits=(x:number,y:number,w:number,h:number)=>x>=0&&y>=0&&w>0&&h>0&&x+w<=source.width&&y+h<=source.height
    const atlas=scene.textures.addImage(key,source)
    if(!atlas)return
    const c=ground.getContext()
    c.save()
    c.resetTransform()
    if(pack.tile && fits(...pack.tile,256,256)){
      for(let y=0;y<960;y+=128)for(let x=0;x<1320;x+=128)
        c.drawImage(source,...pack.tile,256,256,x,y,128,128)
    }
    if(pack.overlay && fits(...pack.overlay,1320,960))
      c.drawImage(source,...pack.overlay,1320,960,0,0,1320,960)
    c.restore()
    ground.refresh()
    for(const image of scenery){
      const kind=image.texture.key.replace('green-tree','tree') as Kind
      const rect=pack.props?.[kind]
      if(!rect)continue
      const [w,a,b]=frames[kind]
      if(!fits(...rect,w*2,(a+b)*2))continue
      if(!atlas.has(kind))atlas.add(kind,0,...rect,w*2,(a+b)*2)
      image.setTexture(key,kind).setScale(.5).setDisplayOrigin(w,a*2)
    }
    for(const [i,{rect:[u,v,w,h],at:[x,y],layer,count=1}] of (pack.details??[]).entries()){
      if(!Number.isInteger(count)||count<1||count>8||!fits(u,v,w*count,h))continue
      const names:string[]=[]
      for(let j=0;j<count;j++){
        const name=i+'-'+j
        atlas.add(name,0,u+j*w,v,w,h)
        names.push(name)
      }
      const item=scene.add.image(x,y,key,names[0]).setScale(.5).setOrigin(.5,1)
        .setDepth(layer==='back'?-900:layer==='front'?350:y)
      scenery.push(item)
      let frame=0
      if(!low && count>1)timers.push(scene.time.addEvent({delay:200,loop:true,callback:()=>{
        frame=(frame+1)%count
        item.setFrame(names[frame]!)
      }}))
    }
  }).catch(()=>{/* Keep procedural art if the page is unavailable. */})
  return ()=>{
    controller.abort()
    for(const timer of timers)timer.remove()
    if(scene.textures.exists(key))scene.textures.remove(key)
  }
}
