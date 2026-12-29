import * as T from '../three/build/three.module.js';
const V=()=>new T.Vector3(),finite=v=>v.toArray().every(Number.isFinite),deg=x=>x*180/Math.PI;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const PAIRS=[['pelvis','spine_01'],['spine_01','spine_02'],['spine_02','spine_03'],['spine_03','neck_01'],['neck_01','Head'],...['l','r'].flatMap(s=>[['upperarm_'+s,'lowerarm_'+s],['lowerarm_'+s,'hand_'+s],['thigh_'+s,'calf_'+s],['calf_'+s,'foot_'+s],['foot_'+s,'ball_'+s]])];
// Only the known real UAL joint names, no renamed/invented anatomy.
function position(root,name){const b=root.getObjectByName(name);if(!b?.isBone)return null;const p=b.getWorldPosition(V());return finite(p)?p:null;}
export function readAnatomy(root){
 root.updateWorldMatrix(true,true);const p=position(root,'pelvis'),segments={};for(const [a,b] of PAIRS){const x=position(root,a),y=position(root,b);segments[a+'→'+b]=x&&y?x.distanceTo(y):null;}
 return {pelvisM:p?.toArray()??null,segmentsM:segments,missing:Object.entries(segments).filter(([,v])=>v===null).map(([k])=>k)};
}
export function readCyclePose(root){
 root.updateWorldMatrix(true,true);const p=position(root,'pelvis'),hl=position(root,'thigh_l'),hr=position(root,'thigh_r'),sl=position(root,'clavicle_l'),sr=position(root,'clavicle_r'),fl=position(root,'foot_l'),fr=position(root,'foot_r'),bl=position(root,'ball_l'),br=position(root,'ball_r');
 if([p,hl,hr,sl,sr,fl,fr,bl,br].some(v=>!v))return null;
 const lateral=(l,r)=>Math.atan2(r.z-l.z,r.x-l.x),orientation=(f,b,angle)=>{const d=b.clone().sub(f),horizontal=Math.hypot(d.x,d.z),forward=d.x*Math.sin(angle)+d.z*Math.cos(angle),usable=horizontal>=.015&&horizontal>=d.length()*.35&&forward>0;return {yawDeg:usable?deg(wrap(Math.atan2(d.x,d.z)-angle)):null,pitchDeg:deg(Math.atan2(d.y,horizontal)),projectionM:horizontal,reason:usable?null:forward<=0?'Axe longitudinal orienté vers l’arrière':'Projection horizontale insuffisante'};};
 // Local straight-ahead chart, using actual bone endpoint vectors rather than
 // guessing an axis in the imported foot quaternion.
 const hips=lateral(hl,hr),thorax=lateral(sl,sr),angle=root.rotation.y;
 return {pelvisM:p.toArray(),hipsYawDeg:deg(wrap(hips-angle)),thoraxYawDeg:deg(wrap(thorax-angle)),thoraxRelativeYawDeg:deg(wrap(thorax-hips)),feet:{leftM:fl.toArray(),rightM:fr.toArray(),leftOrientation:orientation(fl,bl,angle),rightOrientation:orientation(fr,br,angle),lateralGapM:Math.abs(fl.x-fr.x),horizontalGapM:Math.hypot(fl.x-fr.x,fl.z-fr.z)}};
}
const range=xs=>[Math.min(...xs),Math.max(...xs)];
export function summarizeCycle(rows){
 if(!rows.length||rows.some(r=>!r))return null;
 // Unwrap about the first sample, so an imported lateral axis at ±180°
 // cannot manufacture a huge angular excursion.
 const unwrap=get=>rows.map(r=>get(rows[0])+deg(wrap((get(r)-get(rows[0]))*Math.PI/180))),unwrapped=key=>unwrap(r=>r[key]);
 const footSummary=side=>{const values=rows.map(r=>r.feet[side+'Orientation']),valid=values.filter(v=>Number.isFinite(v.yawDeg));return {directionRangeDeg:valid.length?range(valid.map(v=>v.yawDeg)):null,usable:valid.length,excluded:values.length-valid.length,pitchRangeDeg:range(values.map(v=>v.pitchDeg))};};
 const h=unwrapped('hipsYawDeg'),t=unwrapped('thoraxYawDeg'),mean=a=>a.reduce((s,v)=>s+v,0)/a.length,hm=mean(h),tm=mean(t),hc=h.map(v=>v-hm),tc=t.map(v=>v-tm),den=Math.hypot(...hc)*Math.hypot(...tc);
 return {samples:rows.length,pelvisYRangeM:range(rows.map(r=>r.pelvisM[1])),pelvisZRangeM:range(rows.map(r=>r.pelvisM[2])),hipsYawRangeDeg:range(h),thoraxYawRangeDeg:range(t),thoraxRelativeRangeDeg:range(unwrapped('thoraxRelativeYawDeg')),hipThoraxYawCorrelation:den>1e-8?hc.reduce((s,v,i)=>s+v*tc[i],0)/den:null,feet:{left:footSummary('left'),right:footSummary('right'),lateralGapRangeM:range(rows.map(r=>r.feet.lateralGapM)),horizontalGapRangeM:range(rows.map(r=>r.feet.horizontalGapM))},source:'GLB · positions des articulations et angles de leurs axes; yaw des pieds seulement projection horizontale suffisante vers l’avant; tangage séparé, signe corrélation hanche-thorax observé sans imposer opposition; aucune force, semelle ni appui physique déduits'};
}
export function auditSkin(root,tolerance=1e-4){
 const bones=new Set();root.traverse(o=>{if(o.isBone)bones.add(o);});const rows=[];
 root.traverse(o=>{if(!o.isSkinnedMesh)return;const w=o.geometry.getAttribute('skinWeight'),ids=o.geometry.getAttribute('skinIndex'),p=o.geometry.getAttribute('position'),skeleton=o.skeleton?.bones??[];let maxError=0,invalidWeights=0,invalidIndices=0,vertices=w?.count??0;
  if(!w||!ids||w.itemSize!==4||ids.itemSize!==4||w.count!==ids.count||w.count!==p?.count)invalidWeights++;
  else for(let i=0;i<w.count;i++){let sum=0;for(let j=0;j<4;j++){const v=w.getComponent(i,j),index=ids.getComponent(i,j);if(!Number.isFinite(v)||v<0||v>1)invalidWeights++;else sum+=v;if(!Number.isInteger(index)||index<0||index>=skeleton.length||!bones.has(skeleton[index]))invalidIndices++;}if(Math.abs(sum-1)>tolerance)invalidWeights++;maxError=Math.max(maxError,Math.abs(sum-1));}
  const missingBones=skeleton.map((b,i)=>!b||!bones.has(b)?i:null).filter(i=>i!==null);
  rows.push({mesh:o.name,material:o.material?.name??null,vertices,bones:skeleton.length,missingBones,maxWeightError:maxError,invalidWeights,invalidIndices,valid:vertices>0&&!missingBones.length&&!invalidWeights&&!invalidIndices});});
 return {rows,vertices:rows.reduce((s,r)=>s+r.vertices,0),valid:rows.length>0&&rows.every(r=>r.valid),tolerance};
}
