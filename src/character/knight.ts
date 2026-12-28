import data from './knight.json' with { type:'json' }
import { directions, type Facing } from './manifest.ts'
import type { Attachment, BodyPack, Cell, Grip } from './assets.ts'

function page(name:keyof typeof data) {
  const frames=Object.fromEntries(data[name].map(({name,rect})=>{
    const [x,y,w,h]=rect
    return [name,{frame:{x,y,w,h}}]
  }))
  const size={w:2048,h:data[name].length/8*256}
  return ['knight-v1-'+name,{frames,meta:{image:'knight-v1/'+name+'.png',size}}] as const
}
export const knightSheets=[page('idle'),page('walk'),page('attack'),page('equipment')] as const
const parts=new Map(data.equipment.map(p=>[p.name,p.pivot]))
const part=(frame:string)=>({frame,sheet:knightSheets[3][0],pivot:parts.get(frame)!})

// Clockwise blade angles from vertical, in degrees. Rest, wind-up, extension, hit, return.
type Track=[Grip['depth'],Grip['depth'],string,number,number,number,number,number]
const tracks:Record<Facing,Track>={
  S: ['front','front','shield_front',       -32,-45,-85,145,-50],
  SE:['front','back', 'shield_threequarter', -30,-40,-12,120, 68],
  E: ['front','back', 'shield_edge',         48,-42, 38, 90, 60],
  NE:['front','back', 'shield_back',         35,-44, 30, 55, 45],
  N: ['back', 'back', 'shield_back',         28, 65, 42, 12, 40],
  NW:['back', 'front','shield_back',         32, 43,  8,-55, 48],
  W: ['back', 'front','shield_edge',        -48, 42,-38,-90,-60],
  SW:['back', 'front','shield_threequarter',-38,-20,-65,-115,-50],
}

// Occluded hands in passing poses. Keep them behind the body, near the adjacent stride.
const hidden:Record<string,number[]>={
  walk_E_01:[148,155], walk_E_03:[146,155], walk_NE_03:[102,158],
  walk_W_01:[108,155], walk_W_03:[110,155],
}

function cell(sheet:string,row:typeof data.walk[number],facing:Facing,phase:number):Cell {
  const [depth,shieldDepth,view,...angles]=tracks[facing]
  const right=row.right??hidden[row.name]!
  const left=row.left??hidden[row.name]!
  // A trailing arm crosses the torso in these steps. Keep the tip clear of the face.
  const stepAngles:Record<string,number>={walk_E_00:74,walk_W_02:-113,walk_SW_02:-120}
  const degrees=stepAngles[row.name]??angles[phase]!
  const diagonal=Math.abs(degrees)>=25 && Math.abs(degrees)<=65
  const offset=diagonal?Math.sign(degrees)*45:0
  const blade=offset<0?'sword_diagonal_left':offset>0?'sword_diagonal_right':'sword_face'
  const sword:Attachment={...part(blade),x:right[0]!,y:right[1]!,depth,angle:(degrees-offset)*Math.PI/180}
  const shield:Attachment={...part(view),x:left[0]!+(row.name==='attack_S_02'?14:0),y:left[1]!,depth:shieldDepth,angle:0,mirror:facing==='SW'}
  return {sheet,frame:row.name,sword,shield}
}

export const knight:BodyPack={foot:[128,244],clips:{idle:{},walk:{},slash:{}}}
for(const [i,facing] of directions.entries()){
  knight.clips.idle![facing]=[cell(knightSheets[0][0],data.idle[i]!,facing,0)]
  knight.clips.walk![facing]=data.walk.slice(i*4,i*4+4).map(r=>cell(knightSheets[1][0],r,facing,0))
  knight.clips.slash![facing]=data.attack.slice(i*4,i*4+4).map((r,j)=>cell(knightSheets[2][0],r,facing,j+1))
}
