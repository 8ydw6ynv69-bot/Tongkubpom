import data from './clown.json' with { type:'json' }
import { weaponPack } from './weaponPack.ts'

export const {pack:clown,sheets:clownSheets}=weaponPack('clown-v1','throwing',data)
