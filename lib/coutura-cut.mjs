import {panelPoint,samplePanel,remeshPanel} from '../vendor/frameworks/morphos/00d3cd6083f3c212d9b48780d34208b3cebfb1b8/src/geometry/panel.js'
import {ShapeUtils,Vector2} from 'three'

export const sample=panelPoint
export const steps=8
export const maxPanels=12
export const boundary=points=>points.flatMap((_,i)=>Array.from({length:steps},(_,j)=>sample(points,i,j/steps)))
const check=(ok,message)=>{if(!ok)throw Error(message)}
export function validate(design){
 check(Array.isArray(design?.pieces)&&design.pieces.length>=1&&design.pieces.length<=maxPanels,'Il faut entre 1 et '+maxPanels+' panneaux.')
 check(Array.isArray(design.seams)&&design.seams.length<=128,'Coutures invalides.')
 const pieces=design.pieces.map(({zone,side,color,layer,trim,logo,points,relief})=>{
  check(['front','back'].includes(side)&&[0,1,2].includes(layer),'Face ou couche invalide.')
  check(typeof color==='string'&&/^#[a-f0-9]{6}$/i.test(color)&&['none','zip','buttons','pocket'].includes(trim),'Finition non reconnue.')
  check(logo===null||Array.isArray(logo)&&logo.length===1024&&logo.every(x=>Number.isInteger(x)&&x>=0&&x<=255),'Motif RGBA invalide.')
  check(Array.isArray(points)&&points.length>=3&&points.length<=32,'Prévoyez 3 à 32 sommets.')
  for(const a of points)check(Array.isArray(a)&&[2,4].includes(a.length)&&a.every((x,j)=>Number.isFinite(x)&&x>=0&&x<=(j%2?600:500)),'Coordonnées hors du patron.')
  try{samplePanel(points,steps)}catch{throw Error('Contour croisé ou dégénéré. Écartez les points.')}
  check(zone===undefined||['torso','arm_l','arm_r','leg_l','leg_r'].includes(zone),'Zone UAL invalide.')
  if(relief!==undefined)check(Array.isArray(relief)&&relief.length<=8&&relief.every(a=>
   Array.isArray(a)&&a.length===3&&a.every(Number.isInteger)&&a[0]>=0&&a[0]<=500&&a[1]>=0&&a[1]<=600&&a[2]>0&&a[2]<=24),'Retouche hors limites.')
  return {...(relief?.length?{relief:relief.map(a=>a.slice())}:{}),...(zone&&zone!=='torso'?{zone}:{}),side,layer,color,trim,logo:logo?.slice()??null,points:points.map(p=>p.slice())}
 })
 const used=new Set()
 const seams=design.seams.map(s=>{
  check(Array.isArray(s)&&s.length===5&&s[0]!==s[2]&&typeof s[4]==='boolean','Reliez deux panneaux distincts.')
  for(const k of [0,2]){
   const i=s[k],j=s[k+1],id=i+'/'+j
   check(Number.isInteger(i)&&Number.isInteger(j)&&pieces[i]?.points[j],'Bord inconnu.')
   check(!used.has(id),'Décousez ce bord avant de le réutiliser.')
   used.add(id)
  }
  return s.slice()
 })
 return {pieces,seams}
}

export const stitches=16
export function chart(piece){
 const ring=samplePanel(piece.points,stitches)
 const faces=ShapeUtils.triangulateShape(ring.map(([x,y])=>new Vector2(x,y)),[])
 return remeshPanel(ring,faces.flat(),piece.zone?32:24)
}
