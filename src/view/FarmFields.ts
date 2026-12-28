import {areas,metrics,priorities,validFarm,type Farm} from '../simulation/farm.ts'
import {monsters,type Species} from '../simulation/entities.ts'
import {prototypeSkills} from '../simulation/skills.ts'
import type {Point} from '../simulation/movement.ts'
import {categories,type Supply} from '../simulation/supply.ts'
import {rarities} from '../simulation/rarity.ts'
import {gradeBonus,type Grade} from '../simulation/equipment.ts'
import {ranges} from '../simulation/affixes.ts'

export function fields(parent:Element,changed:()=>void){
  function label(title:string){
    const row=document.createElement('label')
    row.textContent=title
    parent.append(row)
    return row
  }
  function button(title:string,action:()=>void){
    const b=document.createElement('button')
    b.textContent=title
    b.onclick=action
    parent.append(b)
  }
  function select<T extends string>(title:string,options:Record<T,string>,value:T,set:(v:T)=>void){
    const input=document.createElement('select')
    for(const key of Object.keys(options) as T[])input.add(new Option(options[key],key))
    input.value=value
    input.onchange=()=>{set(input.value as T);changed()}
    label(title).append(input)
  }
  function number(title:string,value:number,set:(v:number)=>void,max=100,min=0){
    const input=document.createElement('input')
    input.type='number'
    input.inputMode='numeric'
    input.min=String(min)
    input.max=String(max)
    input.value=String(value)
    input.onchange=()=>{
      if(input.value && input.validity.valid){value=input.valueAsNumber;set(value);changed()}
      input.value=String(value)
    }
    label(title).append(input)
  }
  function check(title:string,value:boolean,set:(v:boolean)=>void){
    const input=document.createElement('input')
    input.type='checkbox'
    input.checked=value
    input.onchange=()=>{set(input.checked);changed()}
    label(title).prepend(input)
  }
  return {button,select,number,check}
}

export function farmFields(root:Element,f:Farm,position:()=>Point|undefined,changed:()=>void,learned:()=>string[]){
  const {check,number}=fields(root.querySelector('#recovery')!,changed)
  check('ใช้ยา HP',f.useHp,v=>f.useHp=v)
  number('เมื่อ HP ≤ %',f.hpAt,v=>f.hpAt=v)
  check('ใช้ยา SP',f.useSp,v=>f.useSp=v)
  number('เมื่อ SP ≤ %',f.spAt,v=>f.spAt=v)
  const path=fields(root.querySelector('#path')!,changed)
  path.select('พื้นที่',areas,f.area,v=>f.area=v)
  path.select('เป้าหมาย',priorities,f.priority,v=>f.priority=v)
  path.number('รวมหมาป่า · HP > 60%',f.gather,v=>f.gather=v,5,1)
  for(const type of Object.keys(monsters) as Species[]){
    path.check('งด '+monsters[type].name,f.exclude.includes(type),on=>{
      f.exclude=on?[...f.exclude,type]:f.exclude.filter(t=>t!==type)
    })
  }
  const points=root.querySelector('#points')!
  function route(){
    points.replaceChildren()
    const {button}=fields(points,changed)
    button('+ จุดปัจจุบัน',()=>{
      const p=position()
      if(!p || !validFarm({...f,points:[...f.points,p]}))return
      f.points.push({...p})
      changed()
      route()
    })
    f.points.forEach(({x,y},i)=>button(Math.round(x)+','+Math.round(y)+' ×',()=>{
      f.points.splice(i,1)
      changed()
      route()
    }))
  }
  route()
  const rules=root.querySelector('#conditions')!
  function render(){
    const available=learned()
    const choices=Object.fromEntries(available.map(id=>[id,prototypeSkills.get(id)!.name.th]))
    rules.replaceChildren()
    f.conditions.forEach((r,i)=>{
      const box=document.createElement('fieldset')
      rules.append(box)
      const {button,select,number}=fields(box,changed)
      select('ถ้า '+(i+1),metrics,r.metric,v=>r.metric=v)
      select('เงื่อนไข',{low:'≤',high:'≥'},r.above?'high':'low',v=>r.above=v==='high')
      number('ค่า',r.value,v=>r.value=v)
      select('ใช้',available.includes(r.skill)?choices:{...choices,[r.skill]:'🔒 '+prototypeSkills.get(r.skill)!.name.th},r.skill,v=>r.skill=v)
      if(i)button('↑',()=>{f.conditions.splice(i,1);f.conditions.splice(i-1,0,r);changed();render()})
      button('ลบ',()=>{f.conditions.splice(i,1);changed();render()})
    })
    if(available.length && f.conditions.length<12)fields(rules,changed).button('+ กฎ',()=>{
      f.conditions.push({metric:'sp',above:true,value:30,skill:available[0]!})
      changed()
      render()
    })
  }
  render()
  return render
}


export function supplyFields(root:Element,s:Supply,changed:()=>void){
  const loot=fields(root.querySelector('#filter')!,changed)
  for(const k of Object.keys(categories) as (keyof typeof categories)[]){
    loot.check(categories[k],s.categories.includes(k),on=>{
      s.categories=on?[...s.categories,k]:s.categories.filter(c=>c!==k)
    })
  }
  const names=(keys:string[])=>Object.fromEntries(keys.map(k=>[k,k]))
  loot.select<string>('ความหายาก ≥',names(rarities),s.rarity,v=>s.rarity=v as Supply['rarity'])
  loot.select<string>('เกรด ≥',names(Object.keys(gradeBonus)),s.grade,v=>s.grade=v as Grade)
  loot.select('โบนัส',{'':'ทั้งหมด',...names(Object.keys(ranges))},s.affix,v=>s.affix=v)
  loot.number('ตีบวก ≥',s.refine,v=>s.refine=v,15)
  loot.check('ล็อก Rare ขึ้นไป',s.lock,v=>s.lock=v)
  const town=fields(root.querySelector('#supply')!,changed)
  town.check('กลับเมืองเมื่อเต็ม',s.full,v=>s.full=v)
  town.check('กลับเมืองเมื่อยาใกล้หมด',s.low,v=>s.low=v)
  town.number('ยาเหลือ ≤',s.threshold,v=>s.threshold=v,998)
  town.number('เติม HP ถึง (0 ปิด)',s.hpStock,v=>s.hpStock=v,999)
  town.number('เติม SP ถึง (0 ปิด)',s.spStock,v=>s.spStock=v,999)
  town.number('งบ Gold ต่อรอบ AUTO',s.budget,v=>s.budget=v,9999999)
  town.check('ขายเฉพาะ Jelly / Horn / Fang',s.sell,v=>s.sell=v)
  town.check('ฝากของที่ไม่ล็อก ยกเว้นยา',s.store,v=>s.store=v)
}
