import {pipiyo} from './pipiyo.ts'
import type Phaser from 'phaser'
import { monsters, type Species } from '../simulation/entities.ts'
import { directions, type Facing } from '../simulation/facing.ts'

type Pair = readonly [number,number]
interface Row {
  frames: readonly string[]
  release?: Pair
}
interface Clip {
  fps: number
  rows: Partial<Record<Facing,Row>>
}
interface Page {
  png: string
  atlas: {frames: Record<string,{frame:{x:number,y:number,w:number,h:number},trimmed?:boolean,rotated?:boolean}>}
}
export interface MonsterPack {
  id: Species
  revision: number
  pages: readonly Page[]
  size: 256 | 512
  foot: Pair
  scale: number
  shadow: number
  lift?: number
  motion: 'walk'|'bounce'|'fly'|'hover'|'crawl'
  hit?: Clip
  idle: Clip
  move: Clip
  attack: Clip & {contact:number}
  death: Clip & {reuse?:Partial<Record<Facing,Facing>>}
}

const mirrors = {NW:'NE',W:'E',SW:'SE'} as Partial<Record<Facing,Facing>>
const positive = (n:number)=>Number.isFinite(n) && n>0
function check(ok:unknown): asserts ok {
  if(!ok)throw Error('Invalid monster pack')
}

// Resolve directions and page keys once, outside the render loop.
export function compilePack(pack:MonsterPack) {
  const {id,revision,size,foot,scale,shadow,lift=0}=pack
  check(Object.hasOwn(monsters,id) && Number.isSafeInteger(revision) && revision>0)
  check(size===512 || (size===256 && monsters[id].rank!=='boss'))
  check(positive(scale) && positive(shadow) && Number.isFinite(lift) && lift>=0)
  check(['walk','bounce','fly','hover','crawl'].includes(pack.motion))
  check(foot.length===2 && foot.every(v=>v>=0 && v<=size))
  const keys=new Map<string,string>()
  const pages=pack.pages.map(({png,atlas},i)=>{
    const key='monster:'+id+':v'+revision+':'+i
    let width=0,height=0
    for(const [name,{frame:{x,y,w,h},trimmed,rotated}] of Object.entries(atlas.frames)){
      check(name && name!=='__BASE' && !(name in Object.prototype) && !keys.has(name) && !trimmed && !rotated)
      check(Number.isInteger(x) && x>=0 && Number.isInteger(y) && y>=0 && w===size && h===size)
      width=Math.max(width,x+w)
      height=Math.max(height,y+h)
      keys.set(name,key)
    }
    check(png && width && height)
    return {key,png,atlas,width,height}
  })
  function compile(clip:Clip, reuse?:Partial<Record<Facing,Facing>>){
    check(positive(clip.fps))
    function resolve(dir:Facing){
      const facing=clip.rows[dir]?dir:reuse?.[dir]??dir
      const flip=!clip.rows[facing]
      const row=clip.rows[flip?mirrors[facing]!:facing]
      check(row && row.frames.length)
      if(row.release)check(row.release.length===2 && row.release.every(Number.isFinite))
      const frames=row.frames.map(name=>{
        const key=keys.get(name)
        check(key)
        return {key,name}
      })
      return {frames,flip,release:row.release,fps:clip.fps}
    }
    const result={} as Record<Facing,ReturnType<typeof resolve>>
    for(const dir of directions)result[dir]=resolve(dir)
    return result
  }
  const attack=compile(pack.attack)
  const contact=pack.attack.contact
  check(Number.isInteger(contact) && contact>=0 && directions.every(d=>contact<attack[d].frames.length))
  return {pack,pages,attack,hit:pack.hit && compile(pack.hit),idle:compile(pack.idle),move:compile(pack.move),death:compile(pack.death,pack.death.reuse)}
}
export type Visual=ReturnType<typeof compilePack>

export function registry(packs:readonly MonsterPack[],onError?:(id:Species)=>void){
  const entries=new Map<Species,Visual>()
  for(const pack of packs){
    try {
      check(!entries.has(pack.id))
      entries.set(pack.id,compilePack(pack))
    } catch(error){
      if(!onError)throw error
      onError(pack.id)
    }
  }
  return entries
}

// Register only reviewed, shipped packs here.
const registered=registry([pipiyo],id=>console.warn('Invalid monster metadata',id))

export async function decode(url:string,signal:AbortSignal){
  const response=await fetch(url,{signal})
  check(response.ok)
  const image=new Image()
  image.src=URL.createObjectURL(await response.blob())
  try {
    await image.decode()
    return image
  } finally { URL.revokeObjectURL(image.src) }
}

// One scope per battle. Serialize page decoding to bound transient mobile memory.
export function monsterAssets(textures:Phaser.Textures.TextureManager, packs=registered, read=decode){
  const controller=new AbortController()
  const {signal}=controller
  const requested=new Set<Species>()
  const ready=new Map<Species,Visual>()
  const owned=new Set<string>()
  let queue=Promise.resolve()
  function remove(key:string){
    if(owned.delete(key))textures.remove(key)
  }
  async function load(visual:Visual){
    try {
      for(const {key,png,atlas,width,height} of visual.pages){
        if(signal.aborted)return
        const image=await read(png,signal)
        if(signal.aborted)return
        check(image.naturalWidth>=width && image.naturalHeight>=height && !textures.exists(key))
        owned.add(key)
        check(textures.addAtlas(key,image,atlas))
      }
      ready.set(visual.pack.id,visual)
    } catch {
      for(const {key} of visual.pages)remove(key)
      if(!signal.aborted)console.warn('Using fallback for',visual.pack.id)
    }
  }
  function request(id:Species){
    const visual=packs.get(id)
    if(visual && !requested.has(id) && !signal.aborted){
      requested.add(id)
      queue=queue.then(()=>load(visual))
    }
    return queue
  }
  function destroy(){
    controller.abort()
    ready.clear()
    owned.forEach(remove)
  }
  return {request,ready,destroy}
}
