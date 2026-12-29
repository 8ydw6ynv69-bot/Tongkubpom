import data from './cook.json' with { type:'json' }
import { weaponPack } from './weaponPack.ts'

export const {pack:cook,sheets:cookSheets}=weaponPack('cook-v1','pan',data)
