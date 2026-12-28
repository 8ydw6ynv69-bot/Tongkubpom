import {distance,monsters,type Actor,type Species} from './entities.ts'
import {canStand,type Point} from './movement.ts'
import {maps,safeEdge} from './maps.ts'
import {prototypeSkills} from './skills.ts'

export const areas={radius:'รัศมี',still:'อยู่กับที่',route:'เดินตามจุด',map:'ทั้งแผนที่'}
export const priorities={near:'ใกล้สุด',weak:'HP ต่ำสุด',danger:'ศัตรูที่โจมตีเรา',level:'เลเวลสูงสุด'}
export const metrics={hp:'HP %',sp:'SP %',target:'HP เป้าหมาย %',cluster:'ศัตรูรอบเป้า 6 ม.',count:'ศัตรูใน 6 ม.',buff:'บัฟคอมโบ (วิ.)'}
export interface Condition {metric:keyof typeof metrics,above:boolean,value:number,skill:string}
export const farmDefaults={
  area:'radius' as keyof typeof areas,priority:'near' as keyof typeof priorities,
  exclude:[] as Species[],points:[] as Point[],gather:1,
  useHp:false,useSp:false,hpAt:60,spAt:30,conditions:[] as Condition[],
}
export type Farm=typeof farmDefaults
export const integer=(v:number,max=100,min=0)=>Number.isInteger(v)&&v>=min&&v<=max
export function validFarm(f:Farm){
  return !!f && Object.hasOwn(areas,f.area) && Object.hasOwn(priorities,f.priority)
    && typeof f.useHp==='boolean' && typeof f.useSp==='boolean'
    && integer(f.hpAt) && integer(f.spAt) && integer(f.gather,5,1)
    && Array.isArray(f.exclude) && f.exclude.length<=Object.keys(monsters).length && f.exclude.every(t=>Object.hasOwn(monsters,t))
    && Array.isArray(f.points) && f.points.length<=12 && f.points.every(q=>q && Number.isFinite(q.x)
      && Number.isFinite(q.y) && q.x>safeEdge && canStand(q,maps.greenleaf_meadow))
    && Array.isArray(f.conditions) && f.conditions.length<=12 && f.conditions.every(r=>r &&
      Object.hasOwn(metrics,r.metric) && typeof r.above==='boolean' && integer(r.value) && prototypeSkills.has(r.skill))
}
export function score(priority:Farm['priority'],a:Actor,p:Actor){
  const d=distance(a.position,p.position)
  switch(priority){
    case 'danger':return d-(a.target===p.id?10000:0)
    case 'weak':return a.hp*10000+d
    case 'level':return d-a.stats.level*10000
    case 'near':return d
  }
}
export function choose(conditions:Condition[],p:Actor,t:Actor,count:number,buff:number,available:(id:string)=>boolean,cluster=count){
  const values={cluster,hp:p.hp*100/p.stats.maxHp,sp:p.sp*100/p.stats.maxSp,target:t.hp*100/t.stats.maxHp,count,buff}
  return conditions.find(r=>(r.above?values[r.metric]>=r.value:values[r.metric]<=r.value)&&available(r.skill))?.skill
}
