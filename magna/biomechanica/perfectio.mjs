// IX · réglages artistiques, à examiner sur HUMANUM. Toutes les valeurs
// linéaires sont en mètres avant adaptation. Les angles sont en radians.
import {ease,pulse} from './motus.mjs'
import {action,opposite} from './fluiditas.mjs'

// Rôle de la variante de référence, rotation bassin / thorax additionnel,
// pivot, flexion préparatoire, couloir latéral, hauteur d'arc, décalage
// à l'arrivée, avance, ouverture du coude ou du genou. Le signe du
// couloir est local au côté actif. Valeurs distinctes à l'aller et au rappel.
const rows={
 F001:['lead',.15,.22,.07,.009,.006, .002,.000,.044,.16],
 F002:['rear',.41,.32,.40,.018,.012,-.012,.003,.075,.22],
 F003:['rear',.26,.20,.21,.012,.021,-.021,.009,.034,.22],
 F004:['rear',.24,.24,.14,.012,.013,-.009,.000,.012,.19],
 F005:['lead',.18,.24,.11,.015,.007, .004,.000,.046,.16],
 F006:['lead',.19,.25,.13,.073,.012,-.022,.018,.049,.18],
 F008:['lead',.10,.14,.04,.004,.004, .011,.006,.020,.11],
 F009:['lead',.32,.27,.32,.018,.119, .018,.020,.023,.94],
 F010:['rear',.45,.34,.44,.024,.185, .031,.019,.053,.91],
 F011:['lead',.29,.29,.26,.012,.146, .017,.026,.008,.94],
 F013:['lead',.36,.26,.32,.061,.128,-.023,.019,.028,.78],
 F018:['rear',.34,.19,.28,.066,.030,-.123,.027,.039,.08],
 F030:['lead',.30,-.10,.43,.013,-.088,.118,.098,.006,.14],
 F031:['rear',.78,-.19,1.04,.024,.246,.151,.094,.024,.86],
 F032:['rear',.84,-.19,1.10,.021,.263,.213,.042,.016,.98],
 F040:['lead',.21,-.07,.23,.012,.023,.198,.016,.016,.02],
 F045:['lead',.86,-.25,1.21,.016,.066,.228,.003,.022,1.03],
 F061:['rear',.74,-.20,1.01,.018,.218,.193,.038,.020,.86],
 F062:['lead',.31,-.08,.32,.014,.028,.215,.008,.038,.04],
 F063:['lead',.76,-.22,1.14,.020,.041,.201,.012,.028,.89],
 F064:['lead',.23,.23,.17,.012,.012,-.003,.002,.051,.19],
 F065:['rear',.42,.32,.37,.017,.163, .012,.022,.042,.89]
}
export const specs=Object.freeze(Object.fromEntries(Object.entries(rows).map(
 ([code,[role,hip,chest,pivot,dip,wide,rise,lane,drive,open]])=>
 [code,Object.freeze({role,hip,chest,pivot,dip,wide,rise,lane,drive,open})])))
export function study(code,side){
 const spec=specs[code]
 if(!spec||!['l','r'].includes(side))throw RangeError('Étude inconnue')
 const lead=spec.role==='lead'?side:opposite(side)
 const g=action(code,side,lead)
 if(!g.arm){
  g.start=4;g.peak=16;g.end=28
  if(g.family!=='bas')g.reach=g.family==='latéral'?.973:g.family==='frontal'?.949:.952
 }
 if(code==='F001'||code==='F002'||code==='F005')g.reach=.981
 if(g.side!==side)throw Error('Rôle incohérent')
 return {...g,spec,prev:null,next:null,z:0,index:0,move:code==='F005'?.085:code==='F004'?-.075:0}
}

// Conserver le même temps normalisé pour le balayage manuel et la lecture.
// Le bassin amorce, le tronc relaie, la main ou la cheville termine.
export function refine(m,i,c){
 const {g}=c,{spec:d,peak,start,end,arm,code}=g
 const side=g.side==='l'?1:-1,lead=m.lead
 const early=pulse(i,0,start,peak)
 const hip=pulse(i,1,peak-2,30), chest=pulse(i,2,peak-1,31)
 const onOne=arm?0:ease(i/(start+1))*ease((32-i)/(33-end))
 const returning=i>peak
 const raw=m.strike
 const p=arm?raw:raw+.008*Math.sin(Math.PI*2*raw)
 const w=pulse(i,Math.max(0,start-3),peak-3,Math.min(end+2,32))
 const check=code==='F011'?pulse(i,8,21,32):0
 const pole=pulse(i,start,arm?peak-2:peak,end)
 const twist=-side*.36*check
 const pivot=-side*d.pivot*(arm?hip:w)+twist
 const foot=f=>{
  const loc=m.foot(f)
  if(check&&f!==side){
   // Le pied libre décrit un arc autour du pied avant, puis revient.
   const z=-2*m.style.depth,x=-2*side*m.style.width
   loc.x+=(Math.cos(twist)-1)*x+Math.sin(twist)*z
   loc.z+=(Math.cos(twist)-1)*z-Math.sin(twist)*x
   loc.lift+=.029*Math.sin(check*Math.PI*.72)
  }
  return loc
 }
 const drive=arm?d.drive*hip-.014*early:(-side*lead*m.style.depth-.021)*onOne+d.drive*hip+.165*(1-Math.cos(pivot))+.018*d.open*w
 return {...m,strike:p,foot,pivot,early,returning,pole,
  drop:m.style.knee+d.dip*(code==='F018'?early:arm?w:early),
  drive,yaw:-lead*m.style.yaw-side*(d.hip*hip-.045*early)+twist,
  shoulder:-side*(d.chest*chest-.034*early),
  shift:arm?side*(.014*early-.019*hip+.028*check):
    -side*(m.style.width+.008)*onOne+side*(.020-.019*d.open)*hip,
  lean:arm?0:(g.family==='latéral'?.65:.31)*p}
}

export function marker9(r,m){
 const {g}=m
 const planted=['l','r'].filter(s=>m.foot(s==='l'?1:-1).lift<1e-8&&(g.arm||s!==g.side||m.strike<1e-8))
 return {...r,progress:m.strike,planted}
}

// Deux chemins distincts, raccordés à vitesse nulle à l'extension.
// Une montée plus précoce du pied laisse la cuisse engager avant le tibia.
export function trace9(target,o,destination,m,side,lengthScale,thigh=0,calf=0){
 const {g,strike:p,returning:back}=m,d=g.spec
 const arc=Math.sin(Math.PI*p)*lengthScale
 if(g.arm){
  const upper=g.code==='F018'
  target.lerp(destination,p)
  target.x+=side*arc*d.wide*(back?.33:1)
  target.y+=arc*(back?(upper?-.026:-.016):d.rise)
  target.z-=arc*(upper&&!back?.049:back?.009:0)
 }else{
  // Interpolation en coordonnées angulaires autour de la hanche.
  // Le pli du genou est découplé de la rotation de la cuisse, ce qui
  // évite le passage de la cheville près de la hanche à mi-course.
  const a=target.clone().sub(o),b=destination.clone().sub(o)
  const clamp=x=>Math.max(-1,Math.min(x,1))
  const flex=v=>Math.acos(clamp((v.lengthSq()-thigh**2-calf**2)/(2*thigh*calf)))
  const polar=v=>Math.atan2(v.z,-v.y)
  const bearing=v=>Math.asin(clamp(v.x/v.length()))
  const mix=(x,y)=>x+(y-x)*p
  const lift=Math.sin(Math.PI*p)
  const alpha0=flex(a),alpha1=flex(b)
  const knee=Math.min(2.27,mix(alpha0,alpha1)+(back?.89:1)*d.rise*3.7*lift)
  const radius=Math.sqrt(thigh**2+calf**2+2*thigh*calf*Math.cos(knee))
  const plane=opening(m)
  const bend=(x,k)=>Math.atan2(calf*Math.sin(x)*Math.cos(k),thigh+calf*Math.cos(x))
  const angle=mix(polar(a)+bend(alpha0,.15),polar(b)+bend(alpha1,d.open))-bend(knee,plane)
  const beta=mix(bearing(a),bearing(b))+side*lift*d.wide*(back?.85:1.55)
  const span=radius*Math.cos(beta)
  target.set(radius*Math.sin(beta),-span*Math.cos(angle),span*Math.sin(angle)).add(o)
 }
 return target
}
const opening=m=>.15+(m.g.spec.open-.15)*m.pole
// Axe de flexion porté par le plan perpendiculaire à la jambe. Un vecteur
// fixe en +Z devient singulier lorsque la cheville rejoint la hauteur de hanche.
export function kneePole(v,side,m,V){
 const u=V(0,v.z,-v.y)
 if(u.lengthSq()<1e-10)u.set(0,1,0)
 u.normalize()
 const lateral=u.clone().cross(v).normalize().multiplyScalar(side)
 const angle=opening(m)
 return u.multiplyScalar(Math.cos(angle)).addScaledVector(lateral,Math.sin(angle))
}
