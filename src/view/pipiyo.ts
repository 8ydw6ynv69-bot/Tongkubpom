import data from './pipiyo.json' with {type:'json'}
import type {MonsterPack} from './monsterAssets.ts'
import {monsterHeight} from '../simulation/monsterScale.ts'

function clip(action:keyof typeof data.clips){
  const row={frames:data.clips[action]}
  return {fps:data.fps[action],rows:{N:row,NE:row,E:row,SE:row,S:row}}
}
const height=monsterHeight('greenleaf_slime')
export const pipiyo:MonsterPack={
  id:'greenleaf_slime',revision:1,size:256,foot:[data.anchor[0]!,data.anchor[1]!],
  pages:[{png:'/monsters/pipiyo_v1.png',atlas:data.atlas}],
  scale:height/130,shadow:height*1.08,motion:'bounce',
  idle:clip('idle'),move:clip('walk'),attack:{...clip('attack'),contact:3},
  hit:clip('hit'),death:clip('death'),
}
