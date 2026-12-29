import type { ItemId,Slot } from './items.ts'
import { rarities,type Rarity } from './rarity.ts'

export const stock={
  small_hp:50,small_sp:80,refinement_stone:300,protection_scroll:5000,
} as const satisfies Partial<Record<ItemId,number>>
export type Product=keyof typeof stock

const resale:Record<ItemId,number>={
  grade_stone:0,slime_card:0,rabbit_card:0,wolf_card:0,
  small_hp:25,small_sp:40,refinement_stone:150,protection_scroll:2500,
  slime_jelly:3,rabbit_horn:6,wolf_fang:10,
  starter_dual_daggers:30,starter_dagger:30,starter_gun:30,
  starter_staff:30,starter_wand:30,starter_throwing:30,starter_cards:30,starter_hammer:30,starter_slingshot:30,starter_bow:30,starter_pan:30,
  night_bat_wings:150,spirit_fox_tail:200,shadow_ninja_necklace:250,
  bark_mail:100,quartz_mail:200,sun_mail:300,frost_mail:400,dragon_mail:500,
  wooden_sword:30,iron_sword:60,leather_armor:40,silver_ring:50,
}
const multiplier:Record<Rarity,number>={
  Common:1,Uncommon:2,Rare:4,Epic:8,Legendary:16,Mythic:32,Divine:64,
}
const perLevel=25

export function offer(item:Slot){
  const rarity=item.rarity??'Common',level=item.refinement??0
  return {
    price:resale[item.id]*multiplier[rarity]+level*perLevel,
    confirm:!!item.sockets?.some(Boolean) || level>0 || rarities.indexOf(rarity)>=rarities.indexOf('Rare'),
  }
}
