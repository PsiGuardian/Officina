import {loadContinuitas} from '../matcher.mjs';
import {readFile} from 'node:fs/promises';
import {point,reachEnvelope,sub,norm,dot,clamp} from '../geometry.mjs';
const {clips}=await loadContinuitas({read:async u=>JSON.parse(await readFile(u,'utf8'))});
const rows=[['clip','source','side','source_frame','time_s','reach_leg_units','elevation_leg_units','foot_height_leg_units','head_height_leg_units','knee_angle_deg','qualification']];
for(const c of clips){
 const m=c.meta;if(m.kind!=='strike'||m.limb!=='leg'||!m.side)continue;
 const r=reachEnvelope(c),t=r.time,s=m.side,hip=point(c,t,s+'UpLeg'),knee=point(c,t,s+'Leg'),foot=point(c,t,s+'Foot'),head=point(c,t,'Head'),u=sub(hip,knee),v=sub(foot,knee);
 const angle=Math.acos(clamp(dot(u,v)/Math.max(1e-8,norm(u)*norm(v)),-1,1))*180/Math.PI;
 rows.push([m.id,m.source,s,m.first+Math.round(t/m.dt)*Math.round(m.sourceHz*m.dt),t.toFixed(5),r.normalizedReach.toFixed(5),r.normalizedElevation.toFixed(5),(foot[1]-m.floor).toFixed(5),(head[1]-m.floor).toFixed(5),angle.toFixed(3),'repere source; pas impact ni perfection']);
}
console.log(rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n'));
