import test from 'node:test'
import assert from 'node:assert/strict'
import { canStand, speed } from '../src/simulation/movement.ts'
import { clearSegment, createPlanner, createWalker } from '../src/simulation/navigation.ts'
import { spawn, town } from '../src/simulation/town.ts'

const idle = { x: 0, y: 0 }
const bounds = { x: -50, y: -50, width: 100, height: 100 }
const north = { x: 0, y: -115 }
const east = { x: 126.5, y: 14 }

test('open ground uses one straight segment to the exact point', () => {
  const plan = createPlanner(town)
  assert.deepEqual(plan(spawn, east), [east])
})

test('the route around the fountain is clear along every segment and repeatable', () => {
  const plan = createPlanner(town)
  assert.equal(clearSegment(spawn, north, town), false)
  const path = plan(spawn, north)
  assert.ok(path.length > 1)
  assert.deepEqual(path.at(-1), north)
  assert.deepEqual(plan(spawn, north), path)
  let prev = spawn
  for (const p of path) {
    for (let i = 0; i <= 500; i++) {
      const x = prev.x + (p.x - prev.x) * i / 500
      const y = prev.y + (p.y - prev.y) * i / 500
      assert.ok(canStand({ x, y }, town))
    }
    prev = p
  }
})

test('diagonal cannot squeeze through touching expanded corners', () => {
  const world = { bounds, obstacles: [
    { x: 6, y: -50, width: 44, height: 46 },
    { x: -50, y: 4, width: 44, height: 46 },
  ] }
  const a = { x: -20, y: -20 }, b = { x: 20, y: 20 }
  assert.ok(canStand(a, world) && canStand(b, world))
  assert.equal(clearSegment(a, b, world), false)
  assert.equal(createPlanner(world)(a, b), null)
})

test('a walkable but isolated goal fails safely', () => {
  const world = { bounds, obstacles: [{ x: 10, y: -50, width: 1, height: 100 }] }
  const walker = createWalker(world, idle)
  assert.equal(walker.select({ x: 28, y: 0 }), false)
  walker.update(idle, 0.1)
  assert.deepEqual(walker.position, idle)
})

test('waypoints preserve speed, arrival and collision safety across frame rates', () => {
  const plan = createPlanner(town)(spawn, north)
  let length = 0, last = spawn
  for (const p of plan) {
    length += Math.hypot(p.x - last.x, p.y - last.y)
    last = p
  }
  for (const fps of [10, 30, 60, 120]) {
    const walker = createWalker(town, spawn)
    walker.select(north)
    let frames = 0
    while (walker.destination && frames < fps * 5) {
      const prev = walker.position
      walker.update(idle, 1 / fps)
      assert.ok(canStand(walker.position, town))
      assert.ok(Math.hypot(prev.x - walker.position.x, prev.y - walker.position.y) <= speed / fps + 1e-8)
      frames++
    }
    assert.equal(frames, Math.ceil(length / speed * fps))
    assert.deepEqual(walker.position, north)
    assert.equal(walker.destination, undefined)
  }
})

test('retargeting replaces the path and manual movement cancels it immediately', () => {
  const walker = createWalker(town, spawn)
  walker.select(north)
  walker.select(east)
  walker.update(idle, 0.05)
  assert.ok(walker.position.x > 0 && walker.position.y === spawn.y)
  walker.update({ x: -1, y: 1 }, 0.1)
  assert.ok(walker.position.x < 0 && walker.position.y > spawn.y)
  const stop = walker.position
  walker.update(idle, 0.1)
  assert.equal(walker.destination, undefined)
  assert.deepEqual(walker.position, stop)
})

test('a blocked or invalid replacement stops the previous route', () => {
  const walker = createWalker(town, spawn)
  for (const goal of [{ x: 0, y: -60 }, { x: 999, y: 0 }, { x: NaN, y: 0 }]) {
    walker.select(east)
    assert.equal(walker.select(goal), false)
    walker.update(idle, 0.1)
    assert.deepEqual(walker.position, spawn)
  }
})

test('unexpected new blockage stops movement without tunneling or retries', () => {
  const world = { bounds, obstacles: [] }
  const walker = createWalker(world, idle)
  walker.select({ x: 40, y: 0 })
  world.obstacles.push({ x: 7, y: -10, width: 1, height: 20 })
  walker.update(idle, 5)
  assert.deepEqual(walker.position, idle)
  assert.equal(walker.destination, undefined)
})
