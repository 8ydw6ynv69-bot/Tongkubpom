import data from './priest.json' with { type:'json' }
import { casterPack } from './casterPack.ts'

// The visible hand changes sides in some poses. Lean away from the face on carry.
export const {pack:priest,sheets:priestSheets}=casterPack('priest-v1','wand',data,(_facing,motion,row)=>{
  const carry=motion!=='cast'||row.name.endsWith('_00')||row.name.endsWith('_03')
  return {degrees:carry?Math.sign(row.grip[0]!-128)*19:row.angle,scale:1}
})
