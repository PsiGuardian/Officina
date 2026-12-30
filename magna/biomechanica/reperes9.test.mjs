import assert from 'node:assert/strict'
import {test} from 'node:test'
import {codes} from './fluiditas.mjs'
import {guides} from './reperes9.mjs'

test('Un repère de revue distinct par geste dans les deux gardes', () => {
  assert.equal(codes.length, 22)
  assert.deepEqual(Object.keys(guides).sort(), [...codes].sort())
  for (const key of ['focus', 'review']) {
    assert.equal(new Set(codes.map(code => guides[code][key])).size, codes.length)
  }
  assert.ok(Object.isFrozen(guides))
  for (const code of codes) {
    const guide = guides[code]
    assert.ok(Object.isFrozen(guide), code)
    assert.ok(['profile', 'front', 'top', 'three', 'back'].includes(guide.view), code)
    for (const [field, max] of [['focus', 53], ['review', 112]]) {
      const text = guide[field]
      assert.equal(typeof text, 'string', code)
      assert.ok(text.trim().length && text.length <= max, code + ' ' + field + ' ' + text.length)
      assert.doesNotMatch(text, /[:;]|\b(?:gauche|droite|HUM-\d+)\b/i, code)
    }
  }
})
