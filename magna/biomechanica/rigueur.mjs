import {platform} from './equilibrium.mjs'

// Indices de masses et ordre des paires [flexion en degrés, résidu en mètres] de pose().
const feet = {l: 6, r: 11}
const limits = [
  ['coude droit', 8, 145], ['genou droit', 3, 139],
  ['coude gauche', 8, 145], ['genou gauche', 3, 139]
]
const finite = Number.isFinite
const point = p => finite(p?.x) && finite(p.y) && finite(p.z)
const segment = s => Array.isArray(s) && point(s[0]) && point(s[1]) && finite(s[2]) && s[2] >= 0
const side = s => s === 'l' || s === 'r'
const label = x => finite(x) || (typeof x === 'string' && x.trim().length > 0)
const ratio = x => finite(x) && x >= 0 && x <= 1
const anchors = list => Array.isArray(list) && list.length > 0 &&
  list.length === new Set(list).size && list.every(side) && !list.includes(undefined)

/** Vérifie une pose et, si fournie, sa transition depuis la pose précédente du même geste.
 * La marge statique est indicative pendant un mouvement. Les issues sont bloquantes.
 */
export function checkPose(frame, previous = null) {
  const {a, b, h, detail} = frame ?? {}
  const ref = detail?.reference
  const issues = []
  let drift = 0, residual = 0, overlap = 0, margin = null

  if (!label(ref?.code) || !label(ref?.phase) || !side(ref?.side) || !side(ref?.lead) ||
      !ratio(ref?.progress) || !ratio(ref?.hit) || typeof ref?.feint !== 'boolean')
    issues.push('Référence de frappe invalide')
  if (ref?.feint && ref.hit > 0) issues.push('Réaction à une feinte')

  for (const [id, pose] of [['A', a], ['B', b]]) {
    const {pts, seg, C, scale, stats} = pose ?? {}
    if (!point(C) || !finite(scale) || scale <= 0 ||
        !Array.isArray(pts) || !pts.length || !pts.every(point) || pts.includes(undefined) ||
        !Array.isArray(seg) || seg.length < 12 || !seg.every(segment) || seg.includes(undefined)) {
      issues.push(id + ' · géométrie invalide')
    }
    if (!Array.isArray(stats) || stats.length !== 8) {
      issues.push(id + ' · données IK incomplètes')
      continue
    }
    limits.forEach(([joint, min, max], i) => {
      const angle = stats[2*i], error = stats[2*i + 1]
      if (!finite(angle) || angle < min - .01 || angle > max + .01)
        issues.push(id + ' · ' + joint + ' hors limites')
      if (!finite(error) || error < 0) issues.push(id + ' · résidu IK invalide')
      else if (id === 'A') residual = Math.max(residual, error)
    })
  }

  if (point(a?.C) && segment(a?.seg?.[6]) && segment(a?.seg?.[11])) {
    const estimate = platform(a).margin
    if (finite(estimate)) margin = estimate
    else if (estimate !== null) issues.push('Marge non finie')
  }
  const planted = ref?.planted, before = previous?.detail?.reference?.planted
  if (!anchors(planted)) issues.push('Appuis absents ou invalides')
  else {
    // Même critère de proximité du sol que platform(), même en appui sur la pointe.
    if (!planted.some(s => {
      const foot = a?.seg?.[feet[s]]
      return segment(foot) && (foot[0].y <= .14 || foot[1].y <= .077)
    })) issues.push('Aucun appui au sol')
    if (previous !== null && !anchors(before)) issues.push('Appuis précédents invalides')
    else if (previous !== null) for (const s of planted) {
      if (!before.includes(s)) continue
      // Pivot sur l’avant-pied autorisé. La dérive au sol se mesure sur XZ.
      const toe = a?.seg?.[feet[s]]?.[1], prior = previous.a?.seg?.[feet[s]]?.[1]
      if (!point(toe) || !point(prior)) {
        issues.push('Orteil invalide')
        continue
      }
      const delta = Math.hypot(toe.x - prior.x, toe.z - prior.z)
      if (finite(delta)) drift = Math.max(drift, delta)
      else issues.push('Dérive non finie')
    }
  }

  if (!Array.isArray(h)) issues.push('Contacts absents')
  else for (const contact of h) {
    if (!Array.isArray(contact) || !Number.isInteger(contact[0]) || !Number.isInteger(contact[1]) ||
        !finite(contact[2]) || contact[2] < 0 || !point(contact[3])) issues.push('Contact invalide')
    else overlap = Math.max(overlap, contact[2])
  }
  // Absorber l’arrondi de soustractions de coordonnées aux bornes inclusives.
  if (drift > .003 + 1e-12) issues.push('Dérive au sol > 3 mm')
  if (residual > .010) issues.push('Résidu IK de A > 10 mm')
  if (overlap > .005) issues.push('Chevauchement > 5 mm')
  return {ok: issues.length === 0, issues, drift, residual, overlap, margin}
}
