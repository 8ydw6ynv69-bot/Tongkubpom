import type { Field } from './maps.ts'

// Three common species followed by an elite, a rare and the field boss.
export const roster={
  greenleaf_meadow:['greenleaf_slime','horn_rabbit','meadow_wolf','elite_meadow_wolf','rare_horn_rabbit','briar_king'],
  whisperwood_forest:['moss_blob','fern_hare','thorn_fox','elite_thorn_fox','rare_fern_hare','elder_treant'],
  crystal_cavern:['opal_ooze','quartz_bat','shard_hound','elite_shard_hound','rare_quartz_bat','prism_guardian'],
  sunscar_desert:['sand_mote','dune_rat','sun_jackal','elite_sun_jackal','rare_dune_rat','scarab_queen'],
  frostpeak_mountains:['snow_wisp','ice_hare','rime_wolf','elite_rime_wolf','rare_ice_hare','glacier_titan'],
  dragons_abyss:['ash_spirit','ember_imp','lava_drake','elite_lava_drake','rare_ember_imp','abyss_dragon'],
} as const satisfies Record<Field,readonly string[]>
export type Species=typeof roster[Field][number]|'pipiyo'
export const armor=['leather_armor','bark_mail','quartz_mail','sun_mail','frost_mail','dragon_mail'] as const
export const ranks=['normal','normal','normal','elite','rare','boss'] as const
export const shapes=['greenleaf_slime','horn_rabbit','meadow_wolf','meadow_wolf','horn_rabbit','meadow_wolf'] as const

function profile(id:Species,tier:number,index:number){
  const rank=ranks[index]!, boss=rank==='boss'
  const level=tier*10+[2,5,8,9,7,10][index]!
  const factor=[1,1,1,2,1.5,6][index]!
  return {
    name:(boss?'Boss · ':'')+id.split('_').map(w=>w[0]!.toUpperCase()+w.slice(1)).join(' '),
    tier,rank,level,shape:shapes[index]!,maxSp:0,
    maxHp:Math.round((80+level*level*1.5+level*30)*factor),
    atk:Math.round((8+level*2.4)*(boss?2:rank==='elite'?1.4:1)),
    def:level*2,aspd:boss?.38:1,range:boss?68:32,speed:index===0?38:70,
    impact:boss?1.25:.32,behavior:index===2?'aggressive':'retaliatory',
    respawn:[6,9,12,45,90,240][index]!,aggro:index===2?110:0,leash:boss?235:190,
    exp:Math.round(level*8*factor),jobExp:Math.round(level*4*factor),
  }
}
export const profiles={} as Record<Species,ReturnType<typeof profile>>
Object.values(roster).forEach((ids,tier)=>ids.forEach((id,i)=>profiles[id]=profile(id,tier,i)))
// Summoned by GM only. No changes to population or quest IDs.
profiles.pipiyo=profile('pipiyo',0,0)
