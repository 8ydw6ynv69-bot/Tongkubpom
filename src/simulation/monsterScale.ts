import {roster,type Species} from './bestiary.ts'

// Monster Scale Standard v1.0. Presentation and pointer picking only.
// The unmounted beginner's S_idle alpha bounds are 224 px at 0.218.
export const playerHeight=224*.218
export const ratios={small:.4,normal:.6,large:.82,rare:.9,elite:1.15,miniBoss:1.55,worldBoss:2.35}
type Size=keyof typeof ratios
const classes=new Map<Species,Size>([['pipiyo','small']])
for(const [small,normal,large,elite,rare,boss] of Object.values(roster)){
  classes.set(small,'small')
  classes.set(normal,'normal')
  classes.set(large,'large')
  classes.set(elite,'elite')
  classes.set(rare,'rare')
  classes.set(boss,boss==='abyss_dragon'?'worldBoss':'miniBoss')
}
export function monsterHeight(id:Species){
  return playerHeight*ratios[classes.get(id)!]
}
