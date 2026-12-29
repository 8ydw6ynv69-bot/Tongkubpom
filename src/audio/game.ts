import {audio} from './audio.ts'
import {identity} from './voices.ts'
import {distance,monsters} from '../simulation/entities.ts'
import {items} from '../simulation/items.ts'
import type {Combat} from '../simulation/combat.ts'
import type {Session} from '../simulation/session.ts'
import type {Progression} from '../simulation/progression.ts'
import type {MapId} from '../simulation/maps.ts'

export class GameAudio {
  private idleAt=0
  private piles=new WeakMap<Combat["ground"],number>()
  private previous?:ReturnType<GameAudio['snapshot']>
  private snapshot(s:Session,p:Progression){
    return {level:p.level,job:p.job.profile.id,rank:p.job.level,mount:s.mounts.active,
      pet:s.pets.active?.id,kind:s.pets.active?.kind,count:s.pets.list.length,
      gear:Object.entries(s.equipped).map(([slot,item])=>slot+item?.id).join()}
  }
  private revision=-1
  private pets=-1
  private cooldown=0
  update(area:MapId,s:Session,p:Progression,revision:number,cooldown:number,f?:Combat){
    const old=this.previous
    if(old && cooldown>this.cooldown)audio.play('potion')
    this.cooldown=cooldown
    if(!old||revision!==this.revision||this.pets!==s.pets.revision||old.mount!==s.mounts.active||
       old.level!==p.level||old.job!==p.job.profile.id||old.rank!==p.job.level){
      const next=this.snapshot(s,p)
      if(old){
        if(next.level>old.level)audio.play('base')
        if(next.job!==old.job)audio.play('change')
        else if(next.rank>old.rank)audio.play('job')
        if(next.mount&&!old.mount)audio.play('mount')
        if(next.gear!==old.gear)audio.play('equip')
        if(next.count>old.count)audio.play('hatch')
        else if(next.pet===old.pet && next.kind!==old.kind)audio.play('evolve')
      }
      this.previous=next
      this.revision=revision
      this.pets=s.pets.revision
    }
    if(!f)return audio.region(area,false)
    const {slots,player,ground}=f
    const boss=slots.some(({unit:u})=>u.type!=='player'&&monsters[u.type].rank==='boss'&&u.alive&&
      (u.state==='attack'||u.state==='chase'||(u.hp<u.stats.maxHp&&u.state!=='return')))
    audio.region(area,boss)
    if(s.time>=this.idleAt){
      this.idleAt=s.time+9
      const u=slots.find(({unit})=>unit.state==='idle'&&distance(player.position,unit.position)<150)?.unit
      if(u)audio.monster(u.type,'idle',distance(player.position,u.position))
    }
    const weapon=identity(p.job.profile.id,s.equipped.mainHand?.id)
    for(const e of f.events){
      const hero=e.source===player.id
      const enemy=slots.find(({unit})=>unit.id===(hero?e.target:e.source))?.unit
      if(e.support){audio.play(e.support==='HP'?'heal':'skill');continue}
      if(e.kind==='swing'&&hero){
        audio.weapon(weapon,false)
        if(e.skill)audio.play('skill')
      }else if(e.kind==='impact'){
        if(hero){
          if(e.critical)audio.play('crit')
          if(e.comboStage)audio.play('combo')
          audio.weapon(weapon,true)
        }else audio.play('hurt')
      }else if(e.kind==='death'&&!hero)audio.play('defeat')
      if(enemy?.type==='greenleaf_slime' && hero && e.kind==='impact' && !enemy.alive)continue
      if(enemy&&((hero&&e.kind!=='swing')||(!hero&&e.kind==='swing'))){
        audio.monster(enemy.type,e.kind==='death'?'death':hero?'damage':'attack',distance(enemy.position,player.position))
      }
    }
    if(f.events.some(e=>e.kind==='death')){
      for(const pile of ground.piles.values()){
        if(pile.id<=(this.piles.get(ground)??0))continue
        this.piles.set(ground,pile.id)
        if(pile.drops.length)audio.play(pile.drops.some(d=>!['Common','Uncommon'].includes(d.rarity??items[d.id].rarity))?'rare':'drop')
      }
    }
    for(const r of f.receipts){
      if(r.gold)audio.play('gold')
      if(r.items.length)audio.play(r.rare?.length||r.items.some(id=>items[id].rarity==='Rare')?'rare':'pickup')
    }
  }
}
