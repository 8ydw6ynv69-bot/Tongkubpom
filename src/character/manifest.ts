import atlas from './atlas.json' with { type: 'json' }

export const directions = ['S','SE','E','NE','N','NW','W','SW'] as const
export type Facing = typeof directions[number]
export type State = 'idle' | 'walk'
export const layers = ['shadow','rear','rearWing','body','armor','hair','headgear',
  'weapon','offhand','front','frontWing','aura'] as const
export type Layer = typeof layers[number]

export const joints = ['foot','neck','chest','head','cape','wingR','wingL','hipR','hipL',
  'kneeR','kneeL','shoulderR','shoulderL','elbowR','elbowL','handR','handL','blade','guard'] as const
export type Joint = typeof joints[number]

interface Part {
  layer: Layer
  joint: Joint
  // One frame for all angles, or S, SE, E, NE, N. West uses the matching local view.
  frames: string[]
  fallback?: string
  offset?: [number, number]
}

interface PoseKey {
  stride: number
  bob: number
  flap: number
}
interface Clip {
  frameMs: number
  frames: PoseKey[]
  order: Record<Facing, string[]>
}
export interface Manifest {
  version: 1
  id: string
  body: string
  atlas: { key: string; url: string; width: number; height: number; density: number;
    parts: Record<string, number[]> }
  fallback: string
  origin: [number,number]
  foot: [number,number]
  scale: number
  optional: Layer[]
  parts: Record<string, Part>
  clips: Record<State, Clip>
}

const right = ['armR','bracerR','sword','handR']
const left = ['armL','bracerL','handL','shield']
const torso = ['base','coat','collar']
const legsR = ['legR','bootR'], legsL = ['legL','bootL']
const wings = ['wingR','wingL']
const head = ['face','locks']
const back = ['tail',...wings]
const front = [...back,...legsL,...legsR,...torso,...right,...left,...head]
const profile = ['tail','wingL',...left,...legsL,...legsR,...torso,'wingR',...right,...head]
const order: Record<Facing, string[]> = {
  S: front,
  SE: [...back,...legsL,...legsR,...left,...torso,...right,...head],
  E: profile,
  NE: [...left,...legsL,...legsR,...torso,'tail',...right,...wings,...head],
  N: [...left,...right,...legsR,...legsL,...torso,...back,...head],
  NW: [...right,...legsR,...legsL,...torso,'tail',...left,...wings,...head],
  W: ['tail','wingR',...right,...legsR,...legsL,...torso,'wingL',...left,...head],
  SW: [...back,...legsR,...legsL,...right,...torso,...left,...head],
}
for (const d of directions) order[d] = ['shade',...order[d]]

function part(layer: Layer, joint: Joint, ...frames: string[]): Part {
  return { layer, joint, frames }
}
function key(stride: number, bob: number, flap: number): PoseKey {
  return { stride, bob, flap }
}

export const novice: Manifest = {
  version: 1, id: 'silverhaven.novice', body: 'base',
  atlas: { key: 'novice-v1', url: '/characters/novice-v1.png', density: 2, ...atlas },
  fallback: 'hero-false-0',
  origin: [128,228], foot: [128,228], scale: 0.218,
  optional: ['shadow','rear','rearWing','frontWing','front','weapon','offhand','headgear','aura'],
  parts: {
    shade: part('shadow','foot','shadow'),
    tail: part('rear','cape','scarf'),
    wingR: part('rearWing','wingR','wing'),
    wingL: part('frontWing','wingL','wing'),
    legR: part('body','hipR','thigh'), legL: part('body','hipL','thigh'),
    bootR: part('armor','kneeR','boot','stride','stride','stride','boot'),
    bootL: part('armor','kneeL','boot','stride','stride','stride','boot'),
    base: part('body','chest','shirt'),
    coat: part('armor','chest','coat','coat','coat','back','back'),
    collar: part('front','neck','collar'),
    face: part('body','head','face0','face1','face2','face3','face3'),
    locks: part('hair','head','hair0','hair1','hair2','hair3','hair4'),
    armR: part('body','shoulderR','arm'), armL: part('body','shoulderL','arm'),
    bracerR: part('armor','elbowR','bracer'), bracerL: part('armor','elbowL','bracer'),
    handR: part('body','handR','glove'), handL: part('body','handL','glove'),
    sword: part('weapon','blade','sword'), shield: part('offhand','guard','shield'),
  },
  clips: {
    idle: { frameMs: 270, order, frames: [
      key(0,0,0), key(0,1,0.55), key(0,2,1), key(0,2,0.3), key(0,1,-0.4), key(0,0,-0.5),
    ] },
    walk: { frameMs: 88, order, frames: [
      key(0,3,1), key(.71,1,.7), key(1,0,0), key(.71,1,-.7),
      key(0,3,-1), key(-.71,1,-.7), key(-1,0,0), key(-.71,1,.7),
    ] },
  },
}

const positive = (n: number) => Number.isFinite(n) && n > 0
const pair = (v: number[]) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)

export function usableFrame(m: Manifest, name: string): boolean {
  const rect = m.atlas.parts[name]
  if (!Array.isArray(rect) || rect.length !== 6 || !rect.every(Number.isInteger)) return false
  const [x,y,w,h,ax,ay] = rect as [number,number,number,number,number,number]
  return x>=0 && y>=0 && w>0 && h>0 && x+w<=m.atlas.width && y+h<=m.atlas.height &&
    ax>=0 && ay>=0 && ax<=w && ay<=h
}

export function resolvePart(m: Manifest, name: string, view: number) {
  const part = m.parts[name]
  if (!part) return undefined
  const id = part.frames[part.frames.length === 1 ? 0 : view]
  if (id && usableFrame(m,id)) return id
  return part.fallback && usableFrame(m,part.fallback) ? part.fallback : undefined
}

export function validManifest(m: Manifest): boolean {
  try {
    const a = m.atlas
    if (m.version !== 1 || !m.id || !m.fallback || !a.key || !a.url || !positive(a.density) ||
        !positive(a.width) || !positive(a.height) || Math.max(a.width,a.height)>2048 ||
        !positive(m.scale) || !pair(m.origin) || !pair(m.foot) ||
        m.parts[m.body]?.layer !== 'body' || m.optional.includes('body')) return false
    for (const [name,p] of Object.entries(m.parts)) {
      if (!layers.includes(p.layer) || !joints.includes(p.joint) ||
          (p.offset && !pair(p.offset)) || ![1,5].includes(p.frames.length)) return false
      if (!m.optional.includes(p.layer)) {
        for (let i=0; i<5; i++) if (!resolvePart(m,name,i)) return false
      }
    }
    for (const clip of [m.clips.idle, m.clips.walk]) {
      if (!positive(clip.frameMs) || !clip.frames.length ||
          !clip.frames.every(f => [f.bob,f.stride,f.flap].every(Number.isFinite))) return false
      for (const d of directions) {
        const stack = clip.order[d]
        if (!Array.isArray(stack) || new Set(stack).size !== stack.length ||
            Object.keys(m.parts).some(id => !stack.includes(id))) return false
      }
    }
    return true
  } catch { return false }
}

export function canRender(m: Manifest, width: number, height: number) {
  return validManifest(m) && width === m.atlas.width && height === m.atlas.height
}

// Appearance changes never touch the simulation or animation clock.
export class Appearance {
  private hidden = new Set<Layer>()
  private overrides = new Map<string,string>()
  private manifest: Manifest
  dirty = true

  constructor(m: Manifest) { this.manifest = m }

  visible(layer: Layer, enabled: boolean) {
    if (enabled) this.hidden.delete(layer)
    else this.hidden.add(layer)
    this.dirty = true
  }

  replace(name: string, frame?: string) {
    if (!Object.hasOwn(this.manifest.parts,name) ||
        (frame !== undefined && !usableFrame(this.manifest,frame))) return false
    if (frame === undefined) this.overrides.delete(name)
    else this.overrides.set(name,frame)
    this.dirty = true
    return true
  }

  frame(name: string, view: number) {
    const part = this.manifest.parts[name]
    if (!part || this.hidden.has(part.layer)) return undefined
    return this.overrides.get(name) ?? resolvePart(this.manifest,name,view)
  }
}
