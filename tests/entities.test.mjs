import test from 'node:test'
import assert from 'node:assert/strict'
import { actor, damage, monsters } from '../src/simulation/entities.ts'
import { speed } from '../src/simulation/movement.ts'

test('prototype data produces independent actors with valid impact windows', () => {
  const hero = actor('p','player',{x:0,y:0})
  assert.deepEqual([hero.hp,hero.sp,hero.stats.speed],[300,100,speed])
  for (const type of Object.keys(monsters)) {
    const enemy = actor(type,type,hero.position)
    assert.notEqual(hero.faction,enemy.faction)
    assert.ok(enemy.stats.impact > 0 && enemy.stats.impact < 1/enemy.stats.aspd)
    enemy.hp = 0
    assert.equal(enemy.alive,false)
    assert.ok(actor('other',type,hero.position).alive)
  }
})
test('physical damage rounds once and has a floor of one', () => {
  assert.deepEqual([5,8,15].map(def=>damage(30,def)),[29,28,26])
  assert.deepEqual([8,15,25].map(atk=>damage(atk,10)),[7,14,23])
  assert.equal(damage(0,999),1)
})
