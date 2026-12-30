import assert from 'node:assert/strict'
import {test} from 'node:test'
import {profiles, profile} from './profils.mjs'

// Référence autonome issue de 06_Styles_MOTUS et 08_Etapes. Les deux dépôts
// peuvent exécuter ces tests sans installer le corpus, le moteur ou les GLB.
// A = avant, R = arrière, * = amorce sans collision.
const reference = [
  ['S01-01', 'boxing', 'Jab en orbite',              'F005A F001A'],
  ['S01-02', 'boxing', 'Pression compacte',          'F013A F018R'],
  ['S01-03', 'boxing', 'Épaule et riposte',          'F002R'],
  ['S01-04', 'boxing', 'Double appel',               'F008A F001A F002R'],
  ['S01-05', 'boxing', 'Couverture aux cordes',      'F003R'],
  ['S01-06', 'boxing', 'Coupe de trajectoire',       'F001A F009A'],
  ['S02-01', 'kick',   'Demi-temps',                 'F001A F002R F031R'],
  ['S02-02', 'kick',   'Feinte basse',               'F006A* F010R'],
  ['S02-03', 'kick',   'Sortie inversée',            'F004R F001A'],
  ['S02-04', 'kick',   'Mobilité puis pression',     'F030A F009A F002R'],
  ['S03-01', 'sanda',  'Barrière latérale',          'F063A'],
  ['S03-02', 'sanda',  'Capture et balayage',        'F030A'], // substitut de trajectoire
  ['S03-03', 'sanda',  'Direct et sortie de bord',   'F064A F065R'],
  ['S03-04', 'sanda',  'Alternance des hauteurs',    'F062A F064A F061R'],
  ['S17-01', 'mma',    'Contre en recul',            'F004R'],
  ['S17-02', 'mma',    'Retrait sur place',          'F002R'],
  ['S17-03', 'mma',    'Alternance des cibles',      'F031R F008A F002R'],
  ['S17-04', 'mma',    'Interception et séparation', 'F001A']
]

const limits = {
  leadHand: [.125, .265], rearHand: [.125, .265], chin: [0, .1],
  knee: [.092, .137], yaw: [.12, .4], width: [.12, .16], depth: [.13, .18],
  tempo: [.88, 1.12], slip: [.025, .09], angle: [.10, .23]
}
const allowed = new Set([
  'F001', 'F002', 'F003', 'F004', 'F005', 'F006', 'F008', 'F009', 'F010',
  'F011', 'F013', 'F018', 'F030', 'F031', 'F032', 'F040', 'F045', 'F061',
  'F062', 'F063', 'F064', 'F065'
])

test('18 profils publics, ordonnés et distincts, accessibles par identifiant seul', () => {
  assert.ok(Array.isArray(profiles) && Object.isFrozen(profiles))
  assert.equal(profiles.length, 18)
  assert.deepEqual(profiles.map(p => p.id), reference.map(([id]) => id))
  const poses = profiles.map(p => [p.leadHand, p.rearHand, p.chin, p.knee, p.yaw, p.width, p.depth].join('/'))
  assert.equal(new Set(poses).size, profiles.length)
  assert.equal(profile.length, 1)
  assert.throws(() => profiles.pop(), TypeError)
})

for (const [id, guard, name, sequence] of reference) {
  test(id + ' • ' + name, () => {
    const p = profile(id)
    assert.equal(p, profiles.find(item => item.id === id))
    assert.equal(p.name, name)
    assert.equal(p.guard, guard)
    assert.ok(Object.isFrozen(p))
    assert.deepEqual(Reflect.ownKeys(p).sort(), ['id', 'name', 'guard', 'chain', ...Object.keys(limits)].sort())
    for (const [key, [min, max]] of Object.entries(limits)) {
      assert.ok(Number.isFinite(p[key]) && p[key] >= min && p[key] <= max, key + ' hors limites')
      assert.throws(() => { p[key] = 0 }, TypeError)
    }

    assert.ok(Array.isArray(p.chain) && Object.isFrozen(p.chain))
    assert.ok(p.chain.length >= 1 && p.chain.length <= 4)
    assert.throws(() => p.chain.push({}), TypeError)
    const actions = p.chain.map(action => {
      assert.ok(Object.isFrozen(action))
      assert.deepEqual(Reflect.ownKeys(action).sort(), ['code', 'feint', 'side'])
      assert.ok(allowed.has(action.code))
      assert.ok(['lead', 'rear'].includes(action.side))
      assert.equal(action.feint, id === 'S02-02' && action.code === 'F006')
      assert.throws(() => { action.code = 'F059' }, TypeError)
      return action.code + (action.side === 'lead' ? 'A' : 'R') + (action.feint ? '*' : '')
    })
    assert.equal(actions.join(' '), sequence)
    assert.equal(profile(id), p)
  })
}

test('Aucun profil par défaut ni identification par ressemblance', () => {
  for (const id of [undefined, null, '', 'S01-00', 'S01-01 ', 's01-01', 'boxing',
    'constructor', '__proto__', 1, NaN, ['S01-01'], {}, Symbol()]) {
    assert.throws(() => profile(id), RangeError)
  }
})
