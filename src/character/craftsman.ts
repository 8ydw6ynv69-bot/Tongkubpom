import data from './craftsman.json' with { type:'json' }
import { directionalPack } from './directionalPack.ts'

export const {pack:craftsman,sheets:craftsmanSheets}=directionalPack(
  'craftsman-v1','attack','heavy',data,(_facing,motion,row)=>{
    const piece=data.equipment.find(p=>p.name==='hammer_'+row.view)!
    const x=row.grip[0]!,y=row.grip[1]!
    const secondary=row.support?{x:row.support[0]!,y:row.support[1]!}:undefined
    // Slide the upper hand along the shaft instead of stretching the head.
    const scale=1.15
    const spacing=secondary?Math.min(34,Math.hypot(secondary.x-x,secondary.y-y)/scale):14
    const pivot=[piece.grip[0]!,piece.contact[1]!-spacing]
    const degrees=motion==='attack'?row.angle:Math.sign(x-128)*28
    return {profile:'hammer',frame:piece.name,pivot,x,y,secondary,scale,
      supportPivot:{x:piece.contact[0]!,y:piece.contact[1]!},
      angle:degrees*Math.PI/180,depth:row.back?'back':'front'}
  })
