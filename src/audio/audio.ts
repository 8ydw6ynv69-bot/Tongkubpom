import {variation,weapons,effects,motifs,loop,render,creature,family,type Cue,type Reaction} from './voices.ts'
import type {MapId} from '../simulation/maps.ts'

const defaults={master:65,bgm:45,sfx:72,ambient:24,ui:55}
type Channel=keyof typeof defaults
const channels=Object.keys(defaults) as Channel[]
const labels={master:'เสียงหลัก',bgm:'เพลง',sfx:'เอฟเฟกต์',ambient:'บรรยากาศ',ui:'เมนู'}
const key='fantasy-camp.audio.v1'
export function preferences(raw:string){
  let saved:Partial<Record<Channel,{volume:number,mute:boolean}>>|undefined
  try{saved=JSON.parse(raw)}catch{/* reset invalid preferences */}
  return Object.fromEntries(channels.map(id=>{
    const value=saved?.[id]?.volume
    return [id,{volume:typeof value==="number"&&Number.isFinite(value)?Math.max(0,Math.min(100,value)):defaults[id],mute:saved?.[id]?.mute===true}]
  })) as Record<Channel,{volume:number,mute:boolean}>
}
type Track={id:string,node:AudioBufferSourceNode,gain:GainNode}
const priority=new Set(['rare','base','job','change','evolve','refine','defeat'])
class AudioManager {
  private ctx?:AudioContext
  private buses={} as Record<Channel,GainNode>
  private settings=preferences('')
  private tracks=new Map<Channel,Track>()
  private buffers=new Map<string,AudioBuffer>()
  private last=new Map<string,number>()
  private active=new Map<AudioBufferSourceNode,string>()
  private area:MapId='silverhaven'
  private boss=false

  private apply(id:Channel){
    const s=this.settings[id]
    if(this.ctx)this.buses[id].gain.setTargetAtTime(s.mute?0:s.volume/100,this.ctx.currentTime,.035)
  }
  private unlock=()=>{
    if(document.hidden)return
    try{
      if(!this.ctx){
        const ctx=new AudioContext()
        for(const id of channels){
          const bus=this.buses[id]=ctx.createGain()
          bus.gain.value=0
          bus.connect(id==='master'?ctx.destination:this.buses.master)
        }
        this.ctx=ctx
        channels.forEach(id=>this.apply(id))
      }
      if(this.ctx.state!=='running')void this.ctx.resume().then(()=>this.sync()).catch(()=>{})
      else this.sync()
    }catch{/* Web Audio unavailable */}
  }
  install(){
    try{this.settings=preferences(localStorage.getItem(key)??'')}catch{/* session only */}
    for(const name of ['pointerdown','touchend','keydown'])window.addEventListener(name,this.unlock,true)
    const pause=()=>{if(this.ctx)void this.ctx.suspend().catch(()=>{})}
    const resume=()=>{if(this.ctx)this.unlock()}
    window.addEventListener('pagehide',pause)
    window.addEventListener('pageshow',resume)
    document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
    document.addEventListener('click',e=>{
      const button=e.target instanceof Element && e.target.closest('button')
      if(button)this.play(/ปิด|ยกเลิก|×/.test(button.ariaLabel??button.textContent??'')||button.id==='clear'?'cancel':'confirm')
    },true)
    const dialog=document.querySelector<HTMLDialogElement>('#audio-panel')!
    document.querySelector<HTMLButtonElement>('#sound')!.onclick=()=>dialog.showModal()
    dialog.querySelector('button')!.onclick=()=>dialog.close()
    for(const id of channels){
      const row=document.createElement('div'),s=this.settings[id]
      row.innerHTML='<label>'+labels[id]+'<input type="range" min="0" max="100"></label><output></output><label><input type="checkbox" aria-label="ปิด'+labels[id]+'"> ปิด</label>'
      const slider=row.querySelector('input')!, mute=row.querySelectorAll('input')[1]!, value=row.querySelector('output')!
      slider.value=String(s.volume)
      value.value=slider.value
      mute.checked=s.mute
      row.oninput=()=>{
        s.volume=slider.valueAsNumber
        value.value=slider.value
        s.mute=mute.checked
        this.apply(id)
        try{localStorage.setItem(key,JSON.stringify(this.settings))}catch{/* session only */}
      }
      dialog.append(row)
    }
  }
  region(area:MapId,boss:boolean){
    if(area===this.area && boss===this.boss)return
    if(boss&&!this.boss)this.monster('boss','roar',0)
    this.area=area
    this.boss=boss
    this.sync()
  }
  private sync(){
    const ctx=this.ctx
    if(!ctx||ctx.state!=='running'||document.hidden)return
    for(const channel of ['bgm','ambient'] as const){
      const id=channel==='bgm'&&this.boss?'boss':this.area
      const old=this.tracks.get(channel)
      if(old?.id===id)continue
      try{
        const node=ctx.createBufferSource(),gain=ctx.createGain()
        node.buffer=loop(ctx,id,channel==='ambient')
        node.loop=true
        node.connect(gain).connect(this.buses[channel])
        gain.gain.value=0
        gain.gain.setTargetAtTime(1,ctx.currentTime,.32)
        node.onended=()=>{node.disconnect();gain.disconnect()}
        node.start()
        this.tracks.set(channel,{id,node,gain})
      }catch{this.tracks.delete(channel)}
      if(old){
        old.gain.gain.setTargetAtTime(0,ctx.currentTime,.22)
        old.node.stop(ctx.currentTime+1.1)
      }
    }
  }
  play(id:Cue){
    const group=priority.has(id)?'reward':id==='confirm'||id==='cancel'?'ui':'sfx'
    this.emit(id,group,()=>Object.hasOwn(motifs,id)?{notes:motifs[id as keyof typeof motifs]}:effects[id as keyof typeof effects])
  }
  weapon(id:keyof typeof weapons,hit:boolean){
    this.emit(id+Number(hit),'sfx',()=>weapons[id][hit?1:0])
    if(!hit && ['hunter','mage','clown'].includes(id))this.play('flight')
  }
  monster(id:string,event:Reaction,distance:number){
    // One shared chirp budget across all summoned birds and reactions.
    if(id==='greenleaf_slime' && this.ctx){
      const now=this.ctx.currentTime
      if(now-(this.last.get('greenleaf_slime')??-10)<.45)return
      this.last.set('greenleaf_slime',now)
    }
    this.emit(family(id)+event,event==='roar'?'reward':'monster',()=>creature(id,event),1/(1+distance/145))
  }
  private emit(id:string,group:string,sound:()=>Parameters<typeof render>[1],volume=1){
    const ctx=this.ctx
    if(!ctx||ctx.state!=='running'||document.hidden)return
    const now=ctx.currentTime,reward=group==='reward'
    if(now-(this.last.get(id)??-10)<(group==='monster'?.32:reward?.26:.09))return
    if(this.active.size>=(reward?10:7))return
    if(group==='monster'&&[...this.active.values()].filter(g=>g==='monster').length>=2)return
    try{
      const node=ctx.createBufferSource(),gain=ctx.createGain()
      node.buffer=this.buffers.get(id)??render(ctx,sound())
      this.buffers.set(id,node.buffer)
      node.playbackRate.value=reward?1:.966+variation()*.068
      gain.gain.value=volume*(reward?.82:group==='monster'?.31:.48)
      node.connect(gain).connect(this.buses[group==='ui'?'ui':'sfx'])
      node.onended=()=>{this.active.delete(node);node.disconnect();gain.disconnect()}
      node.start()
      this.active.set(node,group)
      this.last.set(id,now)
    }catch{/* Skip unavailable cues without affecting the game */}
  }
}
export const audio=new AudioManager()
