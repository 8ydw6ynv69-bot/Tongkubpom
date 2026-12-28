import data from './hunter.json' with { type:'json' }
import { directionalPack } from './directionalPack.ts'

export const {pack:hunter,sheets:hunterSheets}=directionalPack(
  'hunter-v1','attack','draw',data,(facing,motion,row)=>{
    const piece=data.equipment.find(p=>p.name==='bow_'+row.state+'_'+row.view)!
    const x=row.grip[0]!,y=row.grip[1]!
    const secondary=row.support?{x:row.support[0]!,y:row.support[1]!}:undefined
    const drawn=row.state==='drawn'
    const mirror=facing.endsWith('E')||facing==='S'
    const sign=mirror?-1:1
    // Point the drawn string toward the second glove. Keep a rigid bow on release.
    const angle=drawn && secondary?Math.atan2(sign*(secondary.y-y),Math.abs(secondary.x-x)):
      motion==='attack'?0:Math.sign(x-128)*.36
    const pivot=piece.grip!
    return {profile:'bow',frame:piece.name,pivot,x,y,secondary,mirror,angle,
      supportPivot:drawn && piece.contact?{x:piece.contact[0]!,y:piece.contact[1]!}:undefined,
      tip:[pivot[0]!,pivot[1]!-4],scale:1.15,depth:row.back?'back':'front'}
  })
