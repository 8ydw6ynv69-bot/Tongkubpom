import Phaser from 'phaser'
import { directions, layers, novice, type Facing, type State } from './manifest.ts'
import { createCharacter, queueAtlas } from './renderer.ts'

// Vite strips the DEV-only import from the production build.
export function preview(parent: HTMLElement) {
  document.querySelector('aside')!.hidden = true
  document.documentElement.lang = 'en'
  document.head.insertAdjacentHTML('beforeend', `<style>
    #game { right: 276px; background: radial-gradient(ellipse at 50% 55%, #30536a,#101c34 78%) }
    #game canvas { object-fit: contain; image-rendering: auto }
    section { position:fixed; inset:0 0 0 auto; width:276px; background:#101829; padding:20px; overflow:auto;
      font:14px/1.55 system-ui; color:#e6f2fc; touch-action:pan-y }
    h2 { margin:0 0 10px; font: bold 21px Georgia; color:#ffdc97 }
    h3 { font-size:11px; color:#79e2d1; letter-spacing:.12em; margin-bottom:6px }
    label { display:inline-block; min-width:116px }
    input { accent-color:#74dccb }
    select { margin-right:8px; padding:5px 12px; background:#28384f; color:white; border:1px solid #647693 }
    #stack {font-size:12px;color:#b9cee1; overflow-wrap:anywhere}
    @media(max-width:650px) { #game {right:0; height:52dvh} section {inset:52dvh 0 0;width:100%} }
  </style>`)
  const panel = document.createElement('section')
  panel.innerHTML = `<h3>SILVERHAVEN · 01C</h3><h2>Novice / Rowan</h2>
    <select aria-label="Facing">${directions.map(d=>'<option>'+d+'</option>').join('')}</select>
    <select aria-label="Animation"><option>idle</option><option>walk</option></select>
    <h3>PLAYBACK</h3><label><input type="checkbox" id="pause"> Pause</label>
    <label><input type="checkbox" id="pins"> Anchors</label>
    <label><input type="checkbox" id="sheet"> All views</label>
    <br>Scale <input aria-label="Scale" type="range" min="0.5" max="2.6" step="0.05" value="2.2">
    <h3>LAYERS</h3>${layers.filter(layer=>Object.values(novice.parts).some(p=>p.layer===layer))
      .map(layer=>`<label><input checked type="checkbox" id="${layer}"> ${layer}</label>`).join('')}
    <h3>BACK TO FRONT</h3><div id="stack"></div>`
  document.body.append(panel)
  const [face,clip] = panel.querySelectorAll('select')
  const input = (id:string) => panel.querySelector<HTMLInputElement>('#'+id)!
  const pins = input('pins'), pause = input('pause'), sheet = input('sheet')
  const scale = panel.querySelector<HTMLInputElement>('[type=range]')!
  const stack = panel.querySelector('#stack')!
  class Preview extends Phaser.Scene {
    actors: NonNullable<ReturnType<typeof createCharacter>>[] = []
    guides!: Phaser.GameObjects.Graphics
    preload() { queueAtlas(this, novice) }
    create() {
      for (const d of directions) {
        const actor = createCharacter(this,novice)
        if (!actor) { stack.textContent = 'Invalid or missing atlas'; return }
        this.actors.push(actor)
        this.add.text(0,0,d,{ color:'#aadadf', font:'bold 17px monospace' })
          .setName(d).setOrigin(.5).setVisible(false)
      }
      this.guides = this.add.graphics()
      const layout = () => {
        this.actors.forEach((actor,i)=>{
          const d = directions[i]!
          const x = sheet.checked ? 138+(i%4)*236 : 492
          const y = sheet.checked ? 261+Math.floor(i/4)*295 : 316+100*Number(scale.value)
          actor.root.setVisible(sheet.checked || i===0).setPosition(x,y)
            .setScale(sheet.checked ? 1 : Number(scale.value))
          const label = this.children.getByName(d) as Phaser.GameObjects.Text
          label.setVisible(sheet.checked).setPosition(x,y+36)
          for (const layer of layers) actor.appearance.visible(layer,input(layer)?.checked ?? true)
        })
        stack.textContent = novice.clips[clip!.value as State].order[face!.value as Facing].join(' · ')
      }
      panel.addEventListener('input',layout)
      layout()
    }
    update(_time:number,delta:number) {
      this.guides?.clear()
      this.actors.forEach((actor,i)=>{
        const dir = sheet.checked ? directions[i]! : face!.value as Facing
        actor.update(dir,clip!.value as State,pause.checked ? 0 : delta)
        if (actor.root.visible && pins.checked) {
          const { x,y,scaleX } = actor.root
          for (const t of Object.values(actor.pose.points)) {
            this.guides.fillStyle(0x15132b).fillCircle(x+t.x*scaleX,y+t.y*scaleX,5)
            this.guides.fillStyle(0xff6475).fillCircle(x+t.x*scaleX,y+t.y*scaleX,3)
          }
        }
      })
    }
  }
  new Phaser.Game({ type:Phaser.CANVAS, parent, width:984, height:638,
    transparent:true, audio:{noAudio:true}, scene:Preview })
}
