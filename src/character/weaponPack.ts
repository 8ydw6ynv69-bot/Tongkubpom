import { directionalPack } from './directionalPack.ts'
import { attacks } from './assets.ts'

type Motion='idle'|'walk'|'attack'
type Frame={name:string,rect:number[]}
type Pose=Frame & {
  grip:number[]|null,weapon:string|null,angle:number,mirror:boolean,back:boolean,
  support:number[]|null,release:number[]|null
}
type Piece=Frame & {pivot:number[],axis:number,contact?:number[]}
type Pages=Record<Motion|`derived_${Motion}`,Pose[]> & {equipment:Piece[]}

export function weaponPack(id:string,profile:'slingshot'|'throwing'|'pan',data:Pages){
  return directionalPack(id,'attack',attacks[profile],data,(_facing,motion,row)=>{
    // Occluded hands have no socket. The throw also has an empty hand after release.
    if(!row.grip || !row.weapon)return
    const part=data.equipment.find(p=>p.name===row.weapon)!
    const carry=motion!=='attack' && profile==='pan'
    const angle=carry?Math.sign(row.grip[0]!-127.5)*58:row.angle
    const degrees=angle-(row.mirror?-part.axis:part.axis)
    return {profile,frame:part.name,pivot:part.pivot,x:row.grip[0]!,y:row.grip[1]!,
      mirror:row.mirror,angle:degrees*Math.PI/180,depth:row.back?'back':'front',scale:1,
      secondary:row.support?{x:row.support[0]!,y:row.support[1]!}:undefined,
      supportPivot:part.contact?{x:part.contact[0]!,y:part.contact[1]!}:undefined}
  })
}
