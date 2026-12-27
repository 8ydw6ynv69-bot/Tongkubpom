import type { Point } from './simulation/movement.ts'

const movementKeys = ['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']

interface Actions {
  cancel(): void
  interrupt(): void
  tap(x: number, y: number): void
  zoom(factor: number): void
}

export function controls(canvas: HTMLCanvasElement, actions: Actions) {
  const pad = document.querySelector<HTMLElement>('#joystick')!
  const held = new Set<string>()
  const keys = { x: 0, y: 0 }
  const stick = { x: 0, y: 0 }
  let pointer: number | null = null
  const touches = new Map<number, Point>()
  let tap: Point | null = null

  function manual() {
    tap = null
    actions.cancel()
  }

  function drag(event: PointerEvent) {
    if (event.pointerId !== pointer) return
    const box = pad.getBoundingClientRect()
    const x = event.clientX - box.left - box.width / 2
    const y = event.clientY - box.top - box.height / 2
    const distance = Math.hypot(x, y)
    const scale = Math.min(1, box.width * 0.3 / distance)
    pad.style.setProperty('--dx', x * scale + 'px')
    pad.style.setProperty('--dy', y * scale + 'px')
    stick.x = distance < box.width * 0.08 ? 0 : x
    stick.y = distance < box.width * 0.08 ? 0 : y
  }

  function release() {
    pointer = null
    stick.x = stick.y = 0
    pad.style.removeProperty('--dx')
    pad.style.removeProperty('--dy')
  }

  pad.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return
    event.preventDefault()
    manual()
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

  const pressed = (arrow: string, key: string) => Number(held.has('Arrow'+arrow) || held.has('Key'+key))
  function refreshKeys() {
    keys.x = pressed('Right','D') - pressed('Left','A')
    keys.y = pressed('Down','S') - pressed('Up','W')
  }
  window.addEventListener('keydown', event => {
    if (!movementKeys.includes(event.code) || event.metaKey || event.ctrlKey || event.altKey) return
    event.preventDefault()
    if (event.repeat) return
    manual()
    held.add(event.code)
    refreshKeys()
  })
  window.addEventListener('keyup', event => {
    if (held.delete(event.code)) refreshKeys()
  })

  // Only a single, short-distance canvas gesture may become a destination.
  // After a pinch neither remaining finger can become a tap.
  window.addEventListener('pointerdown', () => { tap = null }, true)
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointer !== null || held.size) return
    canvas.setPointerCapture(event.pointerId)
    const point = { x: event.clientX, y: event.clientY }
    touches.set(event.pointerId, point)
    if (touches.size === 1 && event.isPrimary) tap = { ...point }
  })
  function pinchDistance() {
    const [a, b] = touches.values()
    return Math.hypot(a!.x - b!.x, a!.y - b!.y)
  }
  canvas.addEventListener('pointermove', event => {
    const point = touches.get(event.pointerId)
    if (!point) return
    const before = touches.size === 2 ? pinchDistance() : 0
    point.x = event.clientX
    point.y = event.clientY
    if (tap && Math.hypot(point.x - tap.x, point.y - tap.y) > 10) tap = null
    if (before > 4) actions.zoom(Math.max(1, pinchDistance()) / before)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(type, event => {
      if (!touches.delete(event.pointerId)) return
      const start = tap
      tap = null
      if (type !== 'pointerup' || !start || held.size || pointer !== null ||
          Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10 ||
          document.elementFromPoint(event.clientX, event.clientY) !== canvas) return
      const rect = canvas.getBoundingClientRect()
      actions.tap((event.clientX - rect.left) * canvas.width / rect.width,
        (event.clientY - rect.top) * canvas.height / rect.height)
    })
  }
  canvas.addEventListener('wheel', event => {
    event.preventDefault()
    tap = null
    const pixels = event.deltaY * (event.deltaMode === 0 ? 1 : 16)
    actions.zoom(Math.exp(-Math.max(-200, Math.min(200, pixels)) * 0.002))
  }, { passive: false })
  canvas.addEventListener('contextmenu', event => event.preventDefault())
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    canvas.addEventListener(type, event => event.preventDefault(), { passive: false })
  }
  document.querySelector('#closer')!.addEventListener('click', () => actions.zoom(1.2))
  document.querySelector('#farther')!.addEventListener('click', () => actions.zoom(1 / 1.2))
  document.querySelector('#scale')!.addEventListener('click', () => actions.zoom(0))

  function reset() {
    tap = null
    touches.clear()
    release()
    held.clear()
    refreshKeys()
    actions.interrupt()
  }
  window.addEventListener('blur', reset)
  window.addEventListener('pagehide', reset)
  document.addEventListener('visibilitychange', reset)
  window.addEventListener('resize', reset)
  return { read: () => pointer !== null ? stick : keys, reset }
}
