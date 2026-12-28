import type Phaser from 'phaser'
import {species,type Pets} from '../simulation/pets.ts'
import {groundShadow} from './shadow.ts'

// Reuse one simple sprout and its shadow across maps. No physics or input body.
export function petView(scene:Phaser.Scene){
  const shadow=groundShadow(scene,27).setVisible(false)
  const sprite=scene.add.graphics().setVisible(false)
  let color=0,x=0,y=0
  function hide(){
    shadow.visible=sprite.visible=false
  }
  function update(p:Pets['active'],owner:{x:number,y:number},time:number,delta:number){
    if(!p)return hide()
    const form=species[p.kind]
    if(color!==form.color){
      color=form.color
      sprite.clear().fillStyle(0x203747).fillCircle(0,0,11)
      sprite.fillStyle(color).fillCircle(0,-1,10)
      sprite.fillStyle(0x357659).fillTriangle(0,-9,-10,-15,-3,-16)
      sprite.fillStyle(0xb7f376).fillTriangle(0,-9,2,-18,10,-17)
      sprite.fillStyle(0xfff6da).fillEllipse(0,1,16,12)
      sprite.fillStyle(0x203747).fillCircle(-4,0,1.6).fillCircle(4,0,1.6)
      if(form.stage>=2)sprite.fillStyle(color).fillEllipse(-11,2,6,9).fillEllipse(11,2,6,9)
      if(form.stage===3)sprite.fillStyle(0xffed97).fillCircle(0,-14,4)
    }
    const dx=owner.x-33-x,dy=owner.y+10-y
    const distance=Math.hypot(dx,dy)
    const weight=!sprite.visible||distance>150?1:1-Math.exp(-delta/120)
    x+=dx*weight
    y+=dy*weight
    const hop=distance>3 ? 5*Math.abs(Math.sin(time/92)) : 1.5*Math.sin(time/400)
    shadow.setVisible(true).setPosition(x,y)
    sprite.setVisible(true).setPosition(x,y-13-hop).setDepth(y)
  }
  return {update,hide}
}
