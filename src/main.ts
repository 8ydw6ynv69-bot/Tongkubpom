/// <reference types="vite/client" />
import {audio} from "./audio/audio.ts"
import Phaser from 'phaser'
import { openSettings } from './persistence.ts'
import { TownScene } from './view/TownScene.ts'
import './style.css'

const th = {
  townName: 'ซิลเวอร์เฮเวน',
  move: 'เคลื่อนที่',
  joystick: 'ลากเพื่อเคลื่อนที่',
  or: 'หรือ',
  landscape: 'หมุนอุปกรณ์เป็นแนวนอน',
  closer: 'ขยาย',
  farther: 'ย่อ',
  scale: 'กลับสู่ขนาดปกติ',
  fullscreen: 'เต็มหน้าจอ',
  exit: 'ออกจากโหมดเต็มหน้าจอ',
}
for (const key of Object.keys(th) as (keyof typeof th)[]) {
  document.querySelectorAll(`[data-text="${key}"]`).forEach(el => el.textContent = th[key])
  const el = document.getElementById(key)
  if (el) el.setAttribute('aria-label', th[key])
}
const full = document.querySelector<HTMLButtonElement>('#fullscreen')!
if (document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === 'function') {
  full.hidden = false
  full.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      // Some embedded browsers advertise fullscreen but reject the request.
      full.hidden = !document.fullscreenElement
    }
  })
  document.addEventListener('fullscreenchange', () => {
    full.setAttribute('aria-pressed', String(!!document.fullscreenElement))
    full.setAttribute('aria-label', document.fullscreenElement ? th.exit : th.fullscreen)
  })
}

const parent = document.querySelector<HTMLElement>('#game')!
// A higher backing resolution leaves world units and persisted zoom unchanged.
const display = { density: 2 }
function size() {
  const aspect = parent.clientWidth / Math.max(1, parent.clientHeight)
  // Keep even the widest view inside the painted map at 80% zoom.
  const height = Math.round(Math.min(980 / aspect, 640 / Math.max(1.12, Math.min(2, aspect))))
  return { width: Math.round(height * aspect) * display.density, height: height * display.density }
}

async function start() {
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('character')) {
    const { preview } = await import('./character/preview.ts')
    return preview(parent)
  }
  const settings = await openSettings(import.meta.env.GM_TEST ? 'fantasy-camp-gm' : 'fantasy-camp')
  audio.install()
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    ...size(),
    pixelArt: true,
    fps: { smoothStep: false },
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    scene: new TownScene(settings, display),
  })
  new ResizeObserver(() => {
    const { width, height } = size()
    if (game.isBooted && width > 0 && height > 0 &&
        (width !== game.scale.width || height !== game.scale.height)) game.scale.resize(width, height)
  }).observe(parent)
}

void start()
