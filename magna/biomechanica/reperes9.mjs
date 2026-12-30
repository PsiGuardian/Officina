// Repères d’observation communs aux deux gardes, sans score de maîtrise.
export const guides = Object.freeze({
  F001: {
    focus: 'Ligne du poing avant et retour en garde',
    review: 'Suivre le poignet à l’aller et au retour. Vérifier que la main arrière reste près de la joue.',
    view: 'front'
  },
  F002: {
    focus: 'Rotation du bassin et avancée de l’épaule arrière',
    review: 'Comparer le départ du bassin, de l’épaule et du poing. Repérer un éventuel glissement du pied arrière.',
    view: 'three'
  },
  F003: {
    focus: 'Extension brève du bras, coude encore fléchi',
    review: 'Arrêter la lecture au maximum de l’extension. Vérifier la flexion du coude et la stabilité de la tête.',
    view: 'profile'
  },
  F004: {
    focus: 'Poing en avant pendant le recul du bassin',
    review: 'Observer le départ du pied arrière, puis le rappel du pied avant. Vérifier que les appuis restent séparés.',
    view: 'profile'
  },
  F005: {
    focus: 'Avancée coordonnée du pied et du poing avant',
    review: 'Comparer la pose du pied avant avec l’extension du bras. Surveiller le retour du pied arrière sous le corps.',
    view: 'profile'
  },
  F006: {
    focus: 'Abaissement du bassin et direct à mi-hauteur',
    review: 'Suivre la flexion des genoux et la hauteur du poing. Repérer toute cassure du tronc pendant la descente.',
    view: 'three'
  },
  F008: {
    focus: 'Main avant en reconnaissance de la distance',
    review: 'Comparer la portée au jab simple. Observer le déplacement du buste et la fluidité du retrait de la main.',
    view: 'profile'
  },
  F009: {
    focus: 'Arc serré du poing autour d’un coude fléchi',
    review: 'Vu du dessus, suivre la courbe du poing. Vérifier que le coude accompagne la rotation sans s’ouvrir brusquement.',
    view: 'top'
  },
  F010: {
    focus: 'Arc ample et ouverture progressive du coude',
    review: 'Comparer le rayon de la courbe au crochet court. Contrôler la continuité entre l’avant-bras et le poignet.',
    view: 'top'
  },
  F011: {
    focus: 'Crochet et changement d’angle sur le pied avant',
    review: 'Suivre le pivot du pied avant et la trajectoire du pied arrière. Comparer les axes avant et après le crochet.',
    view: 'top'
  },
  F013: {
    focus: 'Trajectoire courbe à hauteur du tronc',
    review: 'Observer la descente du bassin avant la rotation. Vérifier que la main opposée reste haute pendant la courbe.',
    view: 'three'
  },
  F018: {
    focus: 'Remontée courte du poing près du buste',
    review: 'Suivre le point bas du poing puis sa montée. Surveiller le coude sous le poignet et le redressement du buste.',
    view: 'profile'
  },
  F030: {
    focus: 'Arc bas de l’intérieur vers l’extérieur',
    review: 'Observer le passage du pied près de l’axe du corps. Vérifier que les genoux ne se traversent pas au rappel.',
    view: 'front'
  },
  F031: {
    focus: 'Arc bas de l’extérieur vers l’intérieur',
    review: 'Comparer le trajet de la cheville à celui du low kick intérieur. Contrôler le pivot du pied au sol.',
    view: 'three'
  },
  F032: {
    focus: 'Rotation de la hanche à mi-hauteur',
    review: 'Suivre le pivot de l’appui, la montée du genou et la courbe du tibia. Repérer un éventuel saut du bassin.',
    view: 'back'
  },
  F040: {
    focus: 'Montée du genou, extension puis repli frontal',
    review: 'Suivre la cheville de profil. Vérifier que le genou se replie avant que le pied ne redescende au sol.',
    view: 'profile'
  },
  F045: {
    focus: 'Présentation de la hanche et du talon de côté',
    review: 'Au maximum de l’extension, comparer les axes du bassin, du genou et du talon. Examiner le pivot de l’appui.',
    view: 'three'
  },
  F061: {
    focus: 'Déroulé circulaire de la cuisse puis du tibia',
    review: 'Observer le décalage entre le genou et la cheville. Suivre le trajet du pied au changement de direction.',
    view: 'three'
  },
  F062: {
    focus: 'Poussée frontale du talon dans l’axe du bassin',
    review: 'Comparer l’avancée de la hanche et du talon. Vérifier l’orientation des orteils au début du repli.',
    view: 'profile'
  },
  F063: {
    focus: 'Genou ramené puis poussée latérale du talon',
    review: 'Suivre le dépliage latéral et le retour du genou. Vérifier que le pied d’appui ne dérive pas sous le buste.',
    view: 'three'
  },
  F064: {
    focus: 'Trajet direct et alignement de l’avant-bras',
    review: 'Observer l’axe du poignet pendant l’extension. Contrôler le retour du coude près du flanc.',
    view: 'front'
  },
  F065: {
    focus: 'Balancement horizontal du bras avec le tronc',
    review: 'Comparer la rotation du tronc et l’arc du poing. Vérifier que l’épaule freine sans à-coup au retour.',
    view: 'top'
  }
})

for (const guide of Object.values(guides)) Object.freeze(guide)
