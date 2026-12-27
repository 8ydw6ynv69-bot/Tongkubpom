import test from 'node:test'
import assert from 'node:assert/strict'
import { canStand, direction, move, speed } from '../src/simulation/movement.ts'
import { town, spawn } from '../src/simulation/town.ts'

const origin = { x: 0, y: 0 }
const open = { bounds: { x: -200, y: -200, width: 400, height: 400 }, obstacles: [] }
function travel(input, world = open, fps = 60, start = origin) {
  let pos = start
  for (let i = 0; i < fps; i++) pos = move(pos, input, 1 / fps, world)
  return pos
}

test('all eight directions travel the same distance at 30, 60 and 120 fps', () => {
  for (const fps of [30, 60, 120]) {
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
      if (!x && !y) continue
      const p = travel({ x, y }, open, fps)
      assert.equal(Math.sign(p.x), x)
      assert.equal(Math.sign(p.y), y)
      assert.ok(Math.abs(Math.hypot(p.x, p.y) - speed) < 1e-8)
    }
  }
})

test('joystick angles snap to the nearest of eight directions', () => {
  assert.deepEqual(direction({ x: 20, y: -8 }), { x: 1, y: 0 })
  assert.deepEqual(direction({ x: 20, y: -9 }), direction({ x: 1, y: -1 }))
})

test('idle, invalid input and invalid times produce no motion', () => {
  assert.deepEqual(travel(origin), origin)
  assert.deepEqual(travel({ x: NaN, y: 1 }), origin)
  for (const dt of [0, -1, Infinity, NaN])
    assert.deepEqual(move(origin, { x: 1, y: 0 }, dt, open), origin)
})

test('feet stay inside all four map boundaries', () => {
  const small = { bounds: { x: -20, y: -20, width: 40, height: 40 }, obstacles: [] }
  for (const sign of [-1, 1]) {
    const p = travel({ x: sign, y: sign }, small)
    assert.ok(canStand(p, small))
    assert.ok(p.x * sign > 13 && p.x * sign <= 14)
    assert.ok(p.y * sign > 15 && p.y * sign <= 16)
  }
})

test('a delayed frame cannot cross a thin wall, and diagonal movement slides along it', () => {
  const world = { ...open, obstacles: [{ x: 7, y: -100, width: 1, height: 200 }] }
  const stopped = move(origin, { x: 1, y: 0 }, 5, world)
  assert.ok(stopped.x <= 1 && canStand(stopped, world))
  const slide = travel({ x: 1, y: 1 }, world)
  assert.ok(slide.x <= 1 && slide.y > 60)
})

test('Silverhaven spawn is clear and walking north stops at the fountain', () => {
  assert.ok(canStand(spawn, town))
  const p = travel({ x: 0, y: -1 }, town, 60, spawn)
  assert.ok(p.y < -36 && p.y >= -38 && canStand(p, town))
  for (const prop of town.props) assert.equal(canStand(prop, town), false, prop.id)
})
