import { clown, clownSheets } from './clown.ts'
import { cook, cookSheets } from './cook.ts'
import { craftsman, craftsmanSheets } from './craftsman.ts'
import { hunter, hunterSheets } from './hunter.ts'
import { priest, priestSheets } from './priest.ts'
import { mage, mageSheets } from './mage.ts'
import { spellOrigin } from './assets.ts'
import { warrior, warriorSheets } from './warrior.ts'
import { knight, knightSheets } from './knight.ts'
import { punch, punchKey, beginner, atlas, hdKey } from './beginner.ts'
import { gear,type Loadout } from '../simulation/equipment.ts'
import { packWeapon, placement, profiles, supportContact, bodyCell, weaponFor, type Attachment, type Cell, type BodyPack, type Action } from './assets.ts'
import {accessory,paint,placementFor} from './accessories.ts'
import Phaser from 'phaser'
import { Appearance, canRender, usableFrame, validManifest, type Facing,
  type Manifest, type State } from './manifest.ts'
import { Pose, standard, type Quality } from './pose.ts'

const bodies:Partial<Record<string,BodyPack>>={beginner,knight,warrior,mage,priest,craftsman,hunter,clown,cook}
const beginnerSheets = [[hdKey,atlas],[punchKey,punch]] as const
const sheets=[...beginnerSheets,...knightSheets,...warriorSheets,...mageSheets,...priestSheets,...craftsmanSheets,...hunterSheets,...clownSheets,...cookSheets]
function outfit(job:string){
  if(job==='clown')return clownSheets
  if(job==='cook')return cookSheets
  if(job==='craftsman')return craftsmanSheets
  if(job==='hunter')return hunterSheets
  if(job==='priest')return priestSheets
  if(job==='mage')return mageSheets
  if(job==='warrior')return warriorSheets
  return job==='knight'?knightSheets:job==='beginner'?beginnerSheets:[]
}
export function queueAtlas(scene: Phaser.Scene, manifest: Manifest,job='') {
  for(const [key,data] of outfit(job)){
    if(!scene.textures.exists(key)){
      scene.load.atlas(key,'/characters/'+data.meta.image,data,{responseType:'blob',timeout:4500})
    }
  }
  if (validManifest(manifest) && !scene.textures.exists(manifest.atlas.key)) {
    scene.load.image(manifest.atlas.key, manifest.atlas.url, { responseType: 'blob', timeout: 4500 })
  }
}

function pages(scene:Phaser.Scene,job:string) {
  const valid=new Map<string,Phaser.Textures.Texture>()
  for(const [key,data] of outfit(job)){
    const size=data.meta.size
    if(!scene.textures.exists(key))continue
    const texture=scene.textures.get(key)
    const source=texture.getSourceImage()
    if(source.width!==size.w || source.height!==size.h)continue
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR)
    valid.set(key,texture)
  }
  return valid
}

// Shared back-to-front layout for both Phaser and the inventory canvas.
function layout(m:Manifest,pack:BodyPack,cell:Cell,held:ReturnType<typeof weaponFor>,
  layered:boolean,available:(cell:Cell)=>boolean){
  const body={sheet:cell.sheet,frame:cell.frame,pivot:pack.foot,x:pack.foot[0],y:pack.foot[1],
    mirror:cell.flip,angle:0,scale:1,slot:'body' as const}
  const layers:(typeof body | (Attachment & {scale:number,slot:'weapon'|'shield'}))[]=[body]
  function add(slot:'weapon'|'shield',part:Attachment & {scale:number}){
    const layer={...part,slot}
    if(part.depth==='back')layers.unshift(layer)
    else layers.push(layer)
  }
  const visual=held.visual
  const custom=packWeapon(pack,cell,held)
  if(custom){
    if(available(custom))add('weapon',custom)
  }else if(visual && held.family==='sword' && cell.sword){
    // There is no equippable shield yet. Pair a cosmetic guard with a compatible sword.
    if(cell.shield && available(cell.shield))add('shield',{...cell.shield,scale:1})
    if(available(cell.sword))add('weapon',placement(cell.sword,profiles.sword,visual.scale))
  }else if(visual && cell.grip && layered && usableFrame(m,visual.part)){
    const rect=m.atlas.parts[visual.part]!
    add('weapon',placement({...cell.grip,sheet:m.atlas.key,frame:visual.part,
      pivot:[rect[4]!,rect[5]!],mirror:cell.flip},profiles[held.family],visual.scale/m.atlas.density))
  }
  return layers
}

export function createCharacter(scene: Phaser.Scene, m: Manifest) {
  if (!validManifest(m)) return null
  const texture = scene.textures.exists(m.atlas.key) && scene.textures.get(m.atlas.key)
  const source = texture && texture.getSourceImage()
  const layered=!!source && canRender(m,source.width,source.height)
  if (texture && layered) {
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR)
    for (const [id, rect] of Object.entries(m.atlas.parts)) {
      if (usableFrame(m,id) && !texture.has(id)) texture.add(id,0,rect[0]!,rect[1]!,rect[2]!,rect[3]!)
    }
  }
  return new Character(scene,m,layered)
}

class Character {
  readonly root: Phaser.GameObjects.Container
  readonly pose: Pose
  readonly quality: Quality = { ...standard }
  private images = new Map<string,Phaser.GameObjects.Image>()
  readonly appearance: Appearance
  private manifest: Manifest
  private stack: string[] = []
  private scales=visualScales({})

  private hd: Phaser.GameObjects.Image
  private weapon: Phaser.GameObjects.Image
  private shield: Phaser.GameObjects.Image
  private sheets:ReturnType<typeof pages>
  private held=weaponFor({})
  private available:(cell:Cell)=>boolean
  private layered:boolean
  origin?:{x:number,y:number}
  private previousAction?:Action
  private job=''
  private guides?:Phaser.GameObjects.Graphics

  private syncPages(){
    const scene=this.root.scene
    const active=new Set<string>(outfit(this.job).map(([key])=>key))
    this.sheets=pages(scene,this.job)
    // A previous outfit may have finished after another promotion.
    for(const [key] of sheets){
      if(!active.has(key) && scene.textures.exists(key))scene.textures.remove(key)
    }
    this.appearance.dirty=true
  }

  private ornament:Phaser.GameObjects.Image
  private style:ReturnType<typeof accessory>
  private clock=0

  equip(worn:Loadout,hidden=false) {
    this.style=accessory(worn,hidden)
    legacyLayers(this.appearance,worn,hidden)
    this.ornament.visible=false
    if(this.style){
      const textures=this.root.scene.textures,key='accessory-'+this.style
      if(!textures.exists(key)){
        const page=textures.createCanvas(key,256,160)!
        paint(page.context,this.style)
        page.refresh()
      }
      this.ornament.setTexture(key)
    }
    this.held=weaponFor(worn)
    const visual=this.held.visual
    if(visual && !usableFrame(this.manifest,visual.part))this.held.visual=undefined
    applyWeapon(this.appearance,this.held)
    this.appearance.visible('offhand',!!worn.offHand)
    this.scales=visualScales(worn)
    this.appearance.dirty=true
  }

  constructor(scene: Phaser.Scene, m: Manifest, layered:boolean) {
    this.manifest = m
    this.appearance = new Appearance(m)
    this.root = scene.add.container().setScale(m.scale)
    this.pose = new Pose(m)
    this.layered=layered
    this.sheets=new Map()
    if(import.meta.env.DEV && new URLSearchParams(location.search).has('anchors')){
      this.guides=scene.add.graphics()
      this.root.add(this.guides)
    }
    this.available=cell=>!!this.sheets.get(cell.sheet)?.has(cell.frame)
    this.hd = new Phaser.GameObjects.Image(scene,0,0,layered?m.atlas.key:m.fallback).setVisible(false)
    this.ornament=new Phaser.GameObjects.Image(scene,0,0,this.hd.texture).setVisible(false)
    this.root.add([this.hd,this.ornament])
    this.weapon=new Phaser.GameObjects.Image(scene,0,0,this.hd.texture).setVisible(false)
    this.shield=new Phaser.GameObjects.Image(scene,0,0,this.hd.texture).setVisible(false)
    this.root.add([this.weapon,this.shield])
    if(!layered)return
    for (const name of Object.keys(m.parts)) {
      const image = new Phaser.GameObjects.Image(scene,0,0,m.atlas.key)
      this.images.set(name,image)
      this.root.add(image)
    }
  }

  update(facing: Facing, state: State, delta: number, action: Action='locomotion', job='') {
    if(this.job!==job){
      const scene=this.root.scene
      const changed=!!this.job
      this.job=job
      for(const image of [this.hd,this.weapon,this.shield])image.setTexture(this.manifest.fallback)
      this.syncPages()
      if(changed && outfit(job).length){
        queueAtlas(scene,this.manifest,job)
        scene.load.once('complete',()=>this.syncPages())
        scene.load.start()
      }
    }
    this.clock=(this.clock+Math.min(delta,100))%6000
    const turned = facing !== this.pose.facing
    const changed=this.previousAction!==action
    this.previousAction=action
    if (!this.pose.advance(facing,state,delta,this.quality,this.appearance.dirty || changed)) return
    this.origin=undefined
    const m = this.manifest
    const order = m.clips[state].order[facing]
    const refresh = turned || this.appearance.dirty || this.stack !== order
    this.appearance.dirty = false
    this.stack = order
    const guide=import.meta.env.DEV ? this.guides : undefined
    if(import.meta.env.DEV && guide){
      this.root.bringToTop(guide)
      guide.clear().lineStyle(4,0x00ffff).strokeEllipse(0,0,36/m.scale,12/m.scale)
        .fillStyle(0x00ffff).fillCircle(0,0,6)
    }
    const ornament=this.ornament
    const motion=this.style && this.style!=='ninja' ? Math.sin(this.clock*Math.PI/(this.style==='fox'?1000:600))*this.quality.wingMotion:0
    const mount=this.style && placementFor(this.style,facing,this.pose.idleLift,motion)
    ornament.visible=!!mount?.visible
    if(mount)ornament.setPosition(mount.x,mount.y).setRotation(mount.angle).setScale(mount.sx,mount.sy)
    const pack=bodies[job]
    if (pack || !this.layered) {
      if (!this.hd.visible) {
        for (const image of this.images.values()) image.visible=false
        this.root.moveTo(this.hd,0)
        this.hd.visible=true
      }
      const cell=pack && bodyCell(pack,facing,state,this.pose.frame,action,pack.clips.cast?'cast':this.held.motion,this.available)
      this.weapon.visible=this.shield.visible=false
      if(!pack || !cell){
        this.root.sendToBack(ornament)
        this.hd.setTexture(m.fallback).setFlipX(false).setOrigin(.5,61/72).setScale(1/m.scale)
        return
      }
      const [fx,fy]=pack.foot
      if(cell.release)this.origin={x:(cell.release[0]!-fx)*m.scale,y:(cell.release[1]!-fy)*m.scale}
      const breath = action==='locomotion' && state==='idle' ? 1 + this.pose.idleLift/fy : 1
      const layers=layout(m,pack,cell,this.held,this.layered,this.available)
      // Insert in display order so a turn cannot shift an already sorted layer.
      const surface=mount?.depth==='surface' && (this.style==='ninja' || layers[0]?.slot==='body')
      let index=0
      if(mount && !surface){
        if(this.root.getIndex(ornament)!==0)this.root.sendToBack(ornament)
        index++
      }
      for(const layer of layers){
        const image=layer.slot==='body'?this.hd:this[layer.slot]
        if(image.texture.key!==layer.sheet)image.setTexture(layer.sheet,layer.frame)
        else image.setFrame(layer.frame)
        image.setVisible(true).setDisplayOrigin(layer.pivot[0]!,layer.pivot[1]!)
          .setPosition(layer.x-fx,(layer.y-fy)*breath).setRotation(layer.angle)
          .setScale(layer.mirror?-layer.scale:layer.scale,layer.slot==='body'?breath:layer.scale)
        if(layer.slot==='weapon'){
          const point=spellOrigin(layer)
          if(point){
            this.origin={x:(point.x-fx)*m.scale,y:(image.y+point.y-layer.y)*m.scale}
            if(guide)guide.lineStyle(3,0x99ffff).strokeCircle(point.x-fx,image.y+point.y-layer.y,10)
          }
        }
        if(import.meta.env.DEV && guide && layer.slot!=='body'){
          guide.fillStyle(layer.slot==='weapon'?0xffcc00:0xff55bb).fillCircle(image.x,image.y,7)
          if(layer.secondary)guide.fillStyle(0xff55bb)
            .fillCircle(layer.secondary.x-fx,(layer.secondary.y-fy)*breath,7)
          const contact=supportContact(layer)
          if(contact)guide.lineStyle(4,0xffffff).strokeCircle(contact.x-fx,image.y+contact.y-layer.y,10)
        }
        if(this.root.getIndex(image)!==index)this.root.moveTo(image,index)
        index++
        if(surface && layer.slot==='body'){
          if(this.root.getIndex(ornament)!==index)this.root.moveTo(ornament,index)
          index++
        }
      }
      return
    }
    if(import.meta.env.DEV && guide){
      const {handR,handL}=this.pose.points
      guide.fillStyle(0xffcc00).fillCircle(handR.x,handR.y,7)
        .fillStyle(0xff55bb).fillCircle(handL.x,handL.y,7)
    }
    const restore = this.hd.visible
    this.hd.visible=false
    this.weapon.visible=this.shield.visible=false
    let index = 0
    if(refresh || restore)this.root.sendToBack(ornament)
    for (const key of order) {
      const image = this.images.get(key)
      if (!image) continue
      const part = m.parts[key]!
      if (refresh || restore) {
        if(mount && key===(mount.depth==='surface'?'collar':'tail'))this.root.moveTo(ornament,index++)
        this.root.moveTo(image,index++)
        const frame = this.appearance.frame(key,this.pose.view)
        image.visible = !!frame &&
          (part.layer !== 'shadow' || this.quality.shadow) && (part.layer !== 'aura' || this.quality.effects)
        if (frame) {
          const rect = m.atlas.parts[frame]!
          image.setFrame(frame).setDisplayOrigin(rect[4]!,rect[5]!)
        }
      }
      if (!image.visible) continue
      const t = this.pose.points[part.joint]
      image.setPosition(m.foot[0]-m.origin[0]+t.x+(part.offset?.[0] ?? 0),
        m.foot[1]-m.origin[1]+t.y+(part.offset?.[1] ?? 0))
      const scale=(this.scales.get(key)??1)/m.atlas.density
      image.setRotation(t.angle).setScale(t.sx*scale,t.sy*scale)
    }
  }
}

// The older layered model includes decorative wings and a trailing scarf.
function legacyLayers(appearance:Appearance,worn:Loadout,hidden:boolean){
  for(const layer of ['rearWing','frontWing','rear'] as const)
    appearance.visible(layer,!hidden && !worn.wings)
}

// Rowan's existing blade socket is named sword, regardless of the replacement frame.
function applyWeapon(appearance:Appearance,held:ReturnType<typeof weaponFor>){
  const part=held.visual?.part
  appearance.visible('weapon',!!part && appearance.replace('sword',part))
}

function visualScales(worn:Loadout){
  const scales=new Map<string,number>()
  for(const item of Object.values(worn)){
    const visual=gear[item.id]?.visual
    if(visual)scales.set(gear[item.id]?.weapon?'sword':visual.part,visual.scale)
  }
  return scales
}

// Draw only when the bag is inspected. Reuse the same idle pose, atlas and part anchors.
export function portrait(scene:Phaser.Scene,m:Manifest,canvas:HTMLCanvasElement,worn:Loadout,job:string,hidden=false){
  // Lazy portrait inset keeps the live equipment preview visible.
  const inset=canvas.parentElement?.querySelector('img[data-portrait]')
  if(inset?.getAttribute('data-portrait')!==job)inset?.remove()
  if((['mage','priest','craftsman','hunter','clown','cook'].includes(job)) && !inset?.isConnected && canvas.parentElement){
    const img=new Image()
    img.dataset.portrait=job
    img.alt=job.charAt(0).toUpperCase()+job.slice(1)
    img.onerror=()=>img.remove()
    img.src='/characters/'+job+'-v1/portrait.png'
    canvas.after(img)
  }
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  ctx.clearRect(0,0,canvas.width,canvas.height)
  const style=accessory(worn,hidden)
  const mount=style && placementFor(style,'S')
  function draw(depth:'back'|'surface'){
    if(!ctx || !style || !mount?.visible || mount.depth!==depth)return
    ctx.save()
    ctx.translate(m.foot[0]+mount.x,m.foot[1]+mount.y)
    ctx.rotate(mount.angle)
    ctx.scale(mount.sx,mount.sy)
    ctx.translate(-128,-80)
    paint(ctx,style)
    ctx.restore()
  }
  draw('back')
  const pack=bodies[job]
  const held=weaponFor(worn)
  const parts=scene.textures.exists(m.atlas.key) && scene.textures.get(m.atlas.key).getSourceImage()
  const layered=parts && canRender(m,parts.width,parts.height)
  if(pack){
    const sheets=pages(scene,job)
    const available=(c:Cell)=>!!sheets.get(c.sheet)?.has(c.frame)
    const cell=bodyCell(pack,'S','idle',0,'locomotion',held.motion,available)
    if(cell){
      ctx.imageSmoothingEnabled=true
      for(const layer of layout(m,pack,cell,held,!!layered,available)){
        const texture=scene.textures.get(layer.sheet)
        const frame=texture.get(layer.frame)
        ctx.save()
        ctx.translate(m.foot[0]+layer.x-pack.foot[0],m.foot[1]+layer.y-pack.foot[1])
        ctx.rotate(layer.angle)
        ctx.scale(layer.mirror?-layer.scale:layer.scale,layer.scale)
        ctx.drawImage(texture.getSourceImage() as HTMLImageElement,frame.cutX,frame.cutY,
          frame.cutWidth,frame.cutHeight,-layer.pivot[0]!,-layer.pivot[1]!,frame.cutWidth,frame.cutHeight)
        ctx.restore()
        if(layer.slot==='body')draw('surface')
      }
      return
    }
  }
  if(pack || !layered){
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(scene.textures.get(m.fallback).getSourceImage() as HTMLCanvasElement,48,-30,160,288)
    return
  }
  const source=scene.textures.get(m.atlas.key).getSourceImage() as HTMLImageElement
  const pose=new Pose(m), appearance=new Appearance(m), scales=visualScales(worn)
  legacyLayers(appearance,worn,hidden)
  applyWeapon(appearance,held)
  appearance.visible('offhand',!!worn.offHand)
  for(const key of m.clips.idle.order.S){
    if(key==='collar')draw('surface')
    const part=m.parts[key]!
    const frame=appearance.frame(key,pose.view)
    if(!frame || part.layer==='aura')continue
    const [x,y,w,h,ox,oy]=m.atlas.parts[frame]!
    const t=pose.points[part.joint]
    const scale=(scales.get(key)??1)/m.atlas.density
    ctx.save()
    ctx.translate(m.foot[0]+t.x+(part.offset?.[0]??0),m.foot[1]+t.y+(part.offset?.[1]??0))
    ctx.rotate(t.angle)
    ctx.scale(t.sx*scale,t.sy*scale)
    ctx.drawImage(source,x!,y!,w!,h!,-ox!,-oy!,w!,h!)
    ctx.restore()
  }
}
