import type { CareerId } from './classes.ts'
import type { ItemId } from './items.ts'

export const recipes={
  refinement_stone:{level:5,gold:180,materials:[['slime_jelly',5],['rabbit_horn',3]]},
} as const satisfies Partial<Record<ItemId,{
  level:number,gold:number,materials:readonly (readonly [ItemId,number])[]
}>>
export type RecipeId=keyof typeof recipes

export function craftCost(id:RecipeId,career:CareerId){
  const discount=career==='craftsman' || career==='artisan' || career==='demolitionist'
  return Math.ceil(recipes[id].gold*(discount ? 0.9 : 1))
}
