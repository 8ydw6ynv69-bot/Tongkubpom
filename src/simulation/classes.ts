export const classes = [
  {id:'beginner',name:'Beginner',range:36,weapons:['sword'],power:'atk'},
  {id:'knight',name:'Knight',range:40,weapons:['sword'],power:'atk'},
  {id:'warrior',name:'Warrior',range:36,weapons:['sword'],power:'atk'},
  {id:'mage',name:'Mage',range:156,weapons:['staff'],power:'matk'},
  {id:'priest',name:'Priest',range:128,weapons:['wand'],power:'matk'},
  {id:'clown',name:'Clown',range:120,weapons:['throwing','cards'],power:'atk'},
  {id:'craftsman',name:'Craftsman',range:38,weapons:['hammer'],power:'atk'},
  {id:'hunter',name:'Hunter',range:180,weapons:['slingshot'],power:'atk'},
  {id:'cook',name:'Cook',range:36,weapons:['pan'],power:'atk'},
] as const
export type ClassId=typeof classes[number]['id']
export function firstJob(id:string){
  return classes.find(c=>c.id===id && c.id!=='beginner')
}

function path<T extends string>(id:T,name:string,parent:Exclude<ClassId,'beginner'>,range?:number,weapons?:readonly string[],power?:'atk'|'matk'){
  const base=firstJob(parent)!
  return {id,name,parent,range:range??base.range,weapons:weapons??base.weapons,power:power??base.power}
}
export const paths=[
  path('defender','Defender','knight'),
  path('renegade','Renegade','knight',44),
  path('swordmaster','Swordmaster','warrior',42),
  path('berserker','Berserker','warrior'),
  path('fire_wizard','Fire Wizard','mage',170),
  path('ice_wizard','Ice Wizard','mage',185),
  path('apostle','Apostle','priest',150),
  path('templar','Templar','priest',96),
  path('assassin','Assassin','clown',145,['throwing','dual_daggers']),
  path('gambler','Gambler','clown',165,['dagger'],'matk'),
  path('artisan','Artisan','craftsman'),
  path('demolitionist','Demolitionist','craftsman',55),
  path('archer','Archer','hunter',210,['bow']),
  path('gunner','Gunner','hunter',160,['gun']),
  path('chef','Chef','cook',40),
  path('food_fighter','Food Fighter','cook',48),
]
export type PathId=typeof paths[number]['id']
export type CareerId=ClassId|PathId
export const careers=[...classes,...paths]
