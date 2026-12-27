import {ORIGINS_ACTIONS} from './origins-actions.mjs';

export const ACTIONS = Object.freeze({
  hinge:{label:'Ouvrir / fermer',range:1.55,amount:95,anchor:'hinge'},
  slide:{label:'Faire coulisser',range:1.55,amount:.85,anchor:'slide'},
  sit:{label:'S’asseoir / se lever',range:1.35,amount:0,anchor:'seat'},
  lie:{label:'S’allonger / se relever',range:1.55,amount:0,anchor:'lie'},
  grab:{label:'Prendre / déposer',range:1.4,amount:0,anchor:'grasp'},
  push:{label:'Pousser',range:1.45,amount:.45,anchor:'grasp'},
  pull:{label:'Tirer',range:1.45,amount:.35,anchor:'grasp'},
  climb:{label:'Grimper / franchir',range:1.5,amount:.8,anchor:'support'},
  board:{label:'Monter / descendre',range:1.65,amount:0,anchor:'driver'},
  belt:{label:'Boucler / détacher la ceinture',range:1.65,amount:0,anchor:'belt'},
  toggle:{label:'Activer / désactiver',range:1.55,amount:0,anchor:'hand'},
  collect:{label:'Collecter',range:1.35,amount:1,anchor:'grasp'},
  use:{label:'Utiliser un objet collecté',range:1.5,amount:1,anchor:'hand'},
  inspect:{label:'Examiner',range:2,amount:0,anchor:'hand'},
  animate:{label:'Lire une animation',range:1.5,amount:0,anchor:'hand'},
  water:{label:'Entrer / sortir de l’eau',range:1.5,amount:0,anchor:'opening'},
  origin:{label:'Repère pour une action Origins',range:1.55,amount:0,anchor:'hand'},
  toggleTarget:{label:'Commander un autre objet',range:1.55,amount:0,anchor:'hand'}
});
export const PROFILES=Object.freeze({
  door:['hinge'], window:['slide'], chair:['sit'], bed:['lie'], movable:['grab','push','pull'],
  item:['collect','inspect'], station:['use','inspect'], steps:['climb'], vehicle:['board','belt'], lever:['toggle','toggleTarget'],
  water:['water'], animated:['animate'], scenery:['inspect']
});
export const PROFILES_LABEL=Object.freeze({
  door:'Porte / couvercle',window:'Fenêtre / tiroir',chair:'Siège',bed:'Lit',movable:'Objet déplaçable',
  item:'Objet à collecter',station:'Poste de travail',steps:'Escalier / caisse / échelle',vehicle:'Véhicule',
  lever:'Levier / interrupteur',water:'Zone d’eau',animated:'Objet animé',scenery:'Décor examinable'
});
const has=(record,key)=>typeof key==='string'&&Object.hasOwn(record,key);
export function createAction(kind,id){
  if(!has(ACTIONS,kind))throw Error('Interaction inconnue.');
  const {label,range,amount,anchor}=ACTIONS[kind];
  return {id,kind,label,range,amount,anchor,clip:'',target:'',item:'objet',axis:'y',origin:''};
}
export function checkInteractions(objects){
  const ids=new Set(objects.map(o=>o.id));
  const actions=new Set();
  for(const o of objects){
    if(o.actor!==undefined&&typeof o.actor!=='boolean')throw Error('Rôle de personnage invalide.');
    if(o.locomotion!==undefined&&(!o.locomotion||typeof o.locomotion!=='object'||
      Array.isArray(o.locomotion)||Object.entries(o.locomotion).some(([k,v])=>!['idle','walk','run','jump','swim'].includes(k)||typeof v!=='string'||v.length>240)))throw Error('Clips de déplacement invalides.');
    const list=o.interactions??[];
    if(!Array.isArray(list)||list.length>24)throw Error('Au maximum 24 interactions par objet.');
    for(const a of list){
      if(!a||!has(ACTIONS,a.kind)||typeof a.id!=='string'||!/^[a-zA-Z0-9_-]{1,60}$/.test(a.id)||
        actions.has(a.id)||typeof a.label!=='string'||!a.label.trim()||a.label.length>120||
        !Number.isFinite(a.range)||a.range<.1||a.range>20||
        !Number.isFinite(a.amount)||Math.abs(a.amount)>360||
        !has({x:1,y:1,z:1},a.axis)||typeof a.anchor!=='string'||a.anchor.length>32||
        typeof a.clip!=='string'||a.clip.length>240||typeof a.target!=='string'||
        (a.target!==''&&(!ids.has(a.target)||a.target===o.id))||
        (a.origin!==undefined&&a.origin!==''&&!has(ORIGINS_ACTIONS,a.origin))||
        typeof a.item!=='string'||!/^[a-zA-Z0-9_-]{1,50}$/.test(a.item))throw Error('Interaction invalide : '+o.name);
      if(['collect','use'].includes(a.kind)&&(!Number.isInteger(a.amount)||a.amount<1||a.amount>100))throw Error('Quantité entière attendue (1 à 100).');
      actions.add(a.id);
    }
  }
}

export function pruneInteractionLinks(objects,removedId){
  for(const o of objects)for(const action of o.interactions??[])if(action.target===removedId)action.target='';
}
