// Ne pas assimiler des images monoculaires à une capture de mouvement 3D.
const video=(title,url,status)=>({title,url,status})
const box=video('Tony Mack Elite Training · bibliothèque pédagogique (garde et six frappes)','https://tmackelitetraining.com/tmack-videos','Référence pédagogique indexée ; vidéo non mesurée')
const boxing=video('Joe Vargas · jab, cross, hook','https://www.youtube.com/watch?v=lPAMcxwCjEI','Référence pédagogique indexée ; vidéo non mesurée')
const stance=video('WUSHU TV / IWUF · garde et déplacements','https://www.youtube.com/watch?v=b8iW2i6kDkQ','Vidéo officielle indexée ; images non mesurées')
const round=video('Zhang Kaiyin / IWUF · circulaires gauche et droite','https://www.youtube.com/watch?v=AzNTEVdfZPM','Page consultée ; lecture vidéo bloquée au chargement')
const kicks=video('IWUF · techniques de pied de base','https://www.youtube.com/watch?v=5OOR7pmEE-w','Vidéo officielle indexée ; images non mesurées')
const thai=video('Howcast · démonstration de circulaire kick-boxing / muay-thaï','https://howcast.com/videos/504060-how-to-do-roundhouse-kick-in-kickboxing-muay-thai/','Présentation pédagogique consultée ; vidéo non mesurée')
const mocap=video('Gavagan & Sayers, 2017 · comparaison cinématique 3D de circulaires','https://doi.org/10.1371/journal.pone.0182645','Étude publiée ; pas de transfert direct des valeurs au rig')
const tyson=video('Mike Tyson · remontée courte (GIF observé auparavant)','https://tenor.com/view/mike-tyson-punch-knock-out-upper-cut-gif-13045171','Observation visuelle qualitative antérieure ; pieds masqués')
const conor=video('McGregor / Alvarez · photogrammes animés précédemment examinés','https://strikingthoughtssite.wordpress.com/2016/11/18/conor-mcgregor-vs-eddie-alvarez-fight-breakdown-of-the-notorious-left-hand-part-2-of-2/','Observation qualitative antérieure ; angles non étalonnés')
const check=video('Precision Boxing · check hook','https://precisionboxingandmma.com/2022/04/11/poughkeepsie-boxers-combo-of-the-week-great-for-practicing-your-check-hook/','Référence pédagogique indexée ; images non mesurées')
export const sources10={
 F001:[box,boxing],F002:[box,boxing,conor],F003:[box,conor],F004:[box,stance],F005:[box,stance],F006:[box],F008:[conor,box],
 F009:[box,boxing],F010:[box,boxing],F011:[check,box],F013:[box],F018:[tyson,box],
 F030:[thai,round,mocap],F031:[thai,round,mocap],F032:[round,thai,mocap],F040:[kicks],F045:[kicks],
 F061:[round,kicks,mocap],F062:[kicks],F063:[kicks],F064:[stance,boxing],F065:[stance,boxing]
}
