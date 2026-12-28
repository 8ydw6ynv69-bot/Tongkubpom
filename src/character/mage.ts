import data from './mage.json' with { type:'json' }
import { casterPack } from './casterPack.ts'

// Lean away from the face in profile and expose the orb behind northern poses.
export const {pack:mage,sheets:mageSheets}=casterPack('mage-v1','staff',data,(facing,motion,{name,angle})=>{
  const east=facing.endsWith('E')
  const release=motion==='cast' && name.endsWith('_02')
  const axial=facing==='N'||facing==='S'
  const carry=motion!=='cast' || name.endsWith('_00') || name.endsWith('_03')
  const sign=east?1:-1
  const lean=facing.startsWith('N')?22*sign:facing.startsWith('S')?
    (axial?24:-34*sign):50*sign
  const degrees=carry?lean:angle || lean
  return {degrees,scale:release && axial ? .82 : 1}
})
