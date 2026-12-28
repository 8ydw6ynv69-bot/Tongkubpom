export { default as punch } from './beginner_punch.json' with { type: 'json' }
import atlas from './beginner.json' with { type: 'json' }
import { directions, type Facing, type State } from './manifest.ts'
import type { Action, BodyPack, Grip } from './assets.ts'

export const hdKey = 'beginner-male-07b2'
export const hdFoot = [128,244] as const
export { atlas }

export function hdFrame(facing:Facing,state:State,frame:number,action:Action='locomotion') {
  if (typeof action==='number') return 'punch_'+facing+'_'+action
  if (action!=='locomotion') return facing+'_idle'
  // Share the eight-key pose clock so turning never restarts the stride.
  return state==='idle' ? facing+'_idle' : facing+'_walk_'+Math.floor(frame/2)
}

export const punchKey = 'beginner-male-punch'

// Approximate hand centers on the supplied flattened cells. Idle followed by four steps.
const grips:Record<Facing,[number[],number[],number,Grip['depth']]> = {
  S: [[87,87,89,90,88],[174,174,173,173,174],.92,'front'],
  SW:[[91,82,98,81,97],[171,172,172,172,172],1.1,'back'],
  W: [[112,96,99,92,105],[166,154,172,154,171],1.2,'back'],
  NW:[[157,153,140,144,140],[167,169,165,167,164],-.9,'back'],
  N: [[168,159,165,158,166],[172,163,165,165,164],-.92,'back'],
  NE:[[165,169,158,169,158],[172,160,171,161,171],-1.1,'front'],
  E: [[137,161,151,148,147],[169,168,166,167,169],-1.2,'front'],
  SE:[[91,82,104,82,106],[174,173,166,173,166],.92,'front'],
}
export const beginner:BodyPack={foot:hdFoot,clips:{idle:{},walk:{},punch:{}}}
for(const facing of directions){
  const [xs,ys,angle,depth]=grips[facing]
  const cells=xs.map((x,i)=>({sheet:hdKey,frame:hdFrame(facing,i?'walk':'idle',2*(i-1)),
    grip:{x,y:ys[i]!,angle,depth}}))
  beginner.clips.idle![facing]=cells.slice(0,1)
  beginner.clips.walk![facing]=cells.slice(1)
  beginner.clips.punch![facing]=[0,1,2,3].map(i=>({sheet:punchKey,frame:'punch_'+facing+'_'+i}))
}
