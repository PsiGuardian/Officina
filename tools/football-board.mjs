// Orthographic side view of measured joint positions and outer shoe vertices.
// Optional documentation output only. No renderer, textures or GLB export.
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

export function sampleBootFrame({i,at,sequence,legs,indices,position,vertex,side,sex}){
 const column=[0,9,at,at+8].indexOf(i);
 if(column<0)return null;
 const impact=sequence[at].impact;
 return {column,sex,side,time:column===2?impact.time:i/120,
  ball:i<=at?impact.ball:null,contact:i===at?impact.point:null,
  limbs:legs.map((bones,index)=>({active:index===(side>0?0:1),
   joints:bones.map(position),points:indices[index].map(vertex)}))};
}

export function writeFootballBoard(file,frames){
 assert.equal(frames.length,8);
 const accent='#007667',ink='#122e36',muted='#516976',pale='#e0e9e9',highlight='#bf4e19';
 const labels=['Repos','Armement','Contact','Accompagnement'];
 const out=[`<svg xmlns="http://www.w3.org/2000/svg" width="1480" height="880" viewBox="0 0 1480 880" role="img" aria-labelledby="title description">
 <title id="title">Frappe axiale sur les deux avatars UAL</title>
 <desc id="description">La jambe de frappe est verte, la jambe d’appui grise. Les points des chaussures sont projetés de profil. Le point orange indique le contact simulé.</desc>
 <rect width="1480" height="880" fill="#f7faf9"/>
 <g font-family="DejaVu Sans, sans-serif" fill="${ink}">`];
 function label(x,y,size,weight,color,t){out.push(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}">${t}</text>`)}
 label(42,40,16,700,accent,'OFFICINA   /   FOOTBALL                                     GESTUS III');
 label(40,91,39,700,ink,'Du recul de la jambe au contact');
 for(const [x,c,t] of [[864,accent,'Frappe'],[1025,muted,'Appui'],[1174,highlight,'Contact simulé']]){
  out.push(`<circle cx="${x}" cy="75" r="7" fill="${c}"/>`);label(x+18,82,18,600,ink,t);
 }
 for(const f of frames){
  const first=f.sex==='female',x=182+f.column*320,top=first?181:493;
  const scale=210,origin=x+152,floor=top+263;
  const pt=(z,y)=>[Math.round(origin+z*scale),Math.round(floor-y*scale)];
  const xy=v=>pt(v.z,v.y);
  if(first){
   label(x+12,138,21,700,ink,labels[f.column]);
   label(x+12,164,16,400,muted,Math.round(f.time*1000)+' ms');
  }
  if(!f.column){
   label(38,top+119,18,700,ink,first?'Féminin':'Masculin');
   label(38,top+149,15,400,muted,first?'Pied gauche':'Pied droit');
  }
  out.push(`<rect x="${x}" y="${top}" width="308" height="298" rx="9" fill="#fff" stroke="${pale}"/>`);
  for(let k=0;k<=4;k++){
   const y=floor-k*scale/4;
   out.push(`<path d="M${x+12} ${y}h284" stroke="${k?pale:'#99afb0'}" stroke-width="${k?1:2}"/>`);
  }
  if(f.ball){
   const [cx,cy]=pt(f.ball[2],f.ball[1]);
   out.push(`<circle cx="${cx}" cy="${cy}" r="${.11*scale}" fill="#fcebdc" stroke="${highlight}" stroke-width="2"/>`);
  }
  for(const limb of f.limbs.sort((a,b)=>Number(a.active)-Number(b.active))){
   const color=limb.active?accent:muted;
   const joints=limb.joints.map(xy);
   out.push(`<polyline points="${joints.join(' ')}" fill="none" stroke="${color}" stroke-width="${limb.active?9:6}" stroke-linejoin="round"/>`);
   const dots=[...new Set(limb.points.map(v=>xy(v).join(' ')))];
   out.push(`<path d="${dots.map(d=>'M'+d+'h.01').join('')}" stroke="${color}" stroke-width="2.6" stroke-linecap="round" fill="none"/>`);
   for(const [cx,cy] of joints)out.push(`<circle cx="${cx}" cy="${cy}" r="6" stroke="${color}" stroke-width="3" fill="white"/>`);
  }
  if(f.contact){
   const [cx,cy]=pt(f.contact[2],f.contact[1]);
   out.push(`<circle cx="${cx}" cy="${cy}" r="6" fill="${highlight}" stroke="white" stroke-width="2"/>`);
  }
 }
 label(40,827,17,600,ink,'Projection de profil des articulations et des sommets des chaussures. Les lignes horizontales sont espacées de 25 cm.');
 label(40,855,16,400,muted,'Ballon au sol à 50 cm, décalé de 3 cm vers le pied de frappe. Le ballon sort du cadre après le contact. Les profondeurs se superposent dans cette vue.');
 out.push('</g></svg>');
 writeFileSync(file,out.join('\n')+'\n',{flag:'wx'});
}
