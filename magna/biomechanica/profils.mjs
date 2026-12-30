// Réglages de démonstration de 06_Styles_MOTUS, communs à tous les personnages.
// Distances en m (poings en +Z depuis la tête, menton et bassin vers le bas,
// demi-écarts des pieds), angles en rad, tempo en multiplicateur de vitesse.
// Les chaînes ne contiennent que les frappes de 08_Etapes. Les côtés sont
// relatifs à la garde, y compris lorsque la main avant est la droite.
const lead = code => ({code, side: 'lead', feint: false})
const rear = code => ({code, side: 'rear', feint: false})

export const profiles = Object.freeze([
  {
    id: 'S01-01', name: 'Jab en orbite', guard: 'boxing',
    leadHand: .238, rearHand: .146, chin: .045, knee: .096, yaw: .34,
    width: .124, depth: .171, tempo: 1.07, slip: .057, angle: .14,
    chain: [lead('F005'), lead('F001')]
  },
  {
    id: 'S01-02', name: 'Pression compacte', guard: 'boxing',
    leadHand: .143, rearHand: .135, chin: .025, knee: .132, yaw: .16,
    width: .151, depth: .136, tempo: 1.10, slip: .083, angle: .22,
    chain: [lead('F013'), rear('F018')]
  },
  {
    id: 'S01-03', name: 'Épaule et riposte', guard: 'boxing',
    leadHand: .192, rearHand: .128, chin: .038, knee: .105, yaw: .39,
    width: .128, depth: .164, tempo: 1.02, slip: .062, angle: .21,
    chain: [rear('F002')]
  },
  {
    id: 'S01-04', name: 'Double appel', guard: 'boxing',
    leadHand: .246, rearHand: .151, chin: .042, knee: .100, yaw: .30,
    width: .132, depth: .175, tempo: 1.04, slip: .046, angle: .13,
    chain: [lead('F008'), lead('F001'), rear('F002')]
  },
  {
    id: 'S01-05', name: 'Couverture aux cordes', guard: 'boxing',
    leadHand: .146, rearHand: .130, chin: .018, knee: .124, yaw: .24,
    width: .145, depth: .140, tempo: .94, slip: .040, angle: .18,
    chain: [rear('F003')]
  },
  {
    id: 'S01-06', name: 'Coupe de trajectoire', guard: 'boxing',
    leadHand: .188, rearHand: .147, chin: .034, knee: .114, yaw: .27,
    width: .141, depth: .156, tempo: 1.05, slip: .069, angle: .17,
    chain: [lead('F001'), lead('F009')]
  },
  {
    id: 'S02-01', name: 'Demi-temps', guard: 'kick',
    leadHand: .182, rearHand: .156, chin: .040, knee: .101, yaw: .21,
    width: .144, depth: .146, tempo: 1.09, slip: .042, angle: .13,
    chain: [lead('F001'), rear('F002'), rear('F031')]
  },
  {
    id: 'S02-02', name: 'Feinte basse', guard: 'kick',
    leadHand: .231, rearHand: .148, chin: .049, knee: .110, yaw: .26,
    width: .137, depth: .163, tempo: .92, slip: .055, angle: .16,
    // Amorce uniquement, sans collision ni réaction d’impact.
    chain: [{code: 'F006', side: 'lead', feint: true}, rear('F010')]
  },
  {
    id: 'S02-03', name: 'Sortie inversée', guard: 'kick',
    leadHand: .195, rearHand: .164, chin: .052, knee: .097, yaw: .18,
    width: .146, depth: .139, tempo: 1.06, slip: .071, angle: .15,
    chain: [rear('F004'), lead('F001')]
  },
  {
    id: 'S02-04', name: 'Mobilité puis pression', guard: 'kick',
    leadHand: .207, rearHand: .155, chin: .044, knee: .108, yaw: .23,
    width: .150, depth: .151, tempo: 1.03, slip: .052, angle: .14,
    chain: [lead('F030'), lead('F009'), rear('F002')]
  },
  {
    id: 'S03-01', name: 'Barrière latérale', guard: 'sanda',
    leadHand: .251, rearHand: .169, chin: .072, knee: .104, yaw: .38,
    width: .131, depth: .177, tempo: 1.05, slip: .036, angle: .11,
    chain: [lead('F063')]
  },
  {
    id: 'S03-02', name: 'Capture et balayage', guard: 'sanda',
    leadHand: .205, rearHand: .184, chin: .081, knee: .134, yaw: .15,
    width: .159, depth: .134, tempo: .91, slip: .032, angle: .12,
    // Hors périmètre : capture M014, déséquilibre M051 et balayage F059.
    // F030 illustre seulement une trajectoire basse intérieure, sans saisie.
    chain: [lead('F030')]
  },
  {
    id: 'S03-03', name: 'Direct et sortie de bord', guard: 'sanda',
    leadHand: .214, rearHand: .162, chin: .058, knee: .109, yaw: .25,
    width: .149, depth: .150, tempo: 1.08, slip: .064, angle: .15,
    chain: [lead('F064'), rear('F065')]
  },
  {
    id: 'S03-04', name: 'Alternance des hauteurs', guard: 'sanda',
    leadHand: .225, rearHand: .172, chin: .064, knee: .116, yaw: .28,
    width: .152, depth: .165, tempo: .99, slip: .047, angle: .12,
    chain: [lead('F062'), lead('F064'), rear('F061')]
  },
  {
    id: 'S17-01', name: 'Contre en recul', guard: 'mma',
    leadHand: .249, rearHand: .178, chin: .079, knee: .113, yaw: .31,
    width: .147, depth: .165, tempo: 1.06, slip: .074, angle: .16,
    chain: [rear('F004')]
  },
  {
    id: 'S17-02', name: 'Retrait sur place', guard: 'mma',
    leadHand: .216, rearHand: .152, chin: .060, knee: .123, yaw: .24,
    width: .154, depth: .157, tempo: 1.01, slip: .066, angle: .19,
    chain: [rear('F002')]
  },
  {
    id: 'S17-03', name: 'Alternance des cibles', guard: 'mma',
    leadHand: .232, rearHand: .174, chin: .070, knee: .119, yaw: .20,
    width: .155, depth: .148, tempo: 1.03, slip: .054, angle: .14,
    chain: [rear('F031'), lead('F008'), rear('F002')]
  },
  {
    id: 'S17-04', name: 'Interception et séparation', guard: 'mma',
    leadHand: .259, rearHand: .194, chin: .087, knee: .130, yaw: .14,
    width: .158, depth: .136, tempo: .97, slip: .038, angle: .11,
    // La prise de contrôle et la séparation nécessitent le contact du partenaire.
    chain: [lead('F001')]
  }
].map(item => {
  item.chain.forEach(Object.freeze)
  Object.freeze(item.chain)
  return Object.freeze(item)
}))

export function profile(id) {
  const found = profiles.find(item => item.id === id)
  if (!found) throw new RangeError('Profil de combat inconnu' + (typeof id === 'string' ? ' : ' + id : ''))
  return found
}
