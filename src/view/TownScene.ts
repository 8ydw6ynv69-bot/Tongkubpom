import {GameAudio} from "../audio/game.ts"
import {mountHud,mountView} from './MountView.ts'
import {petHud} from './PetHud.ts'
import {petView} from './PetView.ts'
import { releaseProfile, timedRecovery } from '../character/casting.ts'
import { groundShadow } from './shadow.ts'
import { hdAction } from '../character/assets.ts'
import { QuestBook } from '../simulation/quests.ts'
import { guild,guildHud } from './GuildHud.ts'
import {townPlan} from '../simulation/supply.ts'
import {reasons,type Reason} from '../simulation/auto.ts'
import { keeper,warehouseHud } from './WarehouseHud.ts'
import { merchant,shopHud } from './ShopHud.ts'
import { blacksmith,blacksmithHud } from './BlacksmithHud.ts'
import { wearer } from '../simulation/equipment.ts'
import { initial } from '../simulation/status.ts'
import { Ground } from '../simulation/loot.ts'
import { Inventory,type InventorySave } from '../simulation/items.ts'
import { inventoryHud } from './InventoryHud.ts'
import { jobHall } from '../simulation/jobs.ts'
import { jobHud } from './JobHud.ts'
import { statusHud } from './StatusHud.ts'
import { Progression } from '../simulation/progression.ts'
import { autoHud } from './AutoHud.ts'
import { classPreset, defaults, copyConfig, newReport } from '../simulation/auto.ts'
import Phaser from 'phaser'
import { controls } from '../controls.ts'
import { characterSave, clampZoom, minZoom, maxZoom, createAutosave, type Settings } from '../persistence.ts'
import { createWalker } from '../simulation/navigation.ts'
import type { Point } from '../simulation/movement.ts'
import { portalAt, portals, maps, type MapId } from '../simulation/maps.ts'
import { battleView } from './BattleView.ts'
import { Session } from '../simulation/session.ts'
import { createCombat, type Combat } from '../simulation/combat.ts'
import { distance } from '../simulation/entities.ts'
import { silverhaven, townCanvas, exits } from "./silverhaven.ts"
import { origin, town as townLayout, type Kind } from '../simulation/town.ts'
import { Pixels } from './pixels.ts'
import { atmosphere } from './atmosphere.ts'
import { environment } from './environment.ts'
import { meadowHD, meadowCanvas } from './meadowHD.ts'
import { crown } from './greenleaf.ts'
import { paintMeadow, paintPortal } from './ground.ts'
import { frames, paintProp } from './props.ts'
import { paintHero } from './hero.ts'

import { novice, type Facing } from '../character/manifest.ts'
import { createCharacter, queueAtlas, portrait } from '../character/renderer.ts'
import { facingFor } from '../character/pose.ts'

// Canvas cameras normally submit every image, including offscreen trees.
class Scenery extends Phaser.GameObjects.Image {
  override willRender(camera: Phaser.Cameras.Scene2D.Camera) {
    const view = camera.worldView
    const x = this.x - this.displayOriginX*this.scaleX, y = this.y - this.displayOriginY*this.scaleY
    return x < view.right + 1 && x + this.displayWidth > view.left - 1 &&
      y < view.bottom + 1 && y + this.displayHeight > view.top - 1 && super.willRender(camera)
  }
}

const walkCycle = [0, 1, 0, -1]

export class TownScene extends Phaser.Scene {
  private shadow!: Phaser.GameObjects.Image
  private player!: Phaser.GameObjects.Image | Phaser.GameObjects.Container
  private character: ReturnType<typeof createCharacter> = null
  private facing: Facing = 'S'
  private preferences = copyConfig(defaults)
  private report = newReport()
  private refreshAuto!: ()=>void
  private quests:QuestBook
  private refreshQuest!:()=>void
  private progression:Progression
  private grounds=new Map<MapId,Ground>()
  private ground:Ground
  private steed!:ReturnType<typeof mountView>
  private stable!:ReturnType<typeof mountHud>
  private companion!:ReturnType<typeof petView>
  private pets!:ReturnType<typeof petHud>
  private bagHud!:ReturnType<typeof inventoryHud>
  private session:Session
  private career!:ReturnType<typeof jobHud>
  private characterId?:string
  private status!:ReturnType<typeof statusHud>
  private suspended = false
  private fight?: Combat
  private battle?: ReturnType<typeof battleView>
  private area: MapId
  private soundscape=new GameAudio()
  private armed = false
  private loading = false
  private mapObjects: Phaser.GameObjects.GameObject[] = []
  private zoom: number
  private walker: ReturnType<typeof createWalker>
  private save: ReturnType<typeof createAutosave>
  private controller!: ReturnType<typeof controls>
  private marker!: Phaser.GameObjects.Image
  private debug = new URLSearchParams(location.search).get('debug') === '1' ? document.querySelector('#debug') : null
  private lastHud = 0
  private lastDebug = 0
  private facingBack = false
  private walkingTime = 0
  private sampleMs = 0
  private sampleFrames = 0
  private scenery: Phaser.GameObjects.Image[] = []

  private panel?:{open:boolean,god:boolean}

  constructor(private settings: Settings, private display: { density: number }) {
    super('silverhaven')
    this.zoom = settings.saved.zoom
    this.area = settings.saved.map ?? 'silverhaven'
    this.walker = createWalker(maps[this.area], settings.saved.position)
    if(settings.saved.auto)this.preferences=settings.saved.auto
    this.characterId=settings.saved.characterId
    this.quests=new QuestBook(settings.saved.journal)
    this.progression=Progression.restore(settings.saved.progression,settings.saved.job)
    const owner=wearer(this.progression.level,this.progression.job.profile.id,settings.saved.attributes??initial)
    this.ground=new Ground(Inventory.restore(settings.saved.inventory,Date.now(),owner))
    this.session=new Session(this.progression.level,settings.saved.attributes,this.ground.bag,settings.saved.pets,settings.saved.mounts)
    this.session.bindJob(this.progression.job)
    this.save = createAutosave(value=>{
      const record=characterSave({...value,mounts:this.session.mounts.snapshot(),pets:this.session.pets.snapshot()},this.preferences,this.progression,this.session.attributes,this.ground.bag)
      if(this.characterId)record.characterId=this.characterId
      record.journal=this.quests.snapshot()
      settings.write(record)
    })
  }

  private texture(key: string, width: number, height: number, paint: (p: Pixels) => void, anchor = height / 2) {
    const texture = this.textures.createCanvas(key, width, height)!
    const ctx = texture.getContext()
    ctx.translate(width/2, anchor)
    paint(new Pixels(ctx))
    texture.refresh()
    return texture.canvas
  }

  private propTexture(kind: Kind) {
    const [width, above, below] = frames[kind]
    return this.texture(kind, width, above + below, p => paintProp(p, kind), above)
  }

  preload() { queueAtlas(this, novice,this.progression.job.profile.id) }

  private readonly lowVfx=new URLSearchParams(location.search).get('vfx')==='low'
  private ambient?:ReturnType<typeof atmosphere>
  private releaseWorld?:()=>void
  private drawMap() {
    for (const image of this.mapObjects) {
      this.tweens.killTweensOf(image)
      image.destroy()
    }
    for(const prop of this.scenery)prop.destroy()
    this.releaseWorld?.()
    this.mapObjects.length = this.scenery.length = 0
    const area = maps[this.area]
    const town = area.id === 'silverhaven'
    document.querySelector('.location strong')!.textContent = area.title
    document.querySelector('.location small')!.textContent = area.label
    const preview=area.id==='greenleaf_meadow'
    const treeKey=preview?'green-tree':'tree'
    if(preview)this.texture(treeKey,160,196,p=>{
      p.ctx.scale(2,2)
      crown(p)
    },172)
    const tree = this.textures.get(treeKey).getSourceImage() as HTMLCanvasElement
    if (town) {
      this.textures.createCanvas(area.id,townCanvas.width,townCanvas.height)
    } else if(preview){
      this.textures.createCanvas(area.id,meadowCanvas.width,meadowCanvas.height)
    } else if (!this.textures.exists(area.id)) this.texture(area.id, 1320, 960, p => {
      paintMeadow(p)
      for (const { x, y, base } of area.props) {
        if(!preview && base)p.oval(x+4, y+3, base.width/2+5, base.height/2+3, '#35243547')
      }
      // Stamp the forest outside the walkable boundary from the same tree texture.
      for (let y=-400; y<=480; y+=44) for (let x=-620; x<=620; x+=48) {
        if (Math.abs(x)<479 && y>=-279 && y<390) continue
        p.ctx.drawImage(tree, x-40+p.random(10), y-frames.tree[1]+p.random(8),80,98)
      }
    })
    const background=this.add.image(0,0,area.id).setTint(area.tint??0xffffff).setDepth(-1000)
    if(preview)background.setOrigin(0).setPosition(meadowCanvas.x,meadowCanvas.y)
    if(town){
      background.setOrigin(0).setPosition(townCanvas.x,townCanvas.y)
      for(const {labelCenter:[x,y]} of exits){
        this.mapObjects.push(this.add.text(x!-origin.x,y!-origin.y,'ปิด · CLOSED',{
          font:'bold 11px system-ui', color:'#ffe3ad', backgroundColor:'#392d2ceb',
          resolution:2, padding:{x:7,y:3},
        }).setOrigin(.5).setDepth(450))
      }
    }
    this.mapObjects.push(background)
    for (const { x, y, kind } of area.props) {
      if (!this.textures.exists(kind)) this.propTexture(kind)
      const image = this.add.existing(new Scenery(this,x,y,preview?treeKey:kind)).setDepth(y)
      if(town){
        const width=townLayout.props[this.scenery.length]!.w
        // A narrow placeholder banner stands in for each wide gate until decode.
        image.setOrigin(.5,1).setScale(Math.min(2.25,width/image.width))
      } else image.setDisplayOrigin(image.width / 2, frames[kind][1])
      this.scenery.push(image)
      if(preview){
        image.setScale(.5).setDisplayOrigin(80,172)
        this.mapObjects.push(groundShadow(this,84).setPosition(x+5,y+1))
      }
    }
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const low=this.display.density===1 || reduced || this.lowVfx
    this.ambient=reduced?undefined:atmosphere(this,area.id,this.scenery)
    if(this.ambient)this.mapObjects.push(this.ambient.layer)
    const ground=this.textures.get(area.id) as Phaser.Textures.CanvasTexture
    const release=town ? silverhaven(this,ground,this.scenery,()=>this.revealScenery(this.walker.position)) : preview ? meadowHD(this,ground,this.scenery,()=>this.revealScenery(this.walker.position)) : environment(this,area.id,ground,this.scenery,low)
    this.releaseWorld=()=>{
      release?.()
      this.textures.remove(area.id)
      if(preview)this.textures.remove(treeKey)
    }

    for(const {at,to} of portals(this.area)){
      const portal = this.add.image(at.x,at.y,'portal').setDisplayOrigin(32,61).setDepth(at.y-1)
      const label = this.add.text(at.x,at.y-(town?65:41),maps[to].title+' ›', {
        font:'bold 12px system-ui', color:'#fff2c4', backgroundColor:'#132f41ed',
        padding:{x:6,y:2}, resolution:2,
      }).setOrigin(.5,1).setDepth(450)
      this.mapObjects.push(portal,label)
    }
    if (area.id!=='silverhaven') {
      this.ground=this.grounds.get(area.id)??new Ground(this.ground.bag)
      this.grounds.set(area.id,this.ground)
      this.fight = createCombat(this.walker,{field:area.id,quests:this.quests,
        ...(import.meta.env.GM_TEST ? {invulnerable:()=>!!this.panel?.god} : {}),
        ground:this.ground,session:this.session,report:this.report,progression:this.progression})
      this.battle = battleView(this,this.fight,low)
      return
    }
    for(const npc of [jobHall,blacksmith,merchant,keeper,guild]){
      this.mapObjects.push(groundShadow(this,30).setPosition(npc.x,npc.y))
    }
    const mentor=this.add.image(jobHall.x,jobHall.y,novice.fallback).setDisplayOrigin(20,61).setDepth(jobHall.y)
    const hall=this.add.text(jobHall.x,jobHall.y-40,'Job Hall  ◆  ครูฝึก',{
      font:'bold 12px system-ui',color:'#fff2c4',backgroundColor:'#132f41ed',padding:{x:6,y:2},resolution:2,
    }).setOrigin(.5,1).setDepth(450)
    const smith=this.add.image(blacksmith.x,blacksmith.y,novice.fallback)
      .setDisplayOrigin(20,61).setFlipX(true).setDepth(blacksmith.y)
    const forge=this.add.text(blacksmith.x,blacksmith.y-40,'Blacksmith · ตีบวก · คราฟ',{
      font:'bold 12px system-ui',color:'#ffda86',backgroundColor:'#132f41ed',padding:{x:6,y:2},resolution:2,
    }).setOrigin(.5,1).setDepth(450)
    const vendor=this.add.image(merchant.x,merchant.y,novice.fallback)
      .setDisplayOrigin(20,61).setDepth(merchant.y)
    const shop=this.add.text(merchant.x,merchant.y-40,'Shop · ร้านค้า',{
      font:'bold 12px system-ui',color:'#9debd6',backgroundColor:'#132f41ed',padding:{x:6,y:2},resolution:2,
    }).setOrigin(.5,1).setDepth(450)
    const clerk=this.add.image(keeper.x,keeper.y,novice.fallback)
      .setDisplayOrigin(20,61).setDepth(keeper.y)
    const warehouse=this.add.text(keeper.x,keeper.y-40,'Warehouse · คลัง',{
      font:'bold 12px system-ui',color:'#9debd6',backgroundColor:'#132f41ed',padding:{x:6,y:2},resolution:2,
    }).setOrigin(.5,1).setDepth(450)
    const guide=this.add.image(guild.x,guild.y,novice.fallback)
      .setDisplayOrigin(20,61).setTint(0x94f7df).setDepth(guild.y)
    const board=this.add.text(guild.x,guild.y-40,'Adventurer Guild · ภารกิจ',{
      font:'bold 12px system-ui',color:'#9debd6',backgroundColor:'#132f41ed',padding:{x:6,y:2},resolution:2,
    }).setOrigin(.5,1).setDepth(450)
    this.mapObjects.push(guide,board,mentor,hall,smith,forge,vendor,shop,clerk,warehouse)
    if(reduced)return
    const fountain = area.props.find(prop => prop.kind === 'fountain')!
    const sparkles = [[-17,-68], [12,-94], [41,-34], [-32,-38]] as const
    for (const [i, [x, y]] of sparkles.entries()) {
      const glint = this.add.image(fountain.x+x,fountain.y+y,'glint')
        .setDepth(fountain.y+1).setScale(0)
      this.mapObjects.push(glint)
      this.tweens.add({ targets: glint, scale: 1, duration: 430, delay: i*310,
        yoyo: true, repeat: -1, repeatDelay: 980 })
    }
  }

  private tripActive=false
  private writeBatch!:(inventory:InventorySave,done:(ok:boolean)=>void)=>void

  private cancelTrip(reason:Reason){
    if(!this.tripActive)return
    this.tripActive=false
    this.report.reason=reason
    const notice=document.createElement('output')
    notice.className='panel farm-notice'
    notice.textContent='AUTO · '+reasons[reason]
    document.body.append(notice)
    window.setTimeout(()=>notice.remove(),5000)
  }

  private resupply(trip:NonNullable<Combat['auto']['trip']>){
    const origin=this.area
    const position={...this.walker.position}
    this.tripActive=true
    this.fight?.auto.stop('town')
    this.travel('silverhaven',maps.silverhaven.spawn,false,()=>{
      if(!this.tripActive || document.hidden)return this.cancelTrip('pause')
      const plan=townPlan(this.ground.bag,trip.config.supply,this.report.spent,this.area)
      if(typeof plan==='string')return this.cancelTrip(plan)
      this.writeBatch(plan.data,ok=>{
        if(!ok || !plan.commit())return this.cancelTrip('write')
        this.report.gold+=plan.net
        this.report.spent+=plan.cost
        if(!this.tripActive || document.hidden)return this.cancelTrip('pause')
        this.travel(origin,position,false,()=>{
          if(this.tripActive && !document.hidden && this.fight)
            this.fight.auto.start(trip.config,this.fight.time,trip)
          this.tripActive=false
        })
      })
    })
  }

  private travel(to: MapId, landing: Point, defeated=false,arrived?:()=>void) {
    if (this.loading) return
    this.loading = true
    this.fight?.leave()
    this.status.close()
    this.session.mounts.dismiss()
    this.stable.close()
    this.steed.hide()
    this.placePlayer(this.walker.position)
    this.pets.close()
    this.companion.hide()
    this.bagHud.close()
    this.career.close()
    if (defeated) {
      this.session = new Session(this.progression.level,this.session.attributes,this.ground.bag,this.session.pets.snapshot(),this.session.mounts.snapshot())
      this.session.bindJob(this.progression.job)
    }
    this.battle?.destroy()
    this.battle = undefined
    this.fight = undefined
    this.refreshAuto()
    this.player.alpha = 1
    this.walker.cancel()
    this.marker.visible = false
    const overlay = document.querySelector<HTMLElement>('#travel')!
    overlay.textContent = (defeated?'พ่ายแพ้ · กลับสู่':'กำลังเดินทาง · ')+maps[to].title
    overlay.hidden = false
    if(defeated){
      // Fade during the existing return timer. No animation callback controls respawn.
      overlay.animate([{opacity:0},{opacity:1}],300)
      this.tweens.add({targets:[this.player,this.shadow],alpha:0,duration:240})
    }
    this.save.changed(landing,this.zoom,to)
    this.save.flush()
    this.time.delayedCall(defeated?2000:220, () => {
      this.controller.reset()
      this.area = to
      this.walker = createWalker(maps[to],landing)
      this.shadow.alpha = this.player.alpha = 1
      this.walkingTime = 0
      this.armed = false
      this.drawMap()
      this.placePlayer(landing)
      this.centerCamera()
      this.loading = false
      overlay.hidden = true
      arrived?.()
    })
  }

  private centerCamera() {
    const b = maps[this.area].bounds
    const camera=this.cameras.main
    if(this.area==='silverhaven')camera.setBounds(townCanvas.x,townCanvas.y,townCanvas.width,townCanvas.height)
    else camera.setBounds(b.x-180,b.y-144,b.width+360,b.height+288)
    camera.centerOn(this.player.x,this.player.y-14)
  }

  private showProgress(gain=0, levelUp=false) {
    const {level,exp,required}=this.progression
    const bar=document.querySelector<HTMLElement>('#experience')!
    bar.style.setProperty('--ratio',String(required ? exp/required : 1))
    bar.querySelector('span')!.textContent='Lv.'+level+' · '+(required
      ? 'EXP '+exp+'/'+required+' · '+Math.floor(100*exp/required)+'%' : 'MAX LEVEL')
    if(!gain)return
    const message=document.querySelector<HTMLElement>('#reward')!
    message.textContent=(levelUp ? 'LEVEL UP!  Lv.'+level+'\n' : '')+'+'+gain+' EXP'
    message.classList.toggle('level-up',levelUp)
    message.animate([{opacity:1,transform:'translateY(0)'},{opacity:1,offset:.65},
      {opacity:0,transform:'translateY(-28px)'}],levelUp ? 1450 : 900)
  }

  create() {
    this.showProgress()
    if(!this.textures.exists(novice.fallback))this.texture(novice.fallback,40,72,p=>paintHero(p,false,0),61)
    this.propTexture('tree')
    this.texture('portal',64,84,paintPortal,61)
    this.texture('glint', 12, 12, p => {
      p.diamond(0,0,4,1,'#ffffff')
      p.diamond(0,0,1,5,'#ffffff')
    })
    this.drawMap()
    const saveSettings=()=>{
      this.save.changed(this.walker.position,this.zoom,this.area)
      this.save.flush()
    }
    this.steed=mountView(this)
    this.stable=mountHud(()=>this.session,this.ground.bag,()=>this.progression.level,()=>this.loading,saveSettings)
    this.companion=petView(this)
    this.pets=petHud(()=>this.session.pets,this.ground.bag,()=>this.loading,saveSettings)
    this.refreshAuto = autoHud(()=>this.fight,this.preferences,saveSettings)
    this.status=statusHud(this.progression,()=>this.session,
      ()=>this.loading || (this.fight?.statusLocked ?? this.session.inCombat),saveSettings)
    const saveJob=()=>{
      this.preferences.skills=this.preferences.skills.filter(id=>this.progression.job.unlocked(id))
      saveSettings()
      return true
    }
    const locked=()=>this.loading || (this.fight?.statusLocked ?? this.session.inCombat)
    const writeInventory=(inventory:InventorySave,done:(ok:boolean)=>void,
      claim?:NonNullable<ReturnType<QuestBook['plan']>>)=>{
      // Drain older movement saves and freeze simulation until IndexedDB commits.
      this.save.flush()
      this.loading=true
      const record=characterSave({version:7,mounts:this.session.mounts.snapshot(),pets:this.session.pets.snapshot(),journal:this.quests.snapshot(),map:this.area,position:this.walker.position,
        zoom:this.zoom,characterId:this.characterId},this.preferences,this.progression,
        this.session.attributes,this.ground.bag)
      if(claim){
        record.progression=claim.progression
        record.journal=claim.journal
      }
      this.settings.write({...record,inventory},ok=>{
        this.loading=false
        done(ok)
      })
    }
    this.writeBatch=writeInventory
    const pauseTrip=()=>this.cancelTrip('pause')
    for(const event of ['blur','pagehide','resize'])window.addEventListener(event,pauseTrip)
    document.addEventListener('visibilitychange',pauseTrip)
    const takeOver=()=>this.cancelTrip('manual')
    window.addEventListener('keydown',takeOver,true)
    window.addEventListener('pointerdown',takeOver,true)
    const guildPanel=guildHud(this.quests,this.progression,this.ground.bag,()=>this.area,saveSettings,(plan,done)=>{
      const before=this.progression.level
      writeInventory(plan.inventory,ok=>{
        if(ok&&!plan.commit())return window.location.reload()
        if(ok)this.showProgress(plan.gain,this.progression.level>before)
        done(ok)
      },plan)
    })
    this.refreshQuest=guildPanel.refresh
    const openWarehouse=warehouseHud(this.ground.bag,()=>this.area,writeInventory)
    const openShop=shopHud(this.ground.bag,()=>this.area,saveSettings)
    const openSmith=blacksmithHud(this.ground.bag,()=>this.session,()=>this.area,saveSettings,{locked,writeInventory,progression:this.progression})
    this.bagHud=inventoryHud(this.ground.bag,()=>this.session.player,()=>{
      this.character?.equip(this.session.equipped,this.ground.bag.hideAccessory)
      saveSettings()
    },{session:()=>this.session,progression:this.progression,locked,writeInventory,
       preview:(canvas,worn)=>{
         portrait(this,novice,canvas,worn,this.progression.job.profile.id,this.ground.bag.hideAccessory)
         if(this.load.isLoading())this.load.once('complete',()=>{
           portrait(this,novice,canvas,this.session.equipped,this.progression.job.profile.id,this.ground.bag.hideAccessory)
         })
       }})
    this.career=jobHud(this.progression,locked,id=>{
      if(this.loading || !this.progression.job.advance(this.progression.level,this.area,id,true,
        ()=>this.fight?.auto.stop('off')))return false
      const job=this.progression.job
      this.ground.bag.issueStarter(wearer(this.progression.level,job.profile.id,this.session.attributes))
      this.session.bindJob(job)
      this.character?.equip(this.session.equipped,this.ground.bag.hideAccessory)
      if(job.first)Object.assign(this.preferences,classPreset(job,this.preferences))
      else if(!job.warrior){
        this.preferences.skills=job.kit.active.filter(key=>job.unlocked(key))
        this.preferences.farm.conditions=[]
      }
      return saveJob()
    },draft=>this.session.train(draft,locked()) && saveJob())
    this.shadow=groundShadow(this)
    this.character = createCharacter(this,novice)
    if (this.character) {
      this.character.quality.shadow=false
      this.character.equip(this.session.equipped,this.ground.bag.hideAccessory)
      this.character.update(this.facing,'idle',0,'locomotion',this.progression.job.profile.id)
      this.player = this.character.root
    } else {
      for (const back of [false,true]) for (const step of [-1,0,1]) {
        if(this.textures.exists(`hero-${back}-${step}`))continue
        this.texture(`hero-${back}-${step}`,40,72,p=>paintHero(p,back,step),61)
      }
      this.player = this.add.image(0,0,novice.fallback).setDisplayOrigin(20,61)
    }
    this.placePlayer(this.walker.position)
    const camera = this.cameras.main
    camera.setZoom(this.zoom * this.display.density).startFollow(this.shadow, false, 1, 1, 0, 14)
    this.centerCamera()
    this.scale.on('resize', () => camera.centerOn(this.shadow.x, this.shadow.y - 14))

    this.texture('destination', 32, 24, p => {
      p.oval(0, 0, 12, 6, '#193749bb')
      p.oval(0, 0, 11, 5, '#fff2a6')
      p.ctx.globalCompositeOperation = 'destination-out'
      p.oval(0, 0, 9, 4, '#fff')
      p.ctx.globalCompositeOperation = 'source-over'
      p.diamond(0, 0, 4, 3, '#18314b')
      p.diamond(0, 0, 3, 2, '#7fffff')
    })
    this.marker = this.add.image(0, 0, 'destination').setDepth(500).setVisible(false)
    const scale = document.querySelector<HTMLButtonElement>('#scale')!
    const closer = document.querySelector<HTMLButtonElement>('#closer')!
    const farther = document.querySelector<HTMLButtonElement>('#farther')!
    const showZoom = () => {
      scale.textContent = Math.round(this.zoom * 100) + '%'
      closer.disabled = this.zoom >= maxZoom
      farther.disabled = this.zoom <= minZoom
    }
    showZoom()
    let zoomTimer: ReturnType<typeof setTimeout> | undefined
    const cancel = () => {
      this.walker.cancel()
      this.fight?.command({kind:'cancel'})
    }
    const attack = () => this.fight?.command({kind:'attack'})
    document.querySelector('#attack')!.addEventListener('click',attack)
    document.querySelector('#clear')!.addEventListener('click',cancel)
    window.addEventListener('keydown',e=>{
      if (!this.fight || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (e.code==='Escape') cancel()
      if (e.code==='Space') {
        e.preventDefault()
        attack()
      }
    })
    this.controller = controls(this.game.canvas, {
      cancel,
      interrupt: () => {
        this.fight?.auto.stop('pause')
        cancel()
        this.save.flush()
      },
      tap: (screenX, screenY) => {
        if (this.loading) return
        const point = camera.getWorldPoint(screenX, screenY)
        if(this.area==='silverhaven'&&Math.abs(point.x-guild.x)<(point.y<guild.y-38?88:24)
          &&point.y>guild.y-64&&point.y<guild.y+6){
          this.walker.cancel()
          guildPanel.open()
          return
        }
        if(this.area==='silverhaven' && point.x<138 && Math.abs(point.x-keeper.x)<(point.y<keeper.y-38?62:24)
          && point.y>keeper.y-64 && point.y<keeper.y+6){
          this.walker.cancel()
          openWarehouse()
          return
        }
        if(this.area==='silverhaven' && Math.abs(point.x-merchant.x)<(point.y<merchant.y-38?48:24)
          && point.y>merchant.y-64 && point.y<merchant.y+6){
          this.walker.cancel()
          openShop()
          return
        }
        if(this.area==='silverhaven' && Math.abs(point.x-blacksmith.x)<(point.y<blacksmith.y-38?62:24)
          && point.y>blacksmith.y-64 && point.y<blacksmith.y+6){
          this.walker.cancel()
          openSmith()
          return
        }
        if(this.area==='silverhaven' && Math.abs(point.x-jobHall.x)<(point.y<jobHall.y-38?58:24)
          && point.y>jobHall.y-64 && point.y<jobHall.y+6) {
          this.walker.cancel()
          this.career.trainer()
          return
        }
        if (this.fight) {
          const radius = Math.max(22,24*this.scale.width/this.game.canvas.clientWidth/camera.zoom)
          const pile=this.ground.near(point,radius)
          if(pile){
            this.marker.visible=false
            if(!this.fight.command({kind:'pickup',id:pile.id}))this.bagHud.notify('เข้าถึงของไม่ได้')
            return
          }
          const enemy = this.fight.pick(point,radius)
          if (enemy) {
            this.marker.visible = false
            if (this.fight.player.target === enemy.id) attack()
            else this.fight.command({kind:'select',id:enemy.id})
            return
          }
        }
        const portalTap = portals(this.area).find(({at})=>distance(point,at) < 27 || (Math.abs(point.x-at.x)<40 && point.y<at.y && point.y>at.y-(this.area==='silverhaven'?86:65)))
        const goal = portalTap ? portalTap.at : { x: point.x, y: point.y }
        if (portalTap) this.armed = true
        if (this.fight ? this.fight.command({kind:'walk',point:goal}) : this.walker.select(goal)) {
          this.marker.setPosition(goal.x, goal.y).setVisible(true)
        } else {
          this.marker.setVisible(false)
          const cross = this.add.text(goal.x, goal.y, '×', {
            font: 'bold 20px sans-serif', color: '#ff9b79', stroke: '#422132', strokeThickness: 3,
          }).setOrigin(0.5).setDepth(500)
          this.tweens.add({ targets: cross, alpha: 0, duration: 480, onComplete: () => cross.destroy() })
        }
      },
      zoom: factor => {
        if (this.loading) return
        const zoom = factor === 0 ? 1 : clampZoom(this.zoom * factor)
        if (zoom === this.zoom) return
        this.zoom = zoom
        camera.setZoom(zoom * this.display.density)
        showZoom()
        this.save.changed(this.walker.position, zoom, this.area)
        clearTimeout(zoomTimer)
        zoomTimer = setTimeout(this.save.flush, 300)
      },
    })
    document.addEventListener('visibilitychange',()=>{this.suspended = true})
    window.addEventListener('pageshow',()=>{this.suspended = true})
    if(import.meta.env.GM_TEST)void import('../gm/panel.ts').then(({mount})=>{
      this.panel=mount({
        ready:()=>!this.loading, pause:()=>this.controller.reset(),
        fight:()=>this.fight, session:()=>this.session, bag:this.ground.bag,
        travel:to=>this.travel(to,maps[to].spawn), save:saveSettings,
        snapshot:()=>characterSave({version:7,mounts:this.session.mounts.snapshot(),pets:this.session.pets.snapshot(),journal:this.quests.snapshot(),map:this.area,position:this.walker.position,
          zoom:this.zoom,characterId:this.characterId},this.preferences,this.progression,
          this.session.attributes,this.ground.bag),
        write:this.settings.write,
      })
    })
    if (this.debug) this.debug.removeAttribute('hidden')
  }

  private updateAudio(){
    const bag=this.ground.bag
    this.soundscape.update(this.area,this.session,this.progression,bag.revision,bag.cooldown(Date.now()),this.fight??undefined)
  }

  update(time: number, delta: number) {
    if (document.hidden || this.loading || this.panel?.open) return
    if (this.suspended) { this.suspended = false; return }
    const camera = this.cameras.main
    // Step down once under sustained load. Keep viewport, world and user zoom identical.
    if (this.display.density === 2) {
      this.sampleMs += Math.min(delta, 150)
      this.sampleFrames++
      if (this.sampleMs >= 1200) {
        if (this.sampleFrames * 1000 / this.sampleMs < 48) {
          this.display.density = 1
          this.battle?.reduce()
          camera.setZoom(this.zoom)
          this.scale.resize(this.scale.width / 2, this.scale.height / 2)
        }
        this.sampleMs = this.sampleFrames = 0
      }
    }
    this.ambient?.update(time,this.display.density===1 || this.lowVfx)
    camera.setLerp(1 - Math.exp(-delta / 95))
    for(const ground of this.grounds.values()){
      if(ground!==this.ground)ground.advance(Math.min(.5,delta/1000))
    }
    let combatChanged=false
    const petRevision=this.session.pets.revision
    const before = this.walker.position
    const input = this.controller.read()
    if (this.fight) {
      const {total,level}=this.progression
      const beforeQuest=this.quests.revision
      const beforeJob=this.progression.job.total
      const bagRevision=this.ground.bag.revision
      this.fight.update(delta/1000,input)
      this.updateAudio()
      for(const receipt of this.fight.receipts)this.bagHud.received(receipt)
      this.fight.receipts.length=0
      if(total!==this.progression.total || beforeJob!==this.progression.job.total) {
        this.showProgress(this.progression.total-total,this.progression.level>level)
      }
      combatChanged=total!==this.progression.total || beforeJob!==this.progression.job.total ||
        beforeQuest!==this.quests.revision || bagRevision!==this.ground.bag.revision

      this.battle!.update()
      this.player.alpha=this.battle!.hero.alpha
      if (!this.fight.player.alive) return this.travel('silverhaven',maps.silverhaven.spawn,true)
      const trip=this.fight.auto.trip
      if(trip && !this.session.inCombat)return this.resupply(trip)
    } else {
      this.ground.advance(Math.min(.5,delta/1000))
      this.session.advance(Math.min(.5,delta/1000))
      this.updateAudio()
      this.walker.setMultiplier(this.session.mounts.multiplier)
      this.walker.update(input, delta / 1000)
    }
    if(combatChanged || petRevision!==this.session.pets.revision){
      this.save.changed(this.walker.position,this.zoom,this.area)
      this.save.flush()
    }
    this.companion.update(this.session.pets.active,this.walker.position,time,delta)
    if(time-this.lastHud>=125) {
      this.stable.refresh()
      this.pets.refresh()
      this.lastHud=time
      if(this.fight)this.refreshAuto()
      this.refreshQuest()
      this.bagHud.refresh()
      this.status.refresh()
      this.career.refresh()
    }
    const next = this.walker.position
    const gate=portalAt(this.area,next)
    if (!gate) this.armed = true
    else if (this.armed) {
      const {to,landing} = gate
      return this.travel(to,landing)
    }
    const dx = next.x - before.x, dy = next.y - before.y
    const walking = dx !== 0 || dy !== 0
    if (!this.walker.destination) this.marker.visible = false
    const wasWalking = this.walkingTime > 0
    this.walkingTime = walking ? this.walkingTime + delta : 0
    if (walking) {
      this.facing = facingFor(dx,dy,this.facing)
      this.placePlayer(next)
      this.save.changed(next, this.zoom, this.area)
    } else if (wasWalking) {
      this.save.flush()
    }
    if (!walking && this.area==='greenleaf_meadow')this.revealScenery(next)
    if (!this.battle)this.player.setPosition(next.x,next.y)
    if (this.battle) {
      const {x,y}=this.battle.hero
      this.player.setPosition(next.x+x,next.y+y)
    }
    if (this.fight) this.facing = this.fight.player.facing
    const riding=!!this.session.mounts.active
    this.player.y-=this.steed.update(riding,next,this.facing,this.walkingTime)
    if (this.character) {
      const skill = this.fight?.execution
      const now = this.fight?.time ?? 0
      const basic = this.fight?.player
      const pose = this.character.pose
      if (skill) {
        pose.stroke(skill.skill.animation, Math.min(1,(now-skill.start)/skill.skill.windup),
          Math.max(0,(now-skill.impact)/skill.skill.recovery))
      } else {
        pose.stroke('basic', basic?.impactAt == null ? 0 : 1-(basic.impactAt-now)/basic.stats.impact,0)
      }
      const job=this.progression.job.profile.id
      const releasing=!!releaseProfile(job)
      const timed=timedRecovery(job)
      const timing=skill ?? (timed && !walking && basic?.impactAt===null?this.battle?.recovery:undefined)
      this.character.update(this.facing,walking && !riding ? 'walk' : 'idle',delta,
        hdAction(basic,now,!!timing,job==='warrior'||timed?timing:undefined,releasing,job==='cook'),job)
    } else if (this.player instanceof Phaser.GameObjects.Image && (walking || wasWalking)) {
      if (walking) {
        this.facingBack = dy < -Math.abs(dx) * 0.414
        if (dx) this.player.flipX = dx < 0
      }
      const step = walkCycle[Math.floor(this.walkingTime / 100) % walkCycle.length]
      const frame = `hero-${this.facingBack}-${step}`
      if (this.player.texture.key !== frame) this.player.setTexture(frame)
    }
    this.battle?.paintEffects(this.character?.origin)
    if (this.debug && time - this.lastDebug >= 300) {
      this.lastDebug = time
      this.debug.textContent = `${Math.round(this.game.loop.actualFps)} FPS · ${next.x.toFixed(1)}, ${next.y.toFixed(1)}`
    }
  }

  private placePlayer(next: Point) {
    this.shadow.setPosition(next.x,next.y)
    this.player.setPosition(next.x, next.y)
    if (next.y !== this.player.depth) this.player.setDepth(next.y)

    this.revealScenery(next)
  }

  private revealScenery(next:Point){
    for (const image of this.scenery) {
      const dy = image.y - next.y
      const overlaps = image.depth > next.y && dy >= 0 && dy < image.displayOriginY*image.scaleY &&
        Math.abs(image.x - next.x) < image.displayWidth / 2 + (this.character ? 16 : 6)
      let reveal=overlaps
      if(this.area==='greenleaf_meadow' && this.fight && !reveal){
        for(const {unit} of this.fight.slots){
          const pos=unit.position
          if(unit.alive && image.depth>pos.y && image.y>=pos.y && image.y-pos.y<image.displayHeight &&
            Math.abs(image.x-pos.x)<image.displayWidth/2+16){reveal=true;break}
        }
      }
      image.alpha = reveal ? (this.area==='silverhaven' ? .48 : .38) : 1
    }
  }
}
