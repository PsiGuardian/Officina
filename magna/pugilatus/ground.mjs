// Exercice discret. Les deux personnes se font face, donc A gauche rencontre B droite.
// Les observations sont fournies par l'atelier. Aucune avance de temps implicite.
const opposite = {L:'R', R:'L'}
export function start(position='SOL-19') {
  if (!['SOL-19','SOL-03'].includes(position)) throw RangeError(position)
  return {position, L:null, R:null, contact:true, support:true, pending:null}
}
function ready(s,side) {
  return s.contact && s.support && s[side]==='A' && !s[opposite[side]]
}
export function step(state,{action,actor='A',side}) {
  const s={...state}
  const hand=actor==='A'?side:opposite[side]
  if (!['A','B'].includes(actor) || !['SOL-19','SOL-03'].includes(s.position)) return state
  switch(action) {
    case 'take':
    case 'release':
      if (!['L','R'].includes(side) || !s.contact) return state
      if (action==='take' ? !!s[hand] : s[hand]!==actor) return state
      s[hand]=action==='take'?actor:null
      break
    case 'support': s.support=!s.support; break
    case 'contact':
      s.contact=!s.contact
      if(!s.contact) s.L=s.R=null
      break
    case 'begin':
      if(actor!=='A'||s.pending||!['L','R'].includes(side)||!ready(s,side))return state
      s.pending=side
      break
    case 'cancel': s.pending=null; break
    case 'finish':
      if(actor!=='A'||!s.pending||!ready(s,s.pending))return state
      s.position=s.position==='SOL-19'?'SOL-33':'SOL-35'
      s.L=s.R=null
      s.pending=null
      break
    default: return state
  }
  if(s.pending&&!ready(s,s.pending))s.pending=null
  return s
}
