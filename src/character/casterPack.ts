import type { Facing } from './manifest.ts'
import { directionalPack } from './directionalPack.ts'

type Motion='idle'|'walk'|'cast'
type Pose=Frame & {angle:number,view:string,depth:string}
type Transform=(facing:Facing,motion:Motion,row:Pose)=>{degrees:number,scale:number}

type Frame={name:string,rect:number[],grip:number[]}
type Pages=Record<Motion|`derived_${Motion}`,Pose[]> & {
  equipment:(Frame & {tip?:number[],orb?:number[]})[]
}
export function casterPack(id:string,profile:'staff'|'wand',data:Pages,transform:Transform){
  return directionalPack(id,'cast','cast',data,(facing,motion,row)=>{
    const piece=data.equipment.find(p=>p.name===profile+'_'+row.view)!
    const {degrees,scale}=transform(facing,motion,row)
    return {profile,frame:piece.name,pivot:piece.grip,tip:piece.tip,orb:piece.orb,
      x:row.grip[0]!,y:row.grip[1]!,angle:degrees*Math.PI/180,
      scale,depth:row.depth==='front'?'front':'back'}
  })
}
