import {Mounts,type MountSave} from "./simulation/mounts.ts"
import {Pets,type PetSave} from "./simulation/pets.ts"
import { QuestBook,type Journal } from './simulation/quests.ts'
import { wearer } from './simulation/equipment.ts'
import { Inventory } from './simulation/items.ts'
import { Job, type JobSave } from './simulation/jobs.ts'
import { initial, validAllocation, type Attributes } from './simulation/status.ts'
import { Progression } from './simulation/progression.ts'
import { copyConfig, validConfig, type Config } from './simulation/auto.ts'
import { canStand, type Point } from './simulation/movement.ts'
import { spawn } from './simulation/town.ts'
import { isMap, maps, type MapId } from './simulation/maps.ts'

export const minZoom = 0.8
export const maxZoom = 2
export const clampZoom = (value: number) => Math.max(minZoom, Math.min(maxZoom, value))
const defaults = { version: 1, position: spawn, zoom: 1 }
type Save = typeof defaults & { hunterWeapon?:2, mounts?:MountSave, pets?:PetSave, journal?:Journal, map?: MapId, inventory?:ReturnType<Inventory['snapshot']>, job?:JobSave, characterId?:string, auto?:Config, attributes?:Attributes, progression?:ReturnType<Progression['snapshot']> }
export interface Settings {
  saved: Save
  write(value: Save, done?:(ok:boolean)=>void): void
}
const store = 'settings'
const key = 'silverhaven'

export function validateSave(value: unknown): Save {
  if (!value || typeof value !== 'object') return defaults
  const { version, position, zoom, map, auto, progression } = value as Partial<Save>
  if (version !== 1 && version !== 2 && version !== 3 && version !== 4 && version !== 5 && version !== 6 && version !== 7) return defaults
  if (version >= 2 ? !isMap(map) : map !== undefined) return defaults
  if (typeof zoom !== 'number' || !Number.isFinite(zoom) || zoom !== clampZoom(zoom) ||
      !position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) return defaults
  // A legacy town position may now fall inside a building. Recover only the location.
  const blocked = !canStand(position, maps[map ?? 'silverhaven'])
  if (blocked && map && map !== 'silverhaven' && map !== 'greenleaf_meadow') return defaults
  const saved:Save = { version, position: blocked ? {...maps[map ?? 'silverhaven'].spawn} : { x: position.x, y: position.y }, zoom }
  if(version>=3) {
    saved.progression=Progression.restore(progression).snapshot()
    if(version>=4) {
      const a=(value as Save).attributes
      saved.attributes=validAllocation(saved.progression.level,a) ? {...a} : {...initial}
    }
  }
  const {characterId,job,journal}=value as Save
  if(version===7&&journal)saved.journal=new QuestBook(journal).snapshot()
  if(version===7 && (value as Save).mounts!==undefined)saved.mounts=new Mounts((value as Save).mounts).snapshot()
  if(version===7 && (value as Save).pets!==undefined)saved.pets=new Pets((value as Save).pets).snapshot()
  if(typeof characterId==='string' && characterId.length>0)saved.characterId=characterId
  if(version>=2 && auto && typeof auto==='object'){
    // The GM prototype had its own ID. Preserve both active and named farm filters.
    const config=structuredClone(auto)
    function migrate(list:string[]){
      if(!Array.isArray(list) || !list.includes('pipiyo'))return
      const ids=new Set(list.map(id=>id==='pipiyo'?'greenleaf_slime':id))
      list.splice(0,list.length,...ids)
    }
    migrate(config.types)
    migrate(config.farm?.exclude)
    if(Array.isArray(config.profiles))for(const profile of config.profiles){
      migrate(profile?.settings?.types)
      migrate(profile?.settings?.farm?.exclude)
    }
    if(validConfig(config))saved.auto=copyConfig(config)
  }
  if(version>=5 && saved.progression) {
    const career=Job.restore(saved.progression.level,job)
    saved.job=career.snapshot()
    if(version>=6){
      const data=(value as Save).inventory
      const who=wearer(saved.progression.level,career.profile.id,saved.attributes??initial)
      const inventory=version===6 && data
        ? {gold:data.gold,slots:data.slots,readyAt:data.readyAt} : data
      const legacyHunter=version===7 && career.profile.id==='hunter' && (value as Save).hunterWeapon!==2
      if(version===7 && career.profile.id==='hunter')saved.hunterWeapon=2
      saved.inventory=Inventory.restore(inventory,Date.now(),who,legacyHunter).snapshot()
    }
    if(saved.auto)saved.auto.skills=saved.auto.skills.filter(id=>career.unlocked(id))
  }
  return map ? { ...saved, map } : saved
}

// Migrate legacy records on the next write without replaying any combat.
export function characterSave(value:Save,auto:Config,progression:Progression,attributes:Attributes=initial,bag=Inventory.restore(value.inventory,Date.now(),wearer(progression.level,progression.job.profile.id,attributes))):Save {
  const settings=copyConfig(auto)
  settings.skills=settings.skills.filter(id=>progression.job.unlocked(id))
  const saved:Save={...value,version:7,inventory:bag.snapshot(),job:progression.job.snapshot(),attributes:{...attributes},map:value.map ?? 'silverhaven',auto:settings,progression:progression.snapshot()}
  if(progression.job.profile.id==='hunter')saved.hunterWeapon=2
  else delete saved.hunterWeapon
  return saved
}

// A failed, denied or blocked database must never prevent the game from starting.
export async function openSettings(database: 'fantasy-camp'|'fantasy-camp-gm'='fantasy-camp'): Promise<Settings> {
  try {
    return await new Promise<Settings>((resolve, reject) => {
      const request = indexedDB.open(database, 1)
      let expired = false
      let connection: IDBDatabase | undefined
      function fail() {
        clearTimeout(timeout)
        expired = true
        connection?.close()
        reject()
      }
      const timeout = setTimeout(fail, 2000)
      request.onupgradeneeded = () => request.result.createObjectStore(store)
      request.onerror = fail
      request.onsuccess = () => {
        const db = request.result
        if (expired) return db.close()
        connection = db
        db.onversionchange = () => db.close()
        try {
          const read = db.transaction(store).objectStore(store).get(key)
          read.onerror = fail
          read.onsuccess = () => {
            clearTimeout(timeout)
            resolve({
              saved: validateSave(read.result),
              write(value,done) {
                try {
                  const tx = db.transaction(store, 'readwrite')
                  if(done){
                    tx.oncomplete=()=>done(true)
                    tx.onabort=()=>done(false)
                  } else tx.onerror = event => event.preventDefault()
                  tx.objectStore(store).put(value, key)
                } catch { done?.(false) }
              },
            })
          }
        } catch { fail() }
      }
    })
  } catch {
    return { saved: defaults, write: (_,done) => done?.(false) }
  }
}

export function createAutosave(write: (value: Save) => void) {
  let pending: Save | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  function flush() {
    clearTimeout(timer)
    timer = undefined
    if (pending) write(pending)
    pending = undefined
  }
  return {
    changed(position: Point, zoom: number, map?: MapId) {
      if (!pending) pending = { version: defaults.version, position, zoom }
      pending.version = map ? 2 : 1
      if (map) pending.map = map
      else delete pending.map
      pending.position = position
      pending.zoom = zoom
      // Checkpoint sustained motion. Stopping or hiding the page flushes sooner.
      timer ??= setTimeout(flush, 1500)
    },
    flush,
  }
}
