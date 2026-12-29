import type {MapId} from '../simulation/maps.ts'

// Hz at attack and release, duration, filtered noise mix, overtone ratio.
type Voice = readonly [number,number,number,number,number]
export const weapons = {
  punch:[[320,90,.11,.1,2],[175,55,.16,.22,2]],
  newspaper:[[700,320,.12,.94,2],[1600,270,.085,.84,3]],
  wood:[[420,125,.17,.62,2],[410,320,.105,.19,1.56]],
  knight:[[1800,350,.19,.86,3],[1180,990,.24,.12,2.74]],
  warrior:[[260,48,.32,.78,2],[132,40,.32,.28,3.21]],
  mage:[[415,1245,.25,.04,2],[1390,240,.26,.18,1.5]],
  priest:[[660,990,.31,.01,2.01],[1320,1315,.42,.01,2.5]],
  clown:[[1900,650,.09,.75,2],[1700,620,.065,.22,3]],
  craftsman:[[300,70,.23,.7,2],[490,480,.31,.15,2.71]],
  hunter:[[225,980,.095,.08,2],[760,195,.087,.3,1.7]],
  cook:[[365,62,.27,.44,2],[625,578,.37,.08,2.37]]
} as const satisfies Record<string,[Voice,Voice]>
export function identity(job:string,id?:string):keyof typeof weapons {
  if(job==='beginner')return id==='newspaper'?'newspaper':id==='wooden_sword'?'wood':id?'knight':'punch'
  return Object.hasOwn(weapons,job)?job as keyof typeof weapons:'punch'
}

export const effects = {
  flight:[1600,530,.145,.67,2], block:[745,721,.32,.23,3.14],
  hurt:[190,65,.19,.35,2], crit:[1990,740,.22,.12,2.61],
  skill:[340,1020,.2,.05,1.5], combo:[590,1490,.13,.15,2],
  potion:[310,920,.21,.035,2], fail:[350,96,.38,.11,1.49],
  cancel:[540,295,.1,.03,2], confirm:[640,855,.075,.01,2],
  mount:[152,78,.18,.16,1.6], drop:[880,430,.115,.14,2.4],
} as const satisfies Record<string,Voice>
export const motifs={
  pickup:[659,988],gold:[1319,1760],rare:[784,1175,1568,1976],
  base:[523,659,784,1047,1568],job:[587,880,1175,1480],change:[392,494,587,784,988,1175],
  accept:[440,659],complete:[523,784,988,1047],equip:[330,494],
  refine:[659,988,1319,1976],craft:[392,392,784],card:[740,1109,1480],
  hatch:[784,659,988],evolve:[659,784,988,1319,1568],heal:[880,1109,1319],
  defeat:[440,370,294,220]
}
export type Cue=keyof typeof effects|keyof typeof motifs
const families={chicken:850,slime:475,rabbit:730,spirit:988,golem:108,dragon:72,beast:205}
export function family(id:string){
  return /chicken|greenleaf_slime/.test(id)?'chicken':/slime|blob|ooze/.test(id)?'slime':/rabbit|hare|rat/.test(id)?'rabbit':
    /spirit|wisp|mote|bat/.test(id)?'spirit':/guardian|titan|treant/.test(id)?'golem':
    /dragon|drake/.test(id)?'dragon':'beast'
}
const reactions={idle:[1,1.18,.13],attack:[1.35,.65,.16],damage:[1.7,1,.09],death:[1.2,.34,.29],roar:[1.6,.48,.68]}
export type Reaction=keyof typeof reactions
export function creature(id:string,event:Reaction):Voice {
  if(id==='greenleaf_slime' && event!=='roar'){
    const chirps:Record<Exclude<Reaction,'roar'>,Voice>={
      idle:[1240,2120,.105,.026,2.03],attack:[1780,930,.115,.04,2.1],
      damage:[2070,1460,.085,.065,1.96],death:[1440,470,.29,.07,2.01],
    }
    return chirps[event]
  }
  const [a,b,d]=reactions[event],f=event==='roar'?88:families[family(id)]
  return [f*a!,f*b!,d!,f<220?.38:.045,1.51]
}

// Original miniature scores. Step seconds, tonic, partial, semitone pattern, wind cutoff, bird/drip Hz.
export const scores={
  silverhaven:[.38,330,2,[0,7,12,9,4,7,2,-1,0,4,9,7,14,12,7,4],320,2200],
  greenleaf_meadow:[.32,392,3,[0,4,7,14,9,7,2,4,0,9,12,16,14,7,9,4],530,2700],
  whisperwood_forest:[.55,294,1.5,[0,7,10,14,5,3,12,7,2,5,9,10,7,3,2,-2],760,1750],
  crystal_cavern:[.57,440,2.72,[0,7,15,14,10,3,7,12,5,12,19,14,10,7,3,2],190,960],
  sunscar_desert:[.34,294,3,[0,1,4,7,8,7,4,1,5,8,12,13,7,5,4,1],410,0],
  frostpeak_mountains:[.61,349,2.01,[12,7,4,0,2,9,14,16,12,9,5,4,7,2,0,7],920,0],
  dragons_abyss:[.43,165,1.49,[0,7,3,0,8,7,5,3,-2,5,1,-2,7,6,3,1],115,0],
  boss:[.205,220,3,[0,0,7,3,12,7,15,10,5,0,8,5,14,12,7,3],0,0]
} as const satisfies Record<MapId|'boss',[number,number,number,number[],number,number]>

const rate=22050
// Keep synthesis independent of combat and loot rolls.
let seed=13421
export function variation(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}
function paint(out:Float32Array,offset:number,[a,b,d,noise,h]:Voice,volume:number){
  let phase=0,filtered=0
  for(let i=0;i<d*rate && i+offset<out.length;i++){
    const t=i/(d*rate),hz=a+(b-a)*t
    phase+=2*Math.PI*hz/rate
    if(noise)filtered+=(variation()*2-1-filtered)*Math.min(.99,hz*5/rate)
    const sample=(Math.sin(phase)+.38*Math.sin(phase*h))*(1-noise)+filtered*noise*2
    out[offset+i]!+=volume*sample*Math.min(1,i/75)*(1-t)**2
  }
}
export function render(ctx:AudioContext,voice:Voice|{notes:number[]}){
  const notes="notes" in voice?voice.notes:null
  const buffer=ctx.createBuffer(1,Math.ceil(rate*(notes?notes.length*.096+.36:(voice as Voice)[2])),rate)
  if(notes)notes.forEach((f,i)=>paint(buffer.getChannelData(0),Math.round(i*.096*rate),[f,f,.35,0,2.01],.42))
  else paint(buffer.getChannelData(0),0,voice as Voice,.6)
  return buffer
}
export function loop(ctx:AudioContext,key:keyof typeof scores,ambient:boolean){
  const [step,f,h,notes,wind,bird]=scores[key]
  const length=Math.round(rate*step*notes.length)
  const buffer=ctx.createBuffer(1,length,rate),data=buffer.getChannelData(0)
  if(ambient){
    let low=0
    for(let i=0;i<length;i++){
      low+=(variation()*2-1-low)*wind/rate
      data[i]=low*(1-Math.cos(2*Math.PI*i/length))
    }
    if(bird)for(const at of [.24,.27,.72]){
      const cave=key==='crystal_cavern'
      paint(data,Math.floor(at*length),[bird,bird*(cave?1.18:.72),cave?.42:.16,.02,2],.08)
      if(cave)paint(data,Math.floor((at+.04)*length),[bird,bird*1.18,.38,0,2],.03)
    }
  }else notes.forEach((n,i)=>{
    const at=Math.round(rate*step*i),hz=f*2**(n/12)
    paint(data,at,[hz,hz,step*.98,0,h],.16)
    if(i%2===0)paint(data,at,[hz/4,hz/4,step*1.95,0,2],.19)
    if(key==='boss'||key==='sunscar_desert')paint(data,at,[155,52,.18,.25,2],i%4?.1:.32)
  })
  return buffer
}
