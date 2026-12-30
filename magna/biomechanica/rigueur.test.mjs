import test from 'node:test'
import assert from 'node:assert/strict'
import {platform} from './equilibrium.mjs'
import {checkPose} from './rigueur.mjs'

const v = (x=0, y=0, z=0) => ({x, y, z})
function pose() {
  const seg = Array.from({length: 12}, () => [v(), v(0, .4), .04])
  for (const [i, x] of [[6, .13], [11, -.13]]) seg[i] = [v(x, .09, -.1), v(x, .03, .1), .04]
  return {seg, pts: seg.flatMap(([p, q]) => [p, q]), C: v(0, .92), scale: 1,
    stats: [8, .001, 139, .009, 145, .004, 3, .003]}
}
function frame(planted=['l', 'r']) {
  const reference = {code:'test', side:'r', lead:'l', feint:false, progress:.5, planted, hit:0, phase:'retour'}
  return {a:pose(), b:pose(), h:[], detail:{reference}}
}

test('mesures en mètres, bornes inclusives et absence de mutation', () => {
  const current = frame(), before = frame()
  current.h = [[12, 4, .005, v()], [11, 6, .001, v()]]
  current.a.stats[5] = .010
  current.b.stats[3] = .12
  current.a.seg[6][1].x += .003
  const snapshot = structuredClone([current, before])
  const result = checkPose(current, before)
  assert.ok(Math.abs(result.drift - .003) < 1e-12)
  assert.deepEqual(result, {ok:true, issues:[], drift:result.drift, residual:.01, overlap:.005,
    margin:platform(current.a).margin})
  assert.deepEqual([current, before], snapshot)
})

test('dérive horizontale maximale des orteils encore ancrés, sans pénaliser le pivot', () => {
  const current = frame(), before = frame()
  current.a.seg[6][0].x += .06
  current.a.seg[11][1].y += .01
  assert.equal(checkPose(current, before).drift, 0)
  current.a.seg[6][1].x += .001
  current.a.seg[11][1].x -= .003
  current.a.seg[11][1].z -= .004
  const result = checkPose(current, before)
  assert.ok(Math.abs(result.drift - .005) < 1e-12)
  assert.equal(result.ok, false)
  before.detail.reference.planted = ['l']
  assert.ok(checkPose(current, before).ok)
  current.detail.reference.planted = ['r']
  assert.equal(checkPose(current, before).drift, 0)
  assert.equal(checkPose(current).drift, 0)
})

test('marge négative indicative et appui obligatoire', () => {
  const current = frame(['r'])
  current.a.C.x = .55
  const result = checkPose(current)
  assert.ok(result.ok && result.margin < 0)
  for (const i of [6, 11]) for (const p of current.a.seg[i].slice(0, 2)) p.y = .3
  assert.equal(checkPose(current).margin, null)
  assert.equal(checkPose(current).ok, false)
  for (const list of [[], ['r', 'r'], ['x'], null]) assert.equal(checkPose(frame(list)).ok, false)
})

test('flexions des deux acteurs avec tolérance de 0,01 degré', () => {
  for (const key of ['a','b']) for (const [index, bound, sign] of [[0,8,-1],[2,139,1],[4,145,1],[6,3,-1]]) {
    const current = frame()
    current[key].stats[index] = bound + sign * .009
    assert.ok(checkPose(current).ok)
    current[key].stats[index] = bound + sign * .011
    assert.equal(checkPose(current).ok, false)
  }
})

test('feinte sans réaction et cumul des défauts de contact et de portée', () => {
  const current = frame()
  current.detail.reference.feint = true
  assert.ok(checkPose(current).ok)
  current.detail.reference.hit = .01
  assert.equal(checkPose(current).ok, false)
  current.a.stats[7] = .0101
  current.h = [[1, 0, .002, v()], [2, 1, .0051, v()]]
  const result = checkPose(current)
  assert.equal(result.issues.length, 3)
  assert.equal(result.residual, .0101)
  assert.equal(result.overlap, .0051)
})

test('les trames mal formées échouent sans exception ni mesure non finie', () => {
  assert.equal(checkPose(null).ok, false)
  for (const damage of [
    f => { f.a.seg[6] = null }, f => { f.b.pts.push(v(NaN)) }, f => { f.b.seg[2][2] = Infinity },
    f => { f.a.stats[1] = NaN }, f => { f.b.stats[4] = Infinity }, f => { f.b.stats.pop() },
    f => { f.a.C.z = NaN }, f => { f.a.scale = Infinity }, f => { f.h = [[1, 0, NaN, v()]] },
    f => { f.h = [[1, 0, .001, v(0, Infinity)]] }, f => { f.detail.reference.hit = -1 },
    f => { f.detail.reference.progress = 1.01 }, f => { f.detail.reference.side = 'g' },
    f => { f.detail.reference.lead = null }, f => { f.detail = null },
    f => { f.detail.reference.phase = NaN }, f => { f.detail.reference.code = '' },
    (f, p) => { p.a.seg[11][1].z = NaN }
  ]) {
    const current = frame(), before = frame()
    damage(current, before)
    const result = checkPose(current, before)
    assert.equal(result.ok, false)
    assert.ok([result.drift, result.overlap, result.residual].every(Number.isFinite))
    assert.ok(result.margin === null || Number.isFinite(result.margin))
  }
})
