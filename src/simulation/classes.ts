export const classes = [
  {id:'beginner',name:'Beginner',range:36,weapons:['sword'],power:'atk'},
  {id:'knight',name:'Knight',range:40,weapons:['sword'],power:'atk'},
  {id:'warrior',name:'Warrior',range:36,weapons:['sword'],power:'atk'},
  {id:'mage',name:'Mage',range:156,weapons:['staff'],power:'matk'},
  {id:'priest',name:'Priest',range:128,weapons:['wand'],power:'matk'},
  {id:'clown',name:'Clown',range:120,weapons:['throwing','cards'],power:'atk'},
  {id:'craftsman',name:'Craftsman',range:38,weapons:['hammer'],power:'atk'},
  {id:'hunter',name:'Hunter',range:180,weapons:['bow'],power:'atk'},
  {id:'cook',name:'Cook',range:36,weapons:['pan'],power:'atk'},
] as const
export type ClassId=typeof classes[number]['id']
export function firstJob(id:string){
  return classes.find(c=>c.id===id && c.id!=='beginner')
}
