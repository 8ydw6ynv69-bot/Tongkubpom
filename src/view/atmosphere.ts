import type Phaser from 'phaser'
import { maps, type MapId } from '../simulation/maps.ts'
import { particle } from './effects.ts'

// Stable world-space lanes. Camera movement never reseeds or carries particles.
const limits:Record<MapId,number>={
  silverhaven:0,greenleaf_meadow:6,whisperwood_forest:18,crystal_cavern:16,
  sunscar_desert:18,frostpeak_mountains:32,dragons_abyss:20,
}

export function atmosphere(scene:Phaser.Scene,id:MapId,props:Phaser.GameObjects.Image[]){
  const area=maps[id]
  const {x:left,y:top,width,height}=area.bounds
  const water=area.props.find(p=>p.kind==='fountain')
  const layer=scene.add.graphics().setDepth(water?water.y+1:-800).setName('atmosphere')
  const foliage=props.filter((_,i)=>{
    const kind=area.props[i]?.kind
    return kind==='flowers'||(kind==='tree' &&
      (id==='silverhaven'||id==='greenleaf_meadow'||id==='whisperwood_forest'))
  })
  let next=0
  return {
    layer,
    update(ms:number,low:boolean){
      if(ms<next)return
      next=ms+(low?125:50)
      const view=scene.cameras.main.worldView
      const t=ms/1000
      layer.clear()
      for(const plant of foliage){
        if(!plant.willRender(scene.cameras.main))continue
        const breeze=Math.sin(t*1.6+plant.x*.023+plant.y*.01)
        plant.rotation=breeze*(plant.displayHeight<40 ? .055 : .012)
      }
      if(water){
        if(!view.contains(water.x,water.y))return
        for(let i=0;i<2;i++){
          const age=(t*.65+i*.5)%1
          layer.lineStyle(1,0xe0ffff,.75*(1-age))
            .strokeEllipse(water.x+(i?25:-25),water.y-36,3+age*13,1+age*5,12)
        }
        return
      }
      if(id==='greenleaf_meadow'){
        for(const p of area.props){
          const x=p.x-17,y=p.y+6
          if(!view.contains(x,y))continue
          const sway=Math.sin(t*2+x*.03)*1.7
          layer.lineStyle(1,0x468e45,.8).lineBetween(x,y,x+sway-3,y-5)
            .lineBetween(x,y,x+sway+2,y-7)
          layer.fillStyle(0xfff1b4,.9).fillCircle(x+sway+2,y-7,1.6)
        }
      }
      const count=low?limits[id]/2:limits[id]
      for(let i=0;i<count;i++){
        const phase=i*2.4
        const age=(i*.618+t*(.045+i%4*.009))%1
        const lane=left+(i*349+83)%width
        let x=lane+Math.sin(t+phase)*12
        let y=top+height*age
        if(id==='greenleaf_meadow'){
          x=lane+Math.sin(t*.6+phase)*40
          y=top+120+(i*130)%325+i*9+Math.sin(t*2+phase)*12
        }else if(id==='sunscar_desert'){
          x=left+width*age
          y=top+(i*137+51)%height+Math.sin(t+phase)*5
        }else if(id==='dragons_abyss'||id==='crystal_cavern')y=top+height*(1-age)
        if(!view.contains(x,y))continue
        const alpha=.75*Math.sin(age*Math.PI)
        switch(id){
          case 'greenleaf_meadow':{
            const wing=1+3*Math.abs(Math.sin(t*9+phase))
            layer.fillStyle(i%2?0xffe798:0xfaf4ff,.9)
              .fillTriangle(x,y,x-wing,y-4,x-wing,y+2)
              .fillTriangle(x,y,x+wing,y-4,x+wing,y+2)
              .lineStyle(1,0x765067,.8).lineBetween(x,y-2,x,y+2)
            break
          }
          case 'whisperwood_forest':
            layer.fillStyle(i%2?0xf2d269:0xb9ef77,alpha).fillEllipse(x,y,4+3*Math.cos(t*3+phase),3,8)
            break
          case 'sunscar_desert':
            layer.lineStyle(1,0xffe2a6,alpha*.65).lineBetween(x,y,x-9,y+1)
            break
          case 'crystal_cavern':
            layer.fillStyle(0xc1faff,alpha).fillRect(x-3,y,7,1).fillRect(x,y-3,1,7)
            break
          case 'dragons_abyss':
            particle(layer.fillStyle(i%2?0xff903e:0xffce66,alpha),x,y)
            break
          case 'frostpeak_mountains':
            layer.fillStyle(0xffffff,alpha).fillCircle(x,y,1+i%3*.4)
        }
      }
    },
  }
}
