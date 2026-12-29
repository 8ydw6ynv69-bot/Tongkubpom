import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from '../src/simulation/town.ts'
import { clampZoom, validateSave, createAutosave, openSettings } from '../src/persistence.ts'

const valid = { version: 1, position: { x: 30.5, y: 12.25 }, zoom: 1.6 }
const initial = { version: 1, position: spawn, zoom: 1 }

test('valid saves restore exact position and zoom without sharing objects', () => {
  const saved = validateSave(valid)
  assert.deepEqual(saved, valid)
  assert.notEqual(saved.position, valid.position)
})

test('corruption, unknown versions, invalid zoom and malformed positions reset safely', () => {
  for (const data of [undefined, null, '{}', 0, {}, [], { ...valid, version: 2 },
    ...[0, 2.1, 0.7, NaN, Infinity, '1'].map(zoom => ({ ...valid, zoom })),
    ...[null, {}, { x: 0, y: NaN },
      { x: '4', y: 4 }].map(position => ({ ...valid, position })),
  ]) assert.deepEqual(validateSave(data), initial)
})

test('zoom limits are inclusive', () => {
  assert.equal(clampZoom(-1), 0.8)
  assert.equal(clampZoom(9), 2)
  for (const zoom of [0.8, 1, 2]) assert.equal(validateSave({ ...valid, zoom }).zoom, zoom)
})

test('autosave coalesces movement frames, flushes latest state and skips idle writes', () => {
  const writes = []
  const save = createAutosave(value => writes.push(value))
  for (let i = 0; i < 60; i++) save.changed({ x: i, y: 0 }, 1)
  save.changed(valid.position, valid.zoom)
  assert.equal(writes.length, 0)
  save.flush()
  save.flush()
  assert.deepEqual(writes, [valid])
})

test('IndexedDB unavailable in Node falls back to a playable session', async () => {
  const settings = await openSettings()
  assert.deepEqual(settings.saved, initial)
  assert.doesNotThrow(() => settings.write(valid))
})

test('version 1 town saves retain zoom and valid positions in the HD layout', () => {
  for (const position of [{x:0,y:-60},{x:-455,y:0}]) {
    const saved = validateSave({...valid,position})
    assert.deepEqual(saved,{...valid,position:position.x===0 ? spawn : position})
  }
})
