// Weights in thousandths. Order also defines the display and reporting tiers.
export const tiers={
  Common:[500,'#f2eee4'], Uncommon:[280,'#76efac'], Rare:[140,'#81caff'],
  Epic:[50,'#d9a1ff'], Legendary:[20,'#ffb355'], Mythic:[9,'#ff829d'], Divine:[1,'#fff574'],
} as const
export type Rarity=keyof typeof tiers
export const rarities=Object.keys(tiers) as Rarity[]
export const isRarity=(value:unknown):value is Rarity=>typeof value==='string' && Object.hasOwn(tiers,value)
export function rollRarity(random=Math.random):Rarity {
  const roll=random()*1000
  let limit=0
  for(const name of rarities){
    limit+=tiers[name][0]
    if(roll<limit)return name
  }
  return 'Common'
}
