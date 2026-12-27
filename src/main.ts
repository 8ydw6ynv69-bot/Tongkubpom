import Phaser from 'phaser'
import { controls } from './controls.ts'
import { TownScene } from './view/TownScene.ts'
import './style.css'

const th = {
  townName: 'ซิลเวอร์เฮเวน',
  move: 'เคลื่อนที่',
  joystick: 'ลากเพื่อเคลื่อนที่',
  or: 'หรือ',
  landscape: 'หมุนอุปกรณ์เป็นแนวนอน',
}
for (const key of Object.keys(th) as (keyof typeof th)[]) {
  document.querySelectorAll(`[data-text="${key}"]`).forEach(el => el.textContent = th[key])
}
const pad = document.querySelector<HTMLElement>('#joystick')!
pad.setAttribute('aria-label', th.joystick)
const parent = document.querySelector<HTMLElement>('#game')!
function size() {
  const aspect = parent.clientWidth / parent.clientHeight
  const height = Math.round(640 / Math.max(1.12,Math.min(2,aspect)))
  return { width: Math.round(height*aspect), height }
}
const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent,
  ...size(),
  pixelArt: true,
  // The simulation caps long frames itself. Keep elapsed time at lower frame rates.
  fps: { smoothStep: false },
  banner: false,
  audio: { noAudio: true },
  input: { keyboard: false, mouse: false, touch: false },
  scene: new TownScene(controls(pad)),
})
new ResizeObserver(() => {
  const { width, height } = size()
  if (game.isBooted && width > 0 && height > 0) game.scale.resize(width, height)
}).observe(parent)
