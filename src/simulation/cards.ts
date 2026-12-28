export const cards={
  slime_card:{name:'Slime Card',stat:'MaxHP',amount:5},
  rabbit_card:{name:'Rabbit Card',stat:'ASPD',amount:5},
  wolf_card:{name:'Wolf Card',stat:'CRIT',amount:5},
} as const
export type CardId=keyof typeof cards
export const maxSockets=3
export function isCard(id:unknown):id is CardId {
  return typeof id==='string' && Object.hasOwn(cards,id)
}
export function readSockets(value:unknown):readonly (CardId|null)[] {
  if(!Array.isArray(value) || value.length>maxSockets)return Object.freeze([])
  return Object.freeze(Array.from(value,id=>isCard(id)?id:null))
}
