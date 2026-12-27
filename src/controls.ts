import type { Point } from './simulation/movement.ts'

const movementKeys = ['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']

export function controls(pad: HTMLElement) {
  const held = new Set<string>()
  let pointer: number | null = null
  let stick = { x: 0, y: 0 }

  function drag(event: PointerEvent) {
    if (event.pointerId !== pointer) return
    const box = pad.getBoundingClientRect()
    const x = event.clientX - box.left - box.width / 2
    const y = event.clientY - box.top - box.height / 2
    const distance = Math.hypot(x, y)
    const scale = Math.min(1, box.width * 0.3 / distance)
    pad.style.setProperty('--dx', x * scale + 'px')
    pad.style.setProperty('--dy', y * scale + 'px')
    stick = distance < box.width * 0.08 ? { x: 0, y: 0 } : { x, y }
  }

  function release() {
    pointer = null
    stick = { x: 0, y: 0 }
    pad.style.removeProperty('--dx')
    pad.style.removeProperty('--dy')
  }

  function reset() {
    release()
    held.clear()
  }

  pad.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return
    event.preventDefault()
    pointer = event.pointerId
    pad.setPointerCapture(pointer)
    drag(event)
  })
  for (const type of ['pointercancel','pointerup','lostpointercapture'] as const) {
    pad.addEventListener(type, event => {
      if (event.pointerId === pointer) release()
    })
  }
  pad.addEventListener('pointermove', drag)
  window.addEventListener('keydown', event => {
    if (!movementKeys.includes(event.code) || event.metaKey || event.ctrlKey || event.altKey) return
    event.preventDefault()
    held.add(event.code)
  })
  window.addEventListener('keyup', event => held.delete(event.code))
  window.addEventListener('blur', reset)
  window.addEventListener('pagehide', reset)
  document.addEventListener('visibilitychange', reset)
  window.addEventListener('resize', release)

  const pressed = (arrow: string, key: string) => Number(held.has('Arrow'+arrow) || held.has('Key'+key))
  return (): Point => pointer !== null ? stick : {
    x: pressed('Right','D') - pressed('Left','A'),
    y: pressed('Down','S') - pressed('Up','W'),
  }
}
