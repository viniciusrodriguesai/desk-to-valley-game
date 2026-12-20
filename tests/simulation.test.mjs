import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'

const path = new URL('../src/simulation/game.ts', import.meta.url)
const game = existsSync(path) ? await import(path.href) : {}
const start = { version: 1, day: 1, energy: 100, skill: 0 }

test('first visit starts with a full day of energy', () => {
  assert.deepEqual(game.restore?.(null), start)
})

test('studying spends 20 energy to earn one skill', () => {
  assert.deepEqual(game.act?.(start, 'study'), { ...start, energy: 80, skill: 1 })
})

test('coding spends the last 40 energy for three skill', () => {
  assert.deepEqual(game.act?.({ ...start, energy: 40 }, 'code'), { ...start, energy: 0, skill: 3 })
})

test('insufficient energy prevents earning skill or taking on debt', () => {
  const tired = { ...start, energy: 20 }
  assert.deepEqual(game.act?.(tired, 'code'), tired)
})

test('rest advances one day and restores energy while keeping skill', () => {
  assert.deepEqual(game.act?.({ ...start, day: 4, energy: 0, skill: 6 }, 'rest'),
    { ...start, day: 5, skill: 6 })
})

test('versioned JSON reloads progress', () => {
  const saved = { version: 1, day: 3, energy: 60, skill: 7 }
  assert.deepEqual(game.restore?.(JSON.stringify(saved)), saved)
})

test('corrupt JSON safely falls back to a fresh game', () => {
  assert.deepEqual(game.restore?.('{"day":'), start)
})

test('unsupported or impossible saves cannot poison progression', () => {
  for (const patch of [{ version: 2 }, { day: 0 }, { energy: 101 }, { skill: -1 }, { day: '3' }]) {
    assert.deepEqual(game.restore?.(JSON.stringify({ ...start, ...patch })), start)
  }
})
