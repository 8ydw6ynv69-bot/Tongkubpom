import data from './hunter.json' with { type:'json' }
import { weaponPack } from './weaponPack.ts'

export const {pack:hunter,sheets:hunterSheets}=weaponPack('hunter-v1','slingshot',data)
