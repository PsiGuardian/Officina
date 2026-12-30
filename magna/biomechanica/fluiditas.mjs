// Courbes de référence éditables, sans bruit, expérience ou biais d’identité.
// Temps en ms, longueurs en m avant adaptation au squelette. Les seuils restent expérimentaux.
import {profile} from './profils.mjs'
import {ease,pulse} from './motus.mjs'
const curves={
 // famille, durée, départ, maximum, fin, portée relative, côté prescrit
 F001:['direct',510,3,13,28,.956,'lead'], F002:['direct',605,4,15,29,.966,'rear'],
 F003:['direct',460,3,12,26,.76], F004:['direct',580,4,14,28,.92],
 F005:['direct',610,5,16,30,.95,'lead'], F006:['corps',590,4,15,28,.927,'lead'],
 F008:['direct',540,4,14,30,.84,'lead'], F009:['crochet',530,4,14,29,.64],
 F010:['crochet',660,5,16,30,.84], F011:['crochet',610,4,15,30,.78],
 F013:['crochet bas',590,5,15,29,.68], F018:['remontant',560,4,14,29,.65],
 F030:['bas',830,7,15,27,.91], F031:['bas',875,7,15,27,.92],
 F032:['circulaire',975,7,16,28,.935], F040:['frontal',815,6,14,26,.91],
 F045:['latéral',940,7,16,27,.92], F061:['circulaire',910,6,15,28,.925],
 F062:['frontal',800,6,14,26,.915], F063:['latéral',905,6,15,27,.918],
 F064:['direct',545,3,13,28,.942], F065:['crochet',605,5,15,29,.81]
}
export const codes=Object.freeze(Object.keys(curves))
export const opposite=s=>s==='l'?'r':'l'
const sign=s=>s==='l'?1:-1
export function action(code,side,lead,feint=false){
 if(!codes.includes(code)||![side,lead].every(s=>s==='l'||s==='r')) throw Error('Geste ou côté non pris en charge')
 const [family,ms,start,peak,end,reach,role]=curves[code]
 const arm=!['bas','latéral','frontal','circulaire'].includes(family)
 return {code,family,arm,lead,side:role==='lead'?lead:role==='rear'?opposite(lead):side,
  ms:feint?Math.round(.76*ms):ms,start,peak:feint?10:peak,end:feint?24:end,reach,feint}
}
export function sequence(id,lead,single=null,feint=false){
 const p=profile(id)
 return (single?[single]:p.chain).map((s,k)=>action(s.code,
  s.side==='lead'?lead:s.side==='rear'?opposite(lead):s.side,lead,!!s.feint||(k===0&&feint)))
}
// L’appui terminal devient l’origine du segment suivant. Un déplacement débute
// sur le premier segment seulement. Pas d’avance pendant une frappe unipodale.
export function plan(id,lead,single,feint,step,offset=0){
 const items=sequence(id,lead,single,feint)
 let z=offset
 return items.map((g,k)=>{
  const move=k===0&&g.arm?(g.code==='F005'?.085:g.code==='F004'?-.075:
    step==='in'?.085:step==='out'?-.075:0):0
  const prev=items[k-1],next=items[k+1]
  const row={...g,index:k,prev,next,z,move}
  z+=move
  return row
 })
}
const mix=(x,y,t)=>x+(y-x)*t
export function blend(a,b,t){
 const p={...a}
 for(const key of Object.keys(a))if(typeof a[key]==='number')p[key]=mix(a[key],b[key],t)
 return p
}
export function segmentAt(rows,t){
 t=Math.max(0,Math.min(rows.length*32,t))
 const k=Math.min(rows.length-1,Math.floor(t/32))
 return {g:rows[k],i:t-k*32}
}
// Raccord par conservation de l'engagement du tronc et de la main en rappel.
// Un seul instant de changement, exprimé dans les deux repères de temps.
function carry(i,g){
 if(g.prev&&i<9)return {from:g.prev,k:1-ease(i/9)}
 if(g.next&&i>23)return {from:g,k:ease((i-23)/9)}
 return {from:null,k:0}
}
export function referenceMotion(i,partner,config){
 const {g,defense,hit,hitAt,swap}=config
 const side=sign(g.side),lead=sign(g.lead)
 const p=partner?config.B:config.A
 const s=partner?sign(config.leadB):lead
 const morph=(!partner&&swap)?ease(i/32):0
 const style=morph?blend(p,swap,morph):p
 const k=swap?0:g.feint?.32:1
 const strike=(partner?0:k)*pulse(i,g.start,g.peak,g.end)
 const hip=partner?0:k*pulse(i,1,g.peak-2,30)
 const gather=partner?0:k*pulse(i,0,5,10)
 const join=partner?{k:0}:carry(i,g)
 const residue=(join.from?.feint?.45:1)*join.k
 const dir=sign(join.from?.side)
 const base=partner?0:g.z
 const delta=partner?0:g.move
 const slip=partner&&!swap&&defense==='slip'?pulse(i,2,g.peak,30):0
 const lean=partner&&!swap&&defense==='back'?pulse(i,1,g.peak,31):0
 const recoil=partner&&hit&&!g.feint?hit*pulse(i,hitAt,hitAt+4,32):0
 const support=g.arm||partner?0:ease(i/g.start)*(1-ease((i-g.end)/(32-g.end)))
 const wheel=['circulaire','bas','latéral'].includes(g.family)
 const pivot=partner?0:side*(g.arm?.17:wheel?-.84:-.26)*hip
 const body=base+delta*ease(i/27)
 const drop=style.knee+.021*gather+.026*slip+.015*recoil+.012*residue+
  (/corps|crochet bas/.test(g.family)?.047*strike:0)
 const yaw=-s*style.yaw-side*((g.arm?.26:wheel?.63:.31)*hip-.055*gather)-dir*.073*residue
 const shoulder=-side*((g.arm?.33:-.2)*strike-.052*gather)-dir*.079*residue
 const shift=partner?side*style.slip*slip:g.arm?side*(.018*gather-.023*hip):-side*(style.width+.009)*support+side*(g.family==='latéral'?.073:wheel?.046:.022)*hip
 const drive=partner?-.035*recoil-.035*lean:g.arm?.054*hip-.022*gather+.019*residue:
   (-side*s*style.depth-.014)*support+.017*hip+.019*residue
 function foot(f){
  const first=(delta>0)===(f===s)
  const travel=ease((i-(first?0:13))/13)
  // Les deux pieds se replacent successivement lorsqu’on change de profil.
  const part=swap&&!partner?ease((i-(f===s?0:16))/16):0
  const width=part?mix(p.width,swap.width,part):p.width
  const depth=part?mix(p.depth,swap.depth,part):p.depth
  const lift=(Math.abs(delta)*.25*Math.sin(Math.PI*travel))+.016*Math.sin(Math.PI*part)
  return {x:f*width,z:s*f*depth+base+delta*travel,lift}
 }
 return {g,lead:s,style,strike,hip,gather,recoil,slip,lean,body,yaw,shoulder,shift,drive,drop,
  pivot,foot,carrySide:join.from?.arm?sign(join.from.side):0,carry:residue}
}
export function markers(i,c){
 const m=referenceMotion(i,false,c),{g}=c
 const planted=['l','r'].filter(s=>m.foot(sign(s)).lift<1e-8&&(g.arm||s!==g.side||m.strike<1e-8))
 const phase=c.swap?'Changement de style':i===0&&g.prev?'Raccord':i<g.start?'Charge':i<g.peak?'Accélération':
  i===g.peak?(g.feint?'Feinte interrompue':'Extension'):i<g.end?'Rappel':g.next?'Liaison':'Stabilisation'
 return {code:g.code,side:g.side,lead:g.lead,feint:g.feint,progress:m.strike,planted,hit:c.hit,phase}
}
